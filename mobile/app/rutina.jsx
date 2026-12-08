import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { hayCambios } from '@compartido/cambios.js';
import { etiquetaDe, tipoDisponible } from '@compartido/opciones.js';
import { moverElemento } from '@compartido/orden.js';
import { CALENTAMIENTOS_POR_DEFECTO, DESCANSO_CALENTAMIENTO_POR_DEFECTO, DESCANSO_POR_DEFECTO, SERIES_POR_DEFECTO } from '@compartido/porDefecto.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { useUsuario } from '@/datos/usuario.js';
import { duracionHablada, minutosYSegundos } from '@compartido/tiempo.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import BuscadorEjercicios from '@/componentes/BuscadorEjercicios.jsx';
import Campo from '@/componentes/Campo.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Icono from '@/componentes/Icono.jsx';
import ListaOrdenable, { Asa } from '@/componentes/ListaOrdenable.jsx';
import SelectorIcono from '@/componentes/SelectorIcono.jsx';
import { PICTOGRAMAS_ACTIVOS } from '@compartido/pictogramas.js';
import SelectorPasos from '@/componentes/SelectorPasos.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { useAvisoSalir } from '@/formularios/avisoSalir.js';
import { lineaGrupoTipo } from '@/sesion/textos.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Crear y editar una rutina (bloque 12c, paso 5): el WorkoutForm de la web. /rutina para una nueva y
// /rutina?id=… para editarla, a pantalla completa. De arriba abajo, como en la web:
//   - el nombre y el icono (SelectorIcono, opcional);
//   - los ejercicios añadidos, en el orden de la rutina, que se cambia arrastrando desde el asa ⋮⋮;
//     cada uno con sus series y su descanso (selectores por pasos) y quitar;
//   - "Añadir desde tu catálogo": el buscador; tocar un ejercicio lo añade o lo quita;
//   - al editar, "Eliminar rutina" (las sesiones que la usaron no cambian).
// Salir con cambios sin guardar pregunta antes. Desde el buscador se puede crear un ejercicio nuevo.
export default function Rutina() {
  const { id } = useLocalSearchParams();
  const editando = Boolean(id);
  const opciones = useOpciones();
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState(null);
  const [ejercicios, setEjercicios] = useState([]);
  // Calentamiento (13c-bis): en Lite no se ve, pero los que tenga la rutina viajan en `ejercicios`
  // tal cual llegaron y se guardan igual.
  const conCalentamiento = preferenciasEfectivas(useUsuario()?.preferencias).tipoSerie;
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [inicial, setInicial] = useState(editando ? null : { nombre: '', icono: null, ejercicios: [] });
  const aviso = useAvisoSalir(hayCambios(inicial, { nombre, icono, ejercicios }));

  useEffect(() => {
    (async () => {
      try {
        const [rCatalogo, rRutina] = await Promise.all([api.pedir('/exercises'), editando ? api.pedir(`/workouts/${id}`) : null]);
        if (!rCatalogo.ok || (rRutina && !rRutina.ok)) throw new Error();
        setCatalogo((await rCatalogo.json()).exercises);
        if (rRutina) {
          const { workout } = await rRutina.json();
          setNombre(workout.nombre);
          setIcono(workout.icono ?? null);
          setEjercicios(workout.ejercicios);
          setInicial({ nombre: workout.nombre, icono: workout.icono ?? null, ejercicios: workout.ejercicios });
        }
      } catch {
        router.back();
      }
    })();
  }, [id, editando]);

  const porId = useMemo(() => new Map((catalogo ?? []).map((ex) => [ex._id, ex])), [catalogo]);
  const añadidos = useMemo(() => new Set(ejercicios.map((ej) => ej.exerciseId)), [ejercicios]);

  const alternar = (ex) =>
    setEjercicios((prev) =>
      añadidos.has(ex._id) ? prev.filter((ej) => ej.exerciseId !== ex._id) : [...prev, { exerciseId: ex._id, numSeries: SERIES_POR_DEFECTO, descansoSegundos: DESCANSO_POR_DEFECTO, numCalentamientos: CALENTAMIENTOS_POR_DEFECTO, descansoCalentamientoSegundos: DESCANSO_CALENTAMIENTO_POR_DEFECTO }]
    );
  const quitar = (exerciseId) => setEjercicios((prev) => prev.filter((ej) => ej.exerciseId !== exerciseId));
  const cambiar = (exerciseId, campo, valor) => setEjercicios((prev) => prev.map((ej) => (ej.exerciseId === exerciseId ? { ...ej, [campo]: valor } : ej)));

  const guardar = async () => {
    setError('');
    if (!nombre.trim()) return setError('El nombre de la rutina es obligatorio.');
    if (ejercicios.length === 0) return setError('Añade al menos un ejercicio a la rutina.');
    setGuardando(true);
    try {
      // icono: null quita el que hubiera. El servidor pone el `orden` según la posición.
      const r = await api.pedir(editando ? `/workouts/${id}` : '/workouts', {
        method: editando ? 'PUT' : 'POST',
        body: JSON.stringify({ nombre: nombre.trim(), icono, ejercicios }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.details?.[0] ?? d?.message ?? 'Error al guardar la rutina.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al guardar la rutina.');
      setGuardando(false);
    }
  };

  const borrar = async () => {
    const ok = await preguntar({
      titulo: '¿Eliminar esta rutina?',
      mensaje: 'Las sesiones que la usen no se verán afectadas. Esta acción no se puede deshacer.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const r = await api.pedir(`/workouts/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'Error al eliminar la rutina.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al eliminar la rutina.');
      setGuardando(false);
    }
  };

  const listo = catalogo && opciones;

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right', 'bottom']}>
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de rutinas" onPress={() => router.back()} />
        <Text style={estilos.titulo} accessibilityRole="header">{editando ? 'Editar rutina' : 'Nueva rutina'}</Text>
      </View>
      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        {!listo ? (
          <ZonaCarga etiqueta="Cargando la rutina" estilo={estilos.cargando}>
            <Esqueleto forma="bloque" alto={72} />
            <Esqueleto forma="bloque" alto={200} />
          </ZonaCarga>
        ) : (
          <ScrollView scrollEnabled={!arrastrando} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
            <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} placeholder="Ej. Push, Día de empuje..." autoFocus={!editando} />
            {/* Oculto mientras los pictogramas estén apagados: todas las opciones serían la misma pesa. El
                icono que ya tenga la rutina se conserva al guardar. */}
            {PICTOGRAMAS_ACTIVOS ? <SelectorIcono valor={icono} onCambiar={setIcono} /> : null}

            {ejercicios.length > 0 ? (
              <View style={estilos.seccion}>
                <Text style={estilos.tituloSeccion} accessibilityRole="header">Ejercicios añadidos ({ejercicios.length})</Text>
                <ListaOrdenable ids={ejercicios.map((ej) => ej.exerciseId)} onMover={(desde, hasta) => setEjercicios((prev) => moverElemento(prev, desde, hasta))} onArrastrando={setArrastrando}>
                  {(exerciseId, asa) => {
                    const ej = ejercicios.find((e) => e.exerciseId === exerciseId);
                    const ex = porId.get(exerciseId);
                    const nombreEj = ex?.nombre ?? 'Ejercicio';
                    return (
                      <View style={estilos.añadido}>
                        <ContornoCristal radio={tokens.radio.lg} />
                        <View style={estilos.añadidoCabecera}>
                          <Asa {...asa} accessibilityLabel={`Mover ${nombreEj}`} />
                          <View style={estilos.flex}>
                            <Text style={estilos.nombreEj} numberOfLines={1}>{nombreEj}</Text>
                            {ex ? <Text style={estilos.lineaEj} numberOfLines={1}>{lineaGrupoTipo(ex, opciones, etiquetaDe)}</Text> : null}
                          </View>
                          {/* Un cardio que ya estaba se queda, pero en la sesión saldrá bloqueado. */}
                          {ex && !tipoDisponible(opciones, ex.tipo) ? <Text style={estilos.proximamente}>Próximamente</Text> : null}
                          <Pressable onPress={() => quitar(exerciseId)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Quitar ${nombreEj}`} style={estilos.quitar}>
                            <Icono nombre="cerrar" tam={18} />
                          </Pressable>
                        </View>
                        <View style={estilos.controles}>
                          <SelectorPasos
                            etiqueta="Series"
                            valor={ej.numSeries}
                            onCambiar={(v) => cambiar(exerciseId, 'numSeries', v)}
                            min={1}
                            max={20}
                            textoAccesible={(v) => `${v} ${v === 1 ? 'serie' : 'series'}`}
                            textoMenos="Una serie menos"
                            textoMas="Una serie más"
                          />
                          <SelectorPasos
                            etiqueta="Descanso"
                            valor={ej.descansoSegundos}
                            onCambiar={(v) => cambiar(exerciseId, 'descansoSegundos', v)}
                            paso={15}
                            min={0}
                            max={900}
                            formato={minutosYSegundos}
                            textoAccesible={duracionHablada}
                            textoMenos="Quitar 15 segundos"
                            textoMas="Añadir 15 segundos"
                          />
                        </View>
                        {/* Calentamiento (13c-bis): cuántos y su propio descanso, que solo aparece con
                            1 o más. La línea separa las filas para que cada "Descanso" se lea con lo
                            de su izquierda. En Lite no se ve. */}
                        {conCalentamiento ? (
                          <View style={[estilos.controles, estilos.controlesCalentamiento]}>
                            <SelectorPasos
                              etiqueta="Calentamiento"
                              valor={ej.numCalentamientos ?? CALENTAMIENTOS_POR_DEFECTO}
                              onCambiar={(v) => cambiar(exerciseId, 'numCalentamientos', v)}
                              min={0}
                              max={10}
                              textoAccesible={(v) => `${v} ${v === 1 ? 'serie' : 'series'} de calentamiento`}
                              textoMenos="Un calentamiento menos"
                              textoMas="Un calentamiento más"
                            />
                            {(ej.numCalentamientos ?? 0) > 0 ? (
                              <SelectorPasos
                                etiqueta="Descanso"
                                valor={ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO}
                                onCambiar={(v) => cambiar(exerciseId, 'descansoCalentamientoSegundos', v)}
                                paso={15}
                                min={0}
                                max={900}
                                formato={minutosYSegundos}
                                textoAccesible={(v) => `Descanso del calentamiento: ${duracionHablada(v)}`}
                                textoMenos="Quitar 15 segundos al calentamiento"
                                textoMas="Añadir 15 segundos al calentamiento"
                              />
                            ) : (
                              <View style={estilos.flex} />
                            )}
                          </View>
                        ) : null}
                      </View>
                    );
                  }}
                </ListaOrdenable>
              </View>
            ) : null}

            <View style={estilos.seccion}>
              <Text style={estilos.tituloSeccion} accessibilityRole="header">Añadir desde tu catálogo</Text>
              <View style={estilos.buscador}>
                <BuscadorEjercicios
                  ejercicios={catalogo}
                  opciones={opciones}
                  elegidos={añadidos}
                  onTocar={alternar}
                  multiple
                  enLinea
                  // Creado desde el buscador: entra en el catálogo y se añade a la rutina.
                  onCreado={(ex) => {
                    setCatalogo((prev) => [...prev, ex]);
                    alternar(ex);
                  }}
                />
              </View>
            </View>

            {editando ? (
              <View style={estilos.eliminar}>
                <BotonEliminar texto="Eliminar rutina" onPress={borrar} desactivado={guardando} />
              </View>
            ) : null}
          </ScrollView>
        )}
        <View style={estilos.pie}>
          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <Boton
            tam="lg"
            anchoCompleto
            texto={guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear rutina'}
            onPress={guardar}
            desactivado={!listo || guardando || !nombre.trim() || ejercicios.length === 0}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1, minWidth: 0 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.xl, color: tokens.color.text },
  contenido: { gap: MAQUETA.formulario, paddingHorizontal: MAQUETA.margen, paddingTop: tokens.espacio.md, paddingBottom: tokens.espacio.xl },
  cargando: { gap: tokens.espacio.md, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen },
  seccion: { gap: MAQUETA.seccion },
  tituloSeccion: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  // El buscador lleva su propio margen a los lados: aquí se le devuelve el ancho de la página.
  buscador: { marginHorizontal: -MAQUETA.margen },
  // Como .addedItem de la web: 16 de relleno y entre la cabecera y los controles.
  añadido: { gap: tokens.espacio.md, padding: tokens.espacio.md, borderRadius: tokens.radio.lg, ...estiloCristal() },
  añadidoCabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  nombreEj: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  lineaEj: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  quitar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  controles: { flexDirection: 'row', gap: tokens.espacio.md },
  // La línea fina entre las series y el calentamiento (13c-bis).
  controlesCalentamiento: { paddingTop: tokens.espacio.md, borderTopWidth: 1, borderColor: tokens.color.border },
  eliminar: { alignItems: 'flex-end' },
  pie: { gap: tokens.espacio.sm, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgGlass },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
