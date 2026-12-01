import { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import BuscadorEjercicios from '@/componentes/BuscadorEjercicios.jsx';
import Icono from '@/componentes/Icono.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { URL_WEB } from '@/datos/enlaces.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// "Añadir widget" del modo edición del Inicio (bloque 12c), como CatalogoWidgets en la web: en el
// móvil, una hoja desde abajo (surface-2, esquinas de arriba redondeadas).
//   1. El catálogo: cada widget con su descripción y sus tamaños. Los de un solo dato que ya están
//      (Racha, Progreso total…) salen al final como "Ya está".
//   2. Si el widget apunta a algo, elegirlo: un ejercicio de fuerza (el buscador de siempre), una
//      rutina o un grupo (los que aún no están, y "Crear grupo nuevo", de momento en la web).
// Props: catalogo (del servidor), yaPuestos (Set de tipos), gruposPuestos (Set de ids), grupos (Map),
// onElegir(def, referencia), onCerrar().
const PASO = {
  exercise: 'Elige el ejercicio. Solo los de fuerza: el cardio no tiene 1RM.',
  workout: 'Elige la rutina.',
  chart: 'Elige el grupo.',
};

export default function CatalogoWidgets({ catalogo, yaPuestos, gruposPuestos, grupos, onElegir, onCerrar }) {
  const opciones = useOpciones();
  const [def, setDef] = useState(null);
  const [ejercicios, setEjercicios] = useState(null);
  const [rutinas, setRutinas] = useState(null);
  const [error, setError] = useState('');

  // Lo del segundo paso se pide solo cuando hace falta.
  useEffect(() => {
    if (!def) return undefined;
    let montado = true;
    setError('');
    const pedir = async (ruta, clave, poner, filtro = (x) => x) => {
      try {
        const r = await api.pedir(ruta);
        if (!r.ok) throw new Error();
        const datos = await r.json();
        if (montado) poner(filtro(datos[clave]));
      } catch {
        if (montado) setError(clave === 'exercises' ? 'No se han podido cargar tus ejercicios.' : 'No se han podido cargar tus rutinas.');
      }
    };
    if (def.necesita === 'exercise' && !ejercicios) pedir('/exercises', 'exercises', setEjercicios, (lista) => lista.filter((ex) => ex.tracking === '1RM'));
    if (def.necesita === 'workout' && !rutinas) pedir('/workouts', 'workouts', setRutinas);
    return () => {
      montado = false;
    };
  }, [def, ejercicios, rutinas]);

  const elegir = (d) => (d.necesita ? setDef(d) : onElegir(d, null));
  const disponibles = catalogo.filter((d) => d.disponible);
  const libres = disponibles.filter((d) => !yaPuestos.has(d.tipo));
  const puestos = disponibles.filter((d) => yaPuestos.has(d.tipo));
  const gruposLibres = [...grupos.values()].filter((g) => !gruposPuestos.has(g._id));

  let cuerpo;
  if (!def) {
    cuerpo = (
      <ScrollView contentContainerStyle={estilos.lista}>
        {libres.map((d) => (
          <Pressable key={d.tipo} onPress={() => elegir(d)} accessibilityRole="button" style={({ pressed }) => [estilos.item, pressed && estilos.pulsado]}>
            <View style={estilos.texto}>
              <Text style={estilos.nombre}>{d.nombre}</Text>
              <Text style={estilos.descripcion}>{d.descripcion}</Text>
            </View>
            <View style={estilos.chips} accessibilityLabel={`Tamaños: ${d.tamanos.join(', ')}`}>
              {d.tamanos.map((t) => (
                <Text key={t} style={estilos.chip}>{t}</Text>
              ))}
            </View>
            {d.necesita ? <Icono nombre="adelante" tam={18} /> : null}
          </Pressable>
        ))}
        {puestos.map((d) => (
          <View key={d.tipo} style={[estilos.item, estilos.puesto]}>
            <View style={estilos.texto}>
              <Text style={estilos.nombre}>{d.nombre}</Text>
              <Text style={estilos.descripcion}>{d.descripcion}</Text>
            </View>
            <Text style={estilos.yaEsta}>Ya está</Text>
          </View>
        ))}
      </ScrollView>
    );
  } else if (error) {
    cuerpo = <Text style={estilos.error}>{error}</Text>;
  } else if (def.necesita === 'exercise') {
    cuerpo =
      ejercicios && opciones ? (
        <BuscadorEjercicios ejercicios={ejercicios} opciones={opciones} onTocar={(ex) => onElegir(def, ex._id)} />
      ) : (
        <Text style={estilos.mensaje}>Cargando…</Text>
      );
  } else if (def.necesita === 'workout') {
    if (!rutinas) cuerpo = <Text style={estilos.mensaje}>Cargando…</Text>;
    else if (rutinas.length === 0) cuerpo = <Text style={estilos.mensaje}>Aún no tienes rutinas. Crea una en Entrenar.</Text>;
    else {
      cuerpo = (
        <ScrollView contentContainerStyle={estilos.lista}>
          {rutinas.map((r) => (
            <Pressable key={r._id} onPress={() => onElegir(def, r._id)} accessibilityRole="button" style={({ pressed }) => [estilos.item, pressed && estilos.pulsado]}>
              <View style={estilos.texto}>
                <Text style={estilos.nombre}>{r.nombre}</Text>
                <Text style={estilos.descripcion}>
                  {r.ejercicios.length} {r.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      );
    }
  } else {
    cuerpo = (
      <ScrollView contentContainerStyle={estilos.lista}>
        {gruposLibres.map((g) => (
          <Pressable key={g._id} onPress={() => onElegir(def, g._id)} accessibilityRole="button" style={({ pressed }) => [estilos.item, pressed && estilos.pulsado]}>
            <Text style={estilos.nombre}>{g.nombre}</Text>
          </Pressable>
        ))}
        {/* Crear un grupo: de momento en la web (llega a la app en el paso 4). */}
        <Pressable onPress={() => Linking.openURL(`${URL_WEB}/groups/new`)} accessibilityRole="link" style={({ pressed }) => [estilos.item, pressed && estilos.pulsado]}>
          <Text style={estilos.crear}>+ Crear grupo nuevo</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => (def ? setDef(null) : onCerrar())}>
      <View style={estilos.velo}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar el catálogo" />
        <SafeAreaView edges={['bottom']} style={estilos.hoja}>
          <View style={estilos.cabecera}>
            {def ? <BotonIcono icono="atras" etiqueta="Volver al catálogo" variante="sinFondo" onPress={() => setDef(null)} /> : null}
            <Text style={estilos.titulo} accessibilityRole="header">{def ? def.nombre : 'Añadir widget'}</Text>
            <BotonIcono icono="cerrar" etiqueta="Cerrar" variante="sinFondo" onPress={onCerrar} />
          </View>
          <Text style={estilos.paso}>{def ? PASO[def.necesita] : 'Los de un solo dato que ya tienes salen al final: van una sola vez.'}</Text>
          <View style={estilos.cuerpo}>{cuerpo}</View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: tokens.color.overlay },
  hoja: {
    maxHeight: '90%',
    minHeight: '50%',
    paddingTop: tokens.espacio.lg,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: tokens.color.border,
    borderTopLeftRadius: tokens.radio.lg,
    borderTopRightRadius: tokens.radio.lg,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.lg, color: tokens.color.text },
  paso: { ...fuente(), marginTop: tokens.espacio.xs, marginBottom: tokens.espacio.md, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cuerpo: { flexShrink: 1, minHeight: 200, marginHorizontal: -tokens.espacio.md },
  lista: { paddingHorizontal: tokens.espacio.md, paddingBottom: tokens.espacio.lg, gap: tokens.espacio.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 56, paddingVertical: tokens.espacio.sm, paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.md },
  pulsado: { backgroundColor: tokens.color.hover },
  puesto: { opacity: 0.55 },
  texto: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  descripcion: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  chips: { flexDirection: 'row', gap: tokens.espacio.xs },
  chip: { ...fuenteMono, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.xs },
  yaEsta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  crear: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.accent },
  mensaje: { ...fuente(), padding: tokens.espacio.md, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), padding: tokens.espacio.md, fontSize: tokens.letra.sm, color: tokens.color.error },
});
