import { StyleSheet, Text, View } from 'react-native';
import { tokens, fuenteMono } from '@/tema/index.js';

// Marca de récord personal (bloque 12c): la tarjeta MarcaPR del design system, como
// client/src/components/MarcaPR en la web. Píldora "PR" en Geist Mono, verde (color-accent) sobre
// color-accent-soft con borde color-accent-medium. Se lee como un dato, no es pulsable, y nunca se
// encoge: va después de nombres que sí se cortan.
// Tamaños: "sm" (11 px; listas, títulos y avisos) y "xs" (9 px; celdas del calendario).
// Para VoiceOver, "Récord personal": "PR" a secas se leería letra a letra.
export default function MarcaPR({ tamano = 'sm', etiqueta = 'Récord personal' }) {
  return (
    <View style={[estilos.marca, tamano === 'xs' ? estilos.xs : estilos.sm]} accessible accessibilityRole="image" accessibilityLabel={etiqueta}>
      <Text style={[estilos.texto, tamano === 'xs' ? estilos.textoXs : estilos.textoSm]}>PR</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  marca: {
    flexShrink: 0,
    alignSelf: 'center',
    backgroundColor: tokens.color.accentSoft,
    borderWidth: 1,
    borderColor: tokens.color.accentMedium,
    borderRadius: tokens.radio.pill,
  },
  sm: { paddingHorizontal: 6 },
  xs: { paddingHorizontal: 3 },
  // letter-spacing 0,04 em y alto de línea 1,4, como en la web.
  texto: { ...fuenteMono, color: tokens.color.accent },
  textoSm: { fontSize: 11, lineHeight: 15, letterSpacing: 0.44 },
  textoXs: { fontSize: 9, lineHeight: 13, letterSpacing: 0.36 },
});
