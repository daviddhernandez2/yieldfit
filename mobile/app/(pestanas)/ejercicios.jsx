import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { MENSAJE_BORRAR_EJERCICIO, tituloBorrarEjercicio } from '@compartido/ejercicios.js';
import { etiquetaDe, tipoDisponible } from '@compartido/opciones.js';
import { elegirPictograma, figuraAPintar } from '@compartido/trazosPictograma.js';
import Cabecera from '@/componentes/Cabecera.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import PantallaPestana from '@/componentes/CabeceraApp.jsx';
import Chip from '@/componentes/Chip.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Icono from '@/componentes/Icono.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { lineaGrupoTipo } from '@/sesion/textos.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Ejercicios (bloque 12c, paso 6): la página Exercises de la web.
//   - Arriba, "+" para uno nuevo; debajo, buscar y los grupos musculares en chips ("Todos" es la
//     ausencia de filtro).
//   - La lista en una tarjeta: el pictograma (tocarlo lo ve en grande), el nombre con su grupo y
//     tipo (tocarlo abre el formulario para editarlo), "Próximamente" en los de cardio y la papelera.
//   - Borrar pregunta antes, con el texto de la web (compartido/ejercicios.js). Si el servidor no
//     deja (p. ej. es el único ejercicio de una rutina), el motivo sale sobre la lista.
// La lista se pide de nuevo al volver a la pestaña (puede haber uno nuevo o editado).
const TODOS = { value: 'todos', label: 'Todos' };


