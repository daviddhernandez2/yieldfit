import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { paradasDegradado, propsParada } from '@/tema/degradado.js';
import { tokens, fuente } from '@/tema/index.js';

// Botón (bloque 12): la tarjeta Button del design system en React Native, como
// client/src/components/Button en la web. Variantes y tamaños, los del sistema:
//   - primary: cristal oscuro (color-action-glass) con borde de luz verde en degradado
//     (color-action-border) y texto color-on-action. Al pulsar, el cristal se llena de verde
//     (color-action-glass-hover) y el texto pasa a color-on-action-hover. Una por pantalla.
//   - outline: cristal sutil (color-outline-glass), borde de 1,5 px color-outline-border y texto
//     verde. Acciones secundarias y "Cancelar".
//   - danger: rojo tonal (color-danger-fill, borde color-danger-border, texto color-on-danger),
//     nunca sólido. Para confirmar borrados.
//   - ghost: sin fondo ni borde; al pulsar, color-hover. Acciones terciarias.
// Tamaños: sm 36 (dentro de tarjetas y filas), md 48 (formularios, por defecto), lg 52 (el CTA de
// una pantalla). Al pulsar escala a 0,98. Desactivado, opacidad 0,5. El texto nunca se parte.
//
// React Native no pinta degradados en un borde: el primario se dibuja como en la web, por capas
// (bloque 12e). En la web, el degradado verde del borde (color-action-border) ocupa todo el botón y
// el cristal oscuro (color-action-glass, opaco al 62 %) va encima, dejando 1 px de borde: el verde
// se transparenta por el cristal y el botón se ve verde oscuro, más claro arriba. Antes, aquí el
// degradado era solo el trazo del borde y el interior quedaba casi negro. Las capas, de abajo
// arriba: el degradado entero (react-native-svg, ya en la app por los pictogramas), el cristal a
// 1 px del borde y, al pulsar, el relleno verde (color-action-glass-hover).
const ALTO = { sm: 36, md: 48, lg: 52 };
const COLOR_TEXTO = { primary: tokens.color.onAction, outline: tokens.color.accent, danger: tokens.color.onDanger, ghost: tokens.color.textMuted };

// Una píldora rellena con un degradado de los tokens (CSS), del tamaño medido del botón.
const Degradado = ({ id, css, ancho, alto }) => {
  const paradas = paradasDegradado(css) ?? [];
  if (!ancho || !alto) return null;
  return (
    <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {paradas.map((p) => (
            <Stop key={p.offset} offset={p.offset} {...propsParada(p.color)} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={ancho} height={alto} rx={alto / 2} fill={`url(#${id})`} />
    </Svg>
  );
};

// El fondo del primario, por capas: se mide a sí mismo y ocupa toda la caja del padre (que tiene que
// ser una píldora). Lo usan este botón y la opción Pro del selector de modo (Segmentado con cristal).
export function FondoPrimario({ pulsado = false }) {
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => setMedida({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}
    >
      <Degradado id="borde-primario" css={pulsado ? tokens.color.actionBorderHover : tokens.color.actionBorder} {...medida} />
      <View style={estilos.cristalPrimario} />
      {pulsado ? <Degradado id="relleno-primario" css={tokens.color.actionGlassHover} {...medida} /> : null}
    </View>
  );
}

// `estilo`: solo para colocarlo (p. ej. flexGrow en una fila de botones), nunca para cambiar su aspecto.
// `delante(color)`: un dibujo pequeño antes del texto, del color del texto (p. ej. el ▶ de Empezar,
// como el IconPlay de la web).
export default function Boton({ texto, onPress, variante = 'primary', tam = 'md', desactivado = false, anchoCompleto = false, etiqueta, estilo, delante }) {
  const [pulsado, setPulsado] = useState(false);
  const primario = variante === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      onPressIn={() => setPulsado(true)}
      onPressOut={() => setPulsado(false)}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: desactivado }}
      hitSlop={tam === 'sm' ? 6 : 0}
      style={[
        estilos.boton,
        { minHeight: ALTO[tam] },
        tam === 'sm' && estilos.sm,
        anchoCompleto && estilos.anchoCompleto,
        estilos[variante],
        pulsado && estilos.pulsado,
        pulsado && variante === 'ghost' && estilos.ghostPulsado,
        desactivado && estilos.desactivado,
        estilo,
      ]}
    >
      {primario ? <FondoPrimario pulsado={pulsado} /> : null}
      {delante ? delante(primario && pulsado ? tokens.color.onActionHover : COLOR_TEXTO[variante]) : null}
      <Text
        style={[
          estilos.texto,
          tam === 'sm' && estilos.textoSm,
          estilos[`texto_${variante}`],
          primario && pulsado && { color: tokens.color.onActionHover },
        ]}
        numberOfLines={1}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    flexDirection: 'row',
    gap: tokens.espacio.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.espacio.lg,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
  },
  anchoCompleto: { alignSelf: 'stretch' },
  sm: { paddingHorizontal: tokens.espacio.md },
  // El fondo del primario lo pintan sus capas (arriba): el botón en sí, transparente.
  primary: { backgroundColor: 'transparent' },
  cristalPrimario: { position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderRadius: tokens.radio.pill, backgroundColor: tokens.color.actionGlass },
  outline: { backgroundColor: tokens.color.outlineGlass, borderWidth: 1.5, borderColor: tokens.color.outlineBorder },
  danger: { backgroundColor: tokens.color.dangerFill, borderWidth: 1, borderColor: tokens.color.dangerBorder },
  ghost: { backgroundColor: 'transparent', paddingHorizontal: tokens.espacio.md },
  ghostPulsado: { backgroundColor: tokens.color.hover },
  pulsado: { transform: [{ scale: 0.98 }] },
  desactivado: { opacity: 0.5 },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base },
  textoSm: { fontSize: tokens.letra.sm },
  texto_primary: { color: tokens.color.onAction },
  texto_outline: { color: tokens.color.accent },
  texto_danger: { color: tokens.color.onDanger },
  texto_ghost: { color: tokens.color.textMuted },
});
