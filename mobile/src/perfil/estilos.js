import { StyleSheet } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Lo común de las secciones de Perfil (bloque 12c), como .detailsSection en la web: tarjeta
// surface-1 con relleno de 16, el título de 18 y el texto de ayuda en gris.
export const p = StyleSheet.create({
  seccion: { gap: tokens.espacio.md, padding: tokens.espacio.md, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  enlace: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  // GrupoBotones: se apilan si no caben, con la acción principal arriba.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm },
  crece: { flexGrow: 1 },
});
