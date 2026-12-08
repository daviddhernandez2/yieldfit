import { StyleSheet } from 'react-native';
import { estiloCristal } from '@/componentes/Cristal.jsx';
import { tokens, fuente } from '@/tema/index.js';
import { MEDIDAS } from '@/inicio/medidas.js';

// Lo común de las secciones de Perfil (bloque 12c; Perfil v3 del 13b), como .detailsSection en la
// web: tarjeta de cristal con el relleno de los widgets (20 en el móvil), el título de 18 en una
// fila de 36 con su acción y el texto de ayuda en gris.
export const p = StyleSheet.create({
  seccion: { gap: tokens.espacio.md, padding: MEDIDAS.relleno, borderRadius: tokens.radio.lg, ...estiloCristal() },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, minHeight: 36 },
  titulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  enlace: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  // GrupoBotones: se apilan si no caben, con la acción principal arriba.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm },
  crece: { flexGrow: 1 },
});
