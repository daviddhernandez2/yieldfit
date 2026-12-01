import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { filtrarCatalogo } from '@compartido/catalogo.js';
import { etiquetaDe, tipoDisponible } from '@compartido/opciones.js';
import { accionAñadir, accionReemplazar, contar } from '@compartido/sesionActiva.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Boton from '@/componentes/Boton.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Icono from '@/componentes/Icono.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { crearId, guardado } from '@/sesion/index.js';
import { dejarAcciones } from '@/sesion/buzon.js';
import { lineaGrupoTipo } from '@/sesion/textos.js';
import { tokens, fuente } from '@/tema/index.js';

// Elegir ejercicios para la sesión activa (bloque 12), como ReplaceExercise en la web, en dos
// modos según la dirección:
//   - /elegir?indice=2 → reemplazar ese ejercicio (uno);
//   - /elegir          → añadir uno o varios al final.
// Solo para esta sesión: la rutina no cambia. El filtro y las acciones salen de compartido/ (los
// mismos que en la web); no se aplican aquí sino en la sesión al volver (src/sesion/buzon.js).
// Elegir no cambia nada: hace falta pulsar el botón de abajo (un toque al hacer scroll no basta).
// Crear un ejercicio nuevo sigue en la web.

// Lo que se espera a la "vez anterior" de los nuevos antes de volver (como en la web).
const ESPERA_ANTERIOR_MS = 4000;

export default function Elegir() {
  const { indice } = useLocalSearchParams();
  const añadiendo = indice === undefined;
  const exerciseIndex = Number(indice);
  const opciones = useOpciones();
  const [sesion, setSesion] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [grupo, setGrupo] = useState(null);
  const [elegidos, setElegidos] = useState([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    guardado.leer().then((g) => setSesion(g?.sesion ?? null));
    api
      .pedir('/exercises')
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setCatalogo((await r.json()).exercises);
      })
      .catch(() => setError('No se ha podido cargar tu catálogo. Revisa la conexión.'));
  }, []);

  const excluidos = useMemo(() => new Set(sesion?.ejercicios.map((ej) => ej.exerciseId) ?? []), [sesion]);
  const visibles = useMemo(
    () => (catalogo ? filtrarCatalogo({ ejercicios: catalogo, excluidos, grupo, busqueda }) : []),
    [catalogo, excluidos, grupo, busqueda]
  );
  const ejercicio = añadiendo ? null : sesion?.ejercicios[exerciseIndex];
  const hechas = ejercicio ? ejercicio.sets.filter((s) => s.completada).length : 0;

  const elegir = (ex) =>
    setElegidos((actuales) =>
      actuales.some((e) => e._id === ex._id) ? actuales.filter((e) => e._id !== ex._id) : añadiendo ? [...actuales, ex] : [ex]
    );

  // La vez anterior de los nuevos, con poca espera: con mala cobertura se vuelve sin ella.
  const anterioresDe = async (ids) => {
    try {
      const r = await Promise.race([
        api.pedir(`/sessions/previous-sets?exerciseIds=${ids.join(',')}`),
        new Promise((resolver) => setTimeout(resolver, ESPERA_ANTERIOR_MS)),
      ]);
      if (r?.ok) return [{ type: 'añadirAnteriores', anteriores: (await r.json()).anteriores }];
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
        <BotonIcono icono="atras" etiqueta="Volver a la sesión" onPress={() => router.back()} />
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
          <View style={estilos.filtros}>
            <TextInput
              style={estilos.buscar}
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar ejercicio"
              placeholderTextColor={tokens.color.textMuted}
              accessibilityLabel="Buscar ejercicio"
              autoCorrect={false}
              clearButtonMode="while-editing"
              selectionColor={tokens.color.accent}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.chips}>
              {opciones.gruposMusculares.map((g) => {
                const activo = grupo === g.value;
                return (
                  <Pressable
                    key={g.value}
                    onPress={() => setGrupo(activo ? null : g.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    style={[estilos.chip, activo && estilos.chipActivo]}
                  >
                    <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo]}>{g.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <FlatList
            data={visibles}
            keyExtractor={(ex) => ex._id}
            contentContainerStyle={estilos.lista}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListEmptyComponent={<Text style={estilos.vacio}>Ningún ejercicio coincide. Los ejercicios nuevos se crean en la web.</Text>}
            renderItem={({ item }) => {
              const elegido = elegidos.some((e) => e._id === item._id);
              const disponible = tipoDisponible(opciones, item.tipo);
              return (
                <Pressable
                  onPress={() => elegir(item)}
                  disabled={!disponible}
                  accessibilityRole={añadiendo ? 'checkbox' : 'radio'}
                  accessibilityState={{ checked: elegido, disabled: !disponible }}
                  style={({ pressed }) => [estilos.fila, elegido && estilos.filaElegida, pressed && estilos.pulsada, !disponible && estilos.bloqueada]}
                >
                  <Miniatura id={elegirPictograma(item)} tam={40} />
                  <View style={estilos.flex}>
                    <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
                    <Text style={estilos.linea} numberOfLines={1}>{lineaGrupoTipo(item, opciones, etiquetaDe)}</Text>
                  </View>
                  {!disponible ? <Text style={estilos.proximamente}>Próximamente</Text> : elegido ? <Icono nombre="hecho" tam={20} color={tokens.color.accent} /> : null}
                </Pressable>
              );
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
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  filtros: { gap: tokens.espacio.sm, paddingBottom: tokens.espacio.sm },
  buscar: {
    ...fuente(),
    marginHorizontal: tokens.espacio.md,
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  chips: { gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgElevated },
  chipActivo: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  chipTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  chipTextoActivo: { color: tokens.color.accent },
  lista: { paddingHorizontal: tokens.espacio.md, paddingBottom: tokens.espacio.lg, gap: tokens.espacio.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 56, padding: tokens.espacio.sm, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: 'transparent' },
  filaElegida: { borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  pulsada: { backgroundColor: tokens.color.surface2 },
  bloqueada: { opacity: 0.5 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  vacio: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted, padding: tokens.espacio.md },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error, padding: tokens.espacio.md },
  cargando: { marginTop: tokens.espacio.xl },
  pie: { padding: tokens.espacio.md, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bg },
});
