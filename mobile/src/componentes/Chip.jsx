import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Chip (bloque 12c): la tarjeta Chip del design system, como client/src/components/Chip en la web.
// Píldora seleccionable para filtros y selectores: gris sin seleccionar (color-bg-elevated, borde
// color-border, texto apagado) y verde seleccionada (color-accent sobre color-accent-soft). Al pulsar
// se hunde un poco (0,98). Quien lo usa guarda cuál está seleccionado.
export default function Chip({ texto, seleccionado = false, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      hitSlop={6}
      style={({ pressed }) => [estilos.chip, seleccionado && estilos.seleccionado, pressed && estilos.pulsado]}
    >
      <Text style={[estilos.texto, seleccionado && estilos.textoSeleccionado]} numberOfLines={1}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  chip: {
    paddingVertical: tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.bgElevated,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  seleccionado: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accent },
  pulsado: { transform: [{ scale: 0.98 }] },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  textoSeleccionado: { color: tokens.color.accent },
});
