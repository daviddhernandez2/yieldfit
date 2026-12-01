import { StyleSheet, Text, View } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Cabecera de una pestaña (bloque 12c): el título de la página como el h1 de la web (2xl, negrita) y,
// a la derecha, una acción opcional (p. ej. un BotonIcono). La usan todas las pestañas para que el
// título esté siempre en el mismo sitio.
export default function Cabecera({ titulo, children }) {
  return (
    <View style={estilos.cabecera}>
      <Text style={estilos.titulo} accessibilityRole="header" numberOfLines={1}>{titulo}</Text>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text, flexShrink: 1 },
});