export default function Ejercicios() {
  const hueco = useHuecoBarra();
  const opciones = useOpciones();
  const [ejercicios, setEjercicios] = useState(null);
  const [error, setError] = useState('');
  const [errorBorrado, setErrorBorrado] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const cargar = useCallback(async () => {
    try {
      const r = await api.pedir('/exercises');
      if (r.status === 401) return router.replace('/login');
      if (!r.ok) throw new Error();
      setEjercicios((await r.json()).exercises);
      setError('');
    } catch {
      setError('Error al cargar los ejercicios.');
    }
    return undefined;
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const visibles = useMemo(() => {
    let lista = ejercicios ?? [];
    if (filtro !== 'todos') lista = lista.filter((ex) => ex.grupoMuscular === filtro);
    const q = busqueda.trim().toLowerCase();
    if (q) lista = lista.filter((ex) => ex.nombre.toLowerCase().includes(q));
    return lista;
  }, [ejercicios, filtro, busqueda]);

  const borrar = async (ex) => {
    const ok = await preguntar({
      titulo: tituloBorrarEjercicio(ex.nombre),
      mensaje: MENSAJE_BORRAR_EJERCICIO,
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setErrorBorrado('');
    try {
      const r = await api.pedir(`/exercises/${ex._id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'Error al eliminar el ejercicio.');
      }
      setEjercicios((prev) => prev.filter((e) => e._id !== ex._id));
    } catch (e) {
      setErrorBorrado(e.message || 'Error al eliminar el ejercicio.');
    }
  };

  const verPictograma = (ex) =>
    router.push({
      pathname: '/pictograma',
      params: { id: elegirPictograma(ex) ?? '', nombre: ex.nombre, grupo: etiquetaDe(opciones.gruposMusculares, ex.grupoMuscular), tipo: etiquetaDe(opciones.tipos, ex.tipo) },
    });

  const listo = ejercicios && opciones && !error;
  const filtros = opciones ? [TODOS, ...opciones.gruposMusculares] : [TODOS];

  // Título, buscador y chips: van dentro del contenido (pasan por debajo de la cabecera al desplazar).
  const encabezado = (
    <View>
      <Cabecera titulo="Ejercicios" />
      <View style={estilos.filtros}>
        <TextInput
          style={estilos.buscar}
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar"
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel="Buscar ejercicio"
          autoCorrect={false}
          clearButtonMode="while-editing"
          selectionColor={tokens.color.accent}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.carrusel} contentContainerStyle={estilos.chips}>
          {filtros.map((f) => (
            <Chip key={f.value} texto={f.label} seleccionado={filtro === f.value} onPress={() => setFiltro(f.value)} />
          ))}
        </ScrollView>
      </View>
      {errorBorrado ? <Text style={estilos.error} accessibilityRole="alert">{errorBorrado}</Text> : null}
    </View>
  );

  // La cabecera de la app (CabeceraApp): a la izquierda, "+" para un ejercicio nuevo.
  return (
    <PantallaPestana ruta="/ejercicios" izquierda={<BotonIcono icono="mas" etiqueta="Nuevo ejercicio" onPress={() => router.push('/ejercicio')} />}>
      {({ arriba, alDesplazar }) =>
        error ? (
          <View style={[estilos.margen, { paddingTop: arriba }]}>
            <Cabecera titulo="Ejercicios" />
            <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
          </View>
        ) : !listo ? (
          // Mientras llegan: la tarjeta con seis filas (pictograma, nombre y tipo), como en la web.
          <View style={{ paddingTop: arriba }}>
            <View style={estilos.margen}>
              <Cabecera titulo="Ejercicios" />
            </View>
            <ZonaCarga etiqueta="Cargando tus ejercicios" estilo={[estilos.tarjeta, estilos.margen]}>
              <ContornoCristal radio={tokens.radio.lg} />
              {[48, 36, 55, 42, 30, 50].map((ancho) => (
                <View key={ancho} style={estilos.fila}>
                  <Esqueleto forma="bloque" ancho={40} alto={40} />
                  <View style={estilos.texto}>
                    <Esqueleto ancho={`${ancho}%`} alto={16} />
                    <Esqueleto ancho={72} alto={12} />
                  </View>
                </View>
              ))}
            </ZonaCarga>
          </View>
        ) : (
          // Una sola tarjeta de cristal con todas las filas (paso 10): el contorno de luz va de esquina
          // a esquina de la tarjeta entera, y eso no se puede repartir entre las filas de una
          // FlatList. Los ejercicios de una persona son unas decenas: no hace falta virtualizar.
          <ScrollView
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            onScroll={alDesplazar}
            scrollEventThrottle={16}
            contentContainerStyle={[estilos.margen, { paddingTop: arriba, paddingBottom: hueco }]}
          >
            {encabezado}
            {visibles.length === 0 ? (
              <Text style={estilos.vacio}>No hay ejercicios que coincidan con los filtros.</Text>
            ) : (
              <View style={estilos.tarjeta}>
                <ContornoCristal radio={tokens.radio.lg} />
                {visibles.map((item, index) => (
              <View key={item._id} style={[estilos.fila, index > 0 && estilos.separada]}>
                {/* Con los pictogramas apagados no hay nada que ver en grande: la Miniatura sola. */}
                {figuraAPintar(elegirPictograma(item)) ? (
                  <Pressable onPress={() => verPictograma(item)} accessibilityRole="imagebutton" accessibilityLabel={`Ver ${item.nombre} en grande`}>
                    <Miniatura id={elegirPictograma(item)} tam={40} />
                  </Pressable>
                ) : (
                  <Miniatura id={null} tam={40} />
                )}
                <Pressable onPress={() => router.push({ pathname: '/ejercicio', params: { id: item._id } })} accessibilityRole="button" accessibilityLabel={`Editar ${item.nombre}`} style={estilos.texto}>
                  <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
                  <Text style={estilos.linea} numberOfLines={1}>{lineaGrupoTipo(item, opciones, etiquetaDe)}</Text>
                </Pressable>
                {!tipoDisponible(opciones, item.tipo) ? <Text style={estilos.proximamente}>Próximamente</Text> : null}
                {/* La papelera, gris; al pulsarla, roja sobre rojo tonal (como el hover de la web). */}
                <Pressable onPress={() => borrar(item)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Eliminar ${item.nombre}`} style={({ pressed }) => [estilos.papelera, pressed && estilos.papeleraPulsada]}>
                  {({ pressed }) => <Icono nombre="papelera" tam={20} color={pressed ? tokens.color.error : tokens.color.textMuted} />}
                </Pressable>
              </View>
                ))}
              </View>
            )}
          </ScrollView>
        )
      }
    </PantallaPestana>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  filtros: { gap: tokens.espacio.sm, paddingBottom: tokens.espacio.md },
  buscar: {
    ...fuente(),
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.bgElevated,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  // Los chips se salen hasta el borde de la pantalla al desplazarse (como en la web).
  chips: { gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen },
  carrusel: { marginHorizontal: -MAQUETA.margen },
  margen: { marginHorizontal: MAQUETA.margen },
  // La lista es una sola tarjeta de cristal (radius-lg) con filas separadas por una línea.
  tarjeta: { borderRadius: tokens.radio.lg, overflow: 'hidden', ...estiloCristal() },
  // 16 arriba y abajo, como .rowMain de la web.
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, paddingVertical: tokens.espacio.md, paddingLeft: tokens.espacio.md, paddingRight: tokens.espacio.xs },
  separada: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  texto: { flex: 1, minWidth: 0, gap: 2, justifyContent: 'center', minHeight: 44 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  papelera: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.sm },
  papeleraPulsada: { backgroundColor: tokens.color.dangerFill },
  vacio: { ...fuente(), padding: tokens.espacio.lg, textAlign: 'center', fontSize: tokens.letra.base, color: tokens.color.textMuted },
  error: { ...fuente(), paddingBottom: tokens.espacio.sm, fontSize: tokens.letra.sm, color: tokens.color.error },
});
