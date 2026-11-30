import { Pressable, StyleSheet } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { tokens } from '@/tema/index.js';

// Botón de solo icono (bloque 12), como BotonIcono en la web: un círculo con borde para navegar
// (volver, cuenta, cerrar) y, con `sinFondo`, solo el icono dentro de una tarjeta (quitar una
// serie). Siempre con 48 × 48 de zona táctil y un texto para el lector de pantalla.
export default function BotonIcono({ icono, etiqueta, onPress, sinFondo = false, color = tokens.color.text, tam = 22 }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [estilos.zona, !sinFondo && estilos.circulo, pressed && estilos.pulsado]}
    >
      <Icono nombre={icono} tam={tam} color={color} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  zona: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  circulo: { borderWidth: 1, borderColor: tokens.color.border },
  pulsado: { backgroundColor: tokens.color.surface2 },
});
