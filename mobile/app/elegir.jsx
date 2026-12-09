import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { accionAñadir, accionReemplazar, contar } from '@compartido/sesionActiva.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Boton from '@/componentes/Boton.jsx';
import BuscadorEjercicios from '@/componentes/BuscadorEjercicios.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { crearId, guardado } from '@/sesion/index.js';
import { dejarAcciones } from '@/sesion/buzon.js';
import { pedirContexto } from '@/sesion/contexto.js';
import { sesionPrestada } from '@/sesion/edicion.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';

// Elegir ejercicios para la sesión activa (bloque 12), como ReplaceExercise en la web, en dos
// modos según la dirección:
//   - /elegir?indice=2 → reemplazar ese ejercicio (uno);
//   - /elegir          → añadir uno o varios al final.
// Solo para esta sesión: la rutina no cambia. El filtro y las acciones salen de compartido/ (los
// mismos que en la web); no se aplican aquí sino en la sesión al volver (src/sesion/buzon.js).
// Elegir no cambia nada: hace falta pulsar el botón de abajo (un toque al hacer scroll no basta).
// Si lo buscado no existe, se puede crear ahí mismo (como en la web).
// Con `edicion=1` (13-4c) es para la sesión del historial que se está editando
// (app/editar-sesion.jsx): la lee de memoria (src/sesion/edicion.js) y no pide la vez anterior.

// Lo que se espera a la "vez anterior" de los nuevos antes de volver (como en la web).
const ESPERA_ANTERIOR_MS = 4000;

export default function Elegir() {
  const { indice, edicion } = useLocalSearchParams();
  const editando = edicion === '1';
  const añadiendo = indice === undefined;
  const exerciseIndex = Number(indice);
  const opciones = useOpciones();
  const [sesion, setSesion] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [elegidos, setElegidos] = useState([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (editando) setSesion(sesionPrestada());
    else guardado.leer().then((g) => setSesion(g?.sesion ?? null));
    api
      .pedir('/exercises')
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setCatalogo((await r.json()).exercises);
      })
      .catch(() => setError('No se ha podido cargar tu catálogo. Revisa la conexión.'));
  }, []);

  const excluidos = useMemo(() => new Set(sesion?.ejercicios.map((ej) => ej.exerciseId) ?? []), [sesion]);
  const ejercicio = añadiendo ? null : sesion?.ejercicios[exerciseIndex];
  const hechas = ejercicio ? ejercicio.sets.filter((s) => s.completada).length : 0;

  const elegir = (ex) =>
    setElegidos((actuales) =>
      actuales.some((e) => e._id === ex._id) ? actuales.filter((e) => e._id !== ex._id) : añadiendo ? [...actuales, ex] : [ex]
    );

  // La vez anterior y los datos del panel (13f) de los nuevos, con poca espera: con mala cobertura se
  // vuelve sin ellos. añadirAnteriores cubre las sesiones empezadas antes del 13f (sin contexto, que
  // añadirContexto no crea).
  const anterioresDe = async (ids) => {
    if (editando) return []; // en el historial no hay "vez anterior" que mostrar
    try {
      const contexto = await Promise.race([pedirContexto(ids), new Promise((resolver) => setTimeout(resolver, ESPERA_ANTERIOR_MS))]);
      if (contexto) return [{ type: 'añadirAnteriores', anteriores: contexto.anteriores }, { type: 'añadirContexto', contexto }];
    } catch {
      // Sin "anterior" para los nuevos no se rompe nada.
    }
    return [];
  };

  const aplicar = async () => {
    setGuardando(true);
    const accion = añadiendo ? accionAñadir(elegidos, crearId) : accionReemplazar(sesion, exerciseIndex, elegidos[0], crearId);
    dejarAcciones([accion, ...(await anterioresDe(elegidos.map((e) => e._id)))]);
    router.back();
  };

  const confirmar = async () => {
    if (añadiendo || hechas === 0) return aplicar();
    const ok = await preguntar({
      titulo: `¿Reemplazar «${ejercicio.exerciseNombre}»?`,
      mensaje: `Tienes ${contar(hechas, 'serie hecha', 'series hechas')} de «${ejercicio.exerciseNombre}». Si lo reemplazas por «${elegidos[0].nombre}», se perderán.`,
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Reemplazar', variante: 'danger', valor: true },
      ],
    });
    if (ok) aplicar();
  };

  const textoBoton =
    elegidos.length === 0
      ? 'Elige un ejercicio'
      : !añadiendo
        ? `Reemplazar por «${elegidos[0].nombre}»`
        : elegidos.length === 1
          ? `Añadir «${elegidos[0].nombre}»`
          : `Añadir ${elegidos.length} ejercicios`;

  const cargando = !error && (!catalogo || !opciones || !sesion);

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right', 'bottom']}>
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta={editando ? 'Volver a la edición' : 'Volver a la sesión'} onPress={() => router.back()} />
        <View style={estilos.flex}>
          <Text style={estilos.titulo} accessibilityRole="header">{añadiendo ? 'Añadir ejercicios' : 'Reemplazar ejercicio'}</Text>
          <Text style={estilos.subtitulo} numberOfLines={2}>
            {añadiendo ? 'Al final de la sesión' : `«${ejercicio?.exerciseNombre ?? ''}»`} · solo para esta sesión: la rutina no cambia.
          </Text>
        </View>
      </View>

      {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
      {cargando || guardando ? <ActivityIndicator style={estilos.cargando} color={tokens.color.accent} /> : null}

      {!cargando && !guardando && !error ? (
        <>
          <BuscadorEjercicios
            ejercicios={catalogo}
            opciones={opciones}
            excluidos={excluidos}
            elegidos={new Set(elegidos.map((e) => e._id))}
            onTocar={elegir}
            multiple={añadiendo}
            vacio="Ningún ejercicio coincide."
            // Creado desde el buscador: entra en el catálogo y queda elegido, como en la web.
            onCreado={(ex) => {
              setCatalogo((prev) => [...prev, ex]);
              elegir(ex);
            }}
          />
          <View style={estilos.pie}>
            <Boton texto={textoBoton} onPress={confirmar} desactivado={elegidos.length === 0} tam="lg" anchoCompleto />
          </View>
        </>
      ) : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1, minWidth: 0 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error, padding: tokens.espacio.md },
  cargando: { marginTop: tokens.espacio.xl },
  pie: { paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgGlass },
});
