import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import { tokens, fuente } from '@/tema/index.js';
import { MEDIDAS } from './medidas.js';

// Marco común de todos los widgets (bloque 12c): la anatomía de la tarjeta Widget del design
// system, como MarcoWidget en la web. Pinta la tarjeta (de cristal con su borde, como .glassCard de
// la web; radius-lg, relleno de 20 px), la cabecera de 20 px (etiqueta en una pastilla a la izquierda y el dato secundario a la
// derecha) y el contenido ALINEADO ARRIBA, 16 px por debajo. Cada widget solo pone su contenido.
//
// Props: etiqueta, dato (texto o un elemento, p. ej. un BotonIcono), etiquetaAccesible, onPress
// (si se pasa, la tarjeta entera se puede tocar: Última sesión), atenuado (modo edición: borde
// discontinuo, el contenido al 35 % y la etiqueta a la vista), levantado (se está arrastrando: borde
// verde), onAltoContenido(alto) (el grupo, para desplegar) y menu (bloque 20: el menú del rango, a la
// derecha de la cabecera, tras el dato).
//
// Con onPress y menu (Peso corporal), el menú no puede ir dentro del botón de la tarjeta: VoiceOver
// lo juntaría con ella y no se podría elegir. La tarjeta es entonces una vista con un Pressable que
// la cubre por detrás; la cabecera y el contenido dejan pasar los toques (pointerEvents) y solo el
// menú los recibe.
export default function MarcoWidget({ etiqueta, dato, etiquetaAccesible, onPress, menu = null, atenuado = false, levantado = false, onAltoContenido, children }) {
  const estirado = Boolean(onPress && menu);
  // En edición, el borde discontinuo (o el verde al arrastrar) sustituye al borde del cristal.
  const cuerpo = (
    <>
      {atenuado || levantado ? null : <ContornoCristal radio={tokens.radio.lg} />}
      {estirado ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={etiquetaAccesible ?? etiqueta}
          style={({ pressed }) => [StyleSheet.absoluteFill, pressed && estilos.pulsado]}
        />
      ) : null}
      <View style={estilos.cabecera} pointerEvents={estirado ? 'box-none' : 'auto'}>
        <View style={estilos.pastilla} pointerEvents={estirado ? 'none' : 'auto'}>
          <Text style={estilos.etiqueta} numberOfLines={1}>{etiqueta}</Text>
        </View>
        {dato || menu ? (
          <View style={estilos.datoYMenu} pointerEvents="box-none">
            {typeof dato === 'string' ? <Text style={estilos.dato} numberOfLines={1}>{dato}</Text> : dato ?? null}
            {menu}
          </View>
        ) : null}
      </View>
      <View
        style={[estilos.contenido, atenuado && estilos.atenuado]}
        pointerEvents={estirado ? 'none' : 'auto'}
        accessibilityElementsHidden={estirado}
        importantForAccessibility={estirado ? 'no-hide-descendants' : 'auto'}
        onLayout={onAltoContenido ? (ev) => onAltoContenido(ev.nativeEvent.layout.height) : undefined}>
        {children}
      </View>
    </>
  );
  if (onPress && !estirado) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiquetaAccesible ?? etiqueta} style={({ pressed }) => [estilos.widget, pressed && estilos.pulsado, atenuado && estilos.editando, levantado && estilos.levantado]}>
        {cuerpo}
      </Pressable>
    );
  }
  return (
    <View style={[estilos.widget, atenuado && estilos.editando, levantado && estilos.levantado]} accessibilityLabel={etiquetaAccesible ?? etiqueta}>
      {cuerpo}
    </View>
  );
}

const estilos = StyleSheet.create({
  widget: {
    flex: 1,
    padding: MEDIDAS.relleno,
    borderRadius: tokens.radio.lg,
    ...estiloCristal(),
    overflow: 'hidden',
  },
  pulsado: { backgroundColor: tokens.color.surface2 },
  editando: { borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong },
  levantado: { borderWidth: 1, borderStyle: 'solid', borderColor: tokens.color.accent },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, height: MEDIDAS.cabecera },
  // La etiqueta en una pastilla: 12 px, peso 500, apagada, sobre surface-2 con borde.
  pastilla: {
    flexShrink: 1,
    minWidth: 0,
    height: MEDIDAS.cabecera,
    justifyContent: 'center',
    paddingHorizontal: tokens.espacio.sm,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  datoYMenu: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs, flexShrink: 0 },
  dato: { ...fuente(), flexShrink: 0, fontSize: 13, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  contenido: { marginTop: tokens.espacio.md, minWidth: 0 },
  atenuado: { opacity: 0.35 },
});
