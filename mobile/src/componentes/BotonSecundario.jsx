import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Botón secundario (bloque 12): borde gris y texto, como "Cerrar sesión" o "Reintentar". Con
// `peligro`, el rojo tonal de las acciones destructivas (nunca sólido, como en la web). Zona
// táctil de 48 de alto. El texto nunca se parte: si no cabe, quien lo usa apila los botones.
export default function BotonSecundario({ texto, onPress, peligro = false, desactivado = false, etiqueta }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: desactivado }}
      hitSlop={4}
      style={({ pressed }) => [estilos.boton, peligro && estilos.peligro, pressed && estilos.pulsado, desactivado && estilos.desactivado]}
    >
      <Text style={[estilos.texto, peligro && estilos.textoPeligro]} numberOfLines={1}>
        {texto}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
  },
  peligro: { borderColor: tokens.color.dangerBorder, backgroundColor: tokens.color.dangerFill },
  pulsado: { backgroundColor: tokens.color.surface2 },
  desactivado: { opacity: 0.4 },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.text },
  textoPeligro: { color: tokens.color.error },
});
