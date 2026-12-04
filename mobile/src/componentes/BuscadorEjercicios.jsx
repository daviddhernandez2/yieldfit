import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { filtrarCatalogo } from '@compartido/catalogo.js';
import { puedeCrearEjercicio } from '@compartido/ejercicios.js';
import { etiquetaDe, tipoDisponible } from '@compartido/opciones.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import CrearEjercicio from '@/componentes/CrearEjercicio.jsx';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import Icono from '@/componentes/Icono.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { lineaGrupoTipo } from '@/sesion/textos.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';

// Buscador de ejercicios (bloque 12c): el ExercisePicker de la web. Un campo de búsqueda, los
// grupos musculares en chips y la lista con su Miniatura; el filtro es el de la web
// (compartido/catalogo.js). Lo usan la pantalla Elegir de la sesión (añadir y reemplazar) y el
// catálogo de widgets del Inicio (Récord de un ejercicio).
//
// Props: ejercicios (el catálogo), opciones (las del servidor), excluidos (Set de ids que no salen),
// elegidos (Set de ids marcados), onTocar(ejercicio), multiple (casillas en vez de una opción),
// vacio (texto si no hay ninguno), encabezado y pie (lo que va antes y después de la lista, dentro
// de su desplazamiento: p. ej. el nombre de un grupo y "Eliminar grupo"), enLinea (sin lista propia
// que se desplace: para ir dentro de la ScrollView de un formulario largo, como el de rutina),
// onCreado(ejercicio) (si se pasa, cuando lo buscado no existe sale "+ Crear «…»" y se crea ahí
// mismo, como en la web); margen (a los lados del campo, los chips y la lista: el de la página;
// la hoja del catálogo de widgets pasa el suyo).
//
// La lista es una sola tarjeta de cristal con líneas entre filas, como .catalogo en la web y la
// pestaña Ejercicios (bloque 12e): el contorno de luz va de esquina a esquina de la tarjeta entera,
// y eso no se puede repartir entre las filas de una FlatList. Son unas decenas de ejercicios: no
// hace falta virtualizar.
export default function BuscadorEjercicios({ ejercicios, opciones, excluidos, elegidos, onTocar, multiple = false, vacio = 'Ningún ejercicio coincide.', encabezado = null, pie = null, enLinea = false, onCreado, margen = MAQUETA.margen }) {
  const [busqueda, setBusqueda] = useState('');
  const [grupo, setGrupo] = useState(null);
  const [creando, setCreando] = useState(false);
  const puedeCrear = Boolean(onCreado) && puedeCrearEjercicio(ejercicios, busqueda);
  const alCrear = (ex) => {
    setCreando(false);
    setBusqueda('');
    onCreado(ex);
  };
  const visibles = useMemo(() => filtrarCatalogo({ ejercicios, excluidos: excluidos ?? new Set(), grupo, busqueda }), [ejercicios, excluidos, grupo, busqueda]);

  const lados = margen === MAQUETA.margen ? null : { marginHorizontal: margen };
  const relleno = margen === MAQUETA.margen ? null : { paddingHorizontal: margen };

  const fila = (item, index) => {
    const elegido = elegidos?.has(item._id) ?? false;
    const disponible = tipoDisponible(opciones, item.tipo);
    return (
      <Pressable
        onPress={() => onTocar(item)}
        disabled={!disponible}
        accessibilityRole={multiple ? 'checkbox' : 'radio'}
        accessibilityState={{ checked: elegido, disabled: !disponible }}
        style={({ pressed }) => [estilos.fila, index > 0 && estilos.separada, elegido && estilos.filaElegida, pressed && estilos.pulsada, !disponible && estilos.bloqueada]}
      >
        <Miniatura id={elegirPictograma(item)} tam={40} />
        <View style={estilos.flex}>
          <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
          <Text style={estilos.linea} numberOfLines={1}>{lineaGrupoTipo(item, opciones, etiquetaDe)}</Text>
        </View>
        {!disponible ? <Text style={estilos.proximamente}>Próximamente</Text> : elegido ? <Icono nombre="hecho" tam={20} color={tokens.color.accent} /> : null}
      </Pressable>
    );
  };

  const filas = visibles.length ? (
    <View style={estilos.tarjeta}>
      <ContornoCristal radio={tokens.radio.lg} />
      {visibles.map((item, index) => <View key={item._id}>{fila(item, index)}</View>)}
    </View>
  ) : puedeCrear ? null : (
    <Text style={estilos.vacio}>{vacio}</Text>
  );

  return (
    <View style={enLinea ? null : estilos.caja}>
      {encabezado}
      <View style={estilos.filtros}>
        <TextInput
          style={[estilos.buscar, lados]}
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar ejercicio"
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel="Buscar ejercicio"
          autoCorrect={false}
          clearButtonMode="while-editing"
          selectionColor={tokens.color.accent}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[estilos.chips, relleno]} keyboardShouldPersistTaps="handled">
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
      {/* Lo buscado no existe: crearlo aquí mismo, sin salir de la pantalla. */}
      {creando ? (
        <CrearEjercicio nombreInicial={busqueda.trim()} grupoInicial={grupo} opciones={opciones} onCreado={alCrear} onCancelar={() => setCreando(false)} />
      ) : puedeCrear ? (
        <Pressable onPress={() => setCreando(true)} accessibilityRole="button" style={({ pressed }) => [estilos.crear, lados, pressed && estilos.pulsada]}>
          <Text style={estilos.textoCrear} numberOfLines={1}>+ Crear «{busqueda.trim()}»</Text>
        </Pressable>
      ) : null}
      {creando ? null : enLinea ? (
        <View style={[estilos.lista, relleno]}>
          {filas}
          {pie}
        </View>
      ) : (
        <ScrollView contentContainerStyle={[estilos.lista, relleno]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {filas}
          {pie}
        </ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  // 16 entre el campo, los chips y la lista, como .picker de la web.
  filtros: { gap: tokens.espacio.md, paddingBottom: tokens.espacio.md },
  buscar: {
    ...fuente(),
    marginHorizontal: MAQUETA.margen,
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  chips: { gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgElevated },
  chipActivo: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  chipTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  chipTextoActivo: { color: tokens.color.accent },
  lista: { paddingHorizontal: MAQUETA.margen, paddingBottom: tokens.espacio.lg, gap: tokens.espacio.md },
  tarjeta: { borderRadius: tokens.radio.lg, overflow: 'hidden', ...estiloCristal() },
  // Como .catalogoItem de la web: 16 de relleno y una línea entre filas; la elegida, con fondo verde.
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, padding: tokens.espacio.md },
  separada: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  filaElegida: { backgroundColor: tokens.color.accentSoft },
  pulsada: { backgroundColor: tokens.color.hover },
  bloqueada: { opacity: 0.5 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  vacio: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted, padding: tokens.espacio.md },
  crear: { minHeight: 48, justifyContent: 'center', marginHorizontal: MAQUETA.margen, marginBottom: tokens.espacio.xs, paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.md, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong },
  textoCrear: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.accent },
});
