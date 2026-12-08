import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens, fuente, curvaEstandar } from '@/tema/index.js';

// Interruptor (bloque 13b), como client/src/components/Interruptor en la web: una fila con el título
// (base 500) y su ayuda en gris, y a la derecha la pista de 44 × 26 con el círculo de 18. Encendido:
// la pista en color-accent-medium con el borde y el círculo verdes. Toda la fila se puede tocar
// (zona táctil de sobra). Dos o más seguidos, separados por una línea: `primero` quita la de arriba.
// No es el Switch del sistema a propósito: el verde y las medidas son los del design system.
export default function Interruptor({ titulo, ayuda, activo, onCambiar, primero = false }) {
  const pos = useRef(new Animated.Value(activo ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(pos, { toValue: activo ? 1 : 0, duration: tokens.movimiento.rapido, easing: curvaEstandar(Easing), useNativeDriver: true }).start();
  }, [activo, pos]);

  return (
    <Pressable
      onPress={() => onCambiar(!activo)}
      accessibilityRole="switch"
      accessibilityState={{ checked: activo }}
      accessibilityLabel={titulo}
      accessibilityHint={ayuda}
      style={[estilos.fila, !primero && estilos.conLinea]}
    >
      <View style={estilos.texto}>
        <Text style={estilos.titulo}>{titulo}</Text>
        {ayuda ? <Text style={estilos.ayuda}>{ayuda}</Text> : null}
      </View>
      <View style={[estilos.pista, activo && estilos.pistaActiva]}>
        <Animated.View
          style={[estilos.circulo, activo && estilos.circuloActivo, { transform: [{ translateX: pos.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] }]}
        />
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  conLinea: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  texto: { flex: 1, gap: tokens.espacio.xs },
  titulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  pista: { width: 44, height: 26, marginTop: 2, padding: 3, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.borderStrong, backgroundColor: tokens.color.surface3 },
  pistaActiva: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentMedium },
  circulo: { width: 18, height: 18, borderRadius: tokens.radio.pill, backgroundColor: tokens.color.textMuted },
  circuloActivo: { backgroundColor: tokens.color.accent },
});
