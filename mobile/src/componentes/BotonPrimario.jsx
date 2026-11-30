import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Botón primario (bloque 12a): cristal oscuro con borde y texto verdes, como el de la web (0059).
// Pendiente de la traducción del design system: el borde de la web es un degradado
// (color-action-border), que React Native no pinta con estilos; aquí va sólido (color-accent)
// hasta añadir expo-linear-gradient. Al pulsar, escala a 0.98 como en la web.
export default function BotonPrimario({ texto, onPress, desactivado = false }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado }}
      style={({ pressed }) => [estilos.boton, pressed && estilos.pulsado, desactivado && estilos.desactivado]}
    >
      <Text style={estilos.texto} numberOfLines={1}>
        {texto}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 48,
    paddingHorizontal: tokens.espacio.lg,
    borderRadius: tokens.radio.pill,
    borderWidth: 1,
    borderColor: tokens.color.accent,
    backgroundColor: tokens.color.actionGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulsado: { transform: [{ scale: 0.98 }] },
  desactivado: { opacity: 0.4 },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.accent },
});
