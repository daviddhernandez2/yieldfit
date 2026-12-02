import { Pressable, StyleSheet, Text } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Entrada a un borrado (bloque 12): la tarjeta DeleteButton del design system, como en la web.
// Discreto: texto rojo (color-error) con el círculo y el signo menos de la web (icono "eliminar"),
// sin fondo; al pulsar, rojo tonal. La confirmación va después en un ConfirmDialog con el botón
// danger. Zona táctil de 48.
export default function BotonEliminar({ texto = 'Eliminar', onPress, desactivado = false }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado }}
      style={({ pressed }) => [estilos.boton, pressed && estilos.pulsado, desactivado && estilos.desactivado]}
    >
      <Icono nombre="eliminar" tam={16} color={tokens.color.error} />
      <Text style={estilos.texto}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs, minHeight: 48, paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm },
  pulsado: { backgroundColor: tokens.color.dangerFill },
  desactivado: { opacity: 0.5 },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.error },
});
