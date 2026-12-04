import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { hayCambios } from '@compartido/cambios.js';
import { contar } from '@compartido/sesionActiva.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import BuscadorEjercicios from '@/componentes/BuscadorEjercicios.jsx';
import Campo from '@/componentes/Campo.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { useAvisoSalir } from '@/formularios/avisoSalir.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { FondoLuz } from '@/componentes/Cristal.jsx';

// Crear y editar un grupo de progreso (bloque 12c, paso 4): el GroupForm de la web. /grupo para uno
// nuevo y /grupo?id=… para editarlo. A pantalla completa, encima de las pestañas.
//   - El nombre y los ejercicios del grupo, marcados con el buscador de siempre.
//   - "Todos" (el grupo de todo el historial): solo se le cambia el nombre.
//   - Al editar, "Eliminar grupo" al final, con su ConfirmDialog. Solo se borra el grupo.
//   - Salir con cambios sin guardar pregunta antes (useAvisoSalir).
// Al guardar o borrar, se vuelve al Inicio, que se pone al día al volver. Desde el buscador se puede
// crear un ejercicio nuevo, como en la web.
export default function Grupo() {
  const { id } = useLocalSearchParams();
  const editando = Boolean(id);
  const opciones = useOpciones();
  const [nombre, setNombre] = useState('');
  const [seleccionados, setSeleccionados] = useState(new Set());
  const [esTodos, setEsTodos] = useState(false);
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  // Foto del estado inicial: vacío al crear; al editar, null hasta que llega el grupo.
  const [inicial, setInicial] = useState(editando ? null : { nombre: '', seleccionados: new Set() });
  const aviso = useAvisoSalir(hayCambios(inicial, { nombre, seleccionados }));

  useEffect(() => {
    (async () => {
      try {
        const [rCatalogo, rGrupo] = await Promise.all([api.pedir('/exercises'), editando ? api.pedir(`/charts/${id}`) : null]);
        if (!rCatalogo.ok || (rGrupo && !rGrupo.ok)) throw new Error();
        setCatalogo((await rCatalogo.json()).exercises);
        if (rGrupo) {
          const { chart } = await rGrupo.json();
          const cargado = { nombre: chart.nombre, seleccionados: new Set(chart.exerciseIds.map(String)) };
          setNombre(cargado.nombre);
          setSeleccionados(cargado.seleccionados);
          setEsTodos(chart.todos === true);
          setInicial(cargado);
        }
      } catch {
        // Un grupo que no existe (o de otro usuario) devuelve 404: de vuelta.
        router.back();
      }
    })();
  }, [id, editando]);

  const alternar = (ex) =>
    setSeleccionados((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(ex._id)) nuevo.delete(ex._id);
      else nuevo.add(ex._id);
      return nuevo;
    });

  const guardar = async () => {
    setError('');
    setGuardando(true);
    try {
      // A "Todos" solo se le envía el nombre: el servidor no acepta una lista para él.
      const datos = esTodos ? { nombre: nombre.trim() } : { nombre: nombre.trim(), exerciseIds: [...seleccionados] };
      const r = await api.pedir(editando ? `/charts/${id}` : '/charts', { method: editando ? 'PUT' : 'POST', body: JSON.stringify(datos) });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.details?.[0] ?? d?.message ?? 'Error al guardar el grupo.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al guardar el grupo.');
      setGuardando(false);
    }
  };

  const borrar = async () => {
    const ok = await preguntar({
      titulo: `¿Eliminar «${nombre}»?`,
      mensaje: 'Solo se borra el grupo: tus ejercicios y tu historial no cambian.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const r = await api.pedir(`/charts/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'Error al borrar el grupo.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al borrar el grupo.');
      setGuardando(false);
    }
  };

  const listo = catalogo && opciones;
  const encabezado = (
    <View style={estilos.encabezado}>
      <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} placeholder="Ej. Empuje, Pierna, Básicos..." maxLength={60} autoFocus={!editando} />
      {esTodos ? (
        <Text style={estilos.ayuda}>Este grupo incluye todos tus ejercicios, también los que crees más adelante: no se eligen a mano.</Text>
      ) : (
        <View style={estilos.seccion}>
          <Text style={estilos.tituloSeccion} accessibilityRole="header">
            Ejercicios del grupo ({contar(seleccionados.size, 'elegido', 'elegidos')})
          </Text>
          <Text style={estilos.ayuda}>Su progreso se calcula igual que el de "Todos", solo con estos ejercicios.</Text>
        </View>
      )}
    </View>
  );
  const pie = editando ? (
    <View style={estilos.eliminar}>
      <BotonEliminar texto="Eliminar grupo" onPress={borrar} desactivado={guardando} />
    </View>
  ) : null;

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right', 'bottom']}>
      {/* El fondo de luz detrás del cristal (paso 10). */}
      <FondoLuz />
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />
        <Text style={estilos.titulo} accessibilityRole="header">{editando ? 'Editar grupo' : 'Nuevo grupo'}</Text>
      </View>
      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        {!listo ? (
          <ZonaCarga etiqueta="Cargando el grupo" estilo={estilos.cargando}>
            <Esqueleto forma="bloque" alto={72} />
            <Esqueleto forma="bloque" alto={240} />
          </ZonaCarga>
        ) : esTodos ? (
          <View style={estilos.flex}>
            {encabezado}
            {pie}
          </View>
        ) : (
          <BuscadorEjercicios
            ejercicios={catalogo}
            opciones={opciones}
            elegidos={seleccionados}
            onTocar={alternar}
            multiple
            encabezado={encabezado}
            pie={pie}
            // Creado desde el buscador: entra en el catálogo y queda marcado en el grupo.
            onCreado={(ex) => {
              setCatalogo((prev) => [...prev, ex]);
              alternar(ex);
            }}
            vacio="Ningún ejercicio coincide."
          />
        )}
        <View style={estilos.pieFijo}>
          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <Boton
            tam="lg"
            anchoCompleto
            texto={guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear grupo'}
            onPress={guardar}
            desactivado={!listo || guardando || !nombre.trim() || (!esTodos && seleccionados.size === 0)}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.xl, color: tokens.color.text },
  encabezado: { gap: MAQUETA.formulario, paddingHorizontal: MAQUETA.margen, paddingBottom: tokens.espacio.md },
  seccion: { gap: tokens.espacio.xs },
  tituloSeccion: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cargando: { gap: tokens.espacio.md, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen },
  eliminar: { alignItems: 'flex-end', paddingTop: tokens.espacio.xl },
  pieFijo: { gap: tokens.espacio.sm, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgGlass },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
