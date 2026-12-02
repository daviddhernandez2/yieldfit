import { StyleSheet } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';
import { MEDIDAS } from './medidas.js';

// Estilos comunes del contenido de los widgets (bloque 12c): los de Widget.module.css en la web, con
// la escala de texto de la tarjeta Widget. Cifras en Geist con tabular-nums (no Geist Mono).
export const e = StyleSheet.create({
  cifra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    height: MEDIDAS.cifra,
  },
  textoCifra: { ...fuente(tokens.peso.medium), fontSize: MEDIDAS.cifra, lineHeight: MEDIDAS.cifra + 4, letterSpacing: -0.64, fontVariant: ['tabular-nums'], color: tokens.color.text },
  unidad: { ...fuente(), fontSize: tokens.letra.sm, letterSpacing: 0, color: tokens.color.textMuted },
  pie: { ...fuente(), marginTop: tokens.espacio.sm, fontSize: 13, lineHeight: 18, color: tokens.color.textMuted },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.espacio.sm,
    height: 32,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border,
  },
  primeraFila: { borderTopWidth: 0 },
  nombre: { ...fuente(), flexShrink: 1, minWidth: 0, fontSize: tokens.letra.sm, color: tokens.color.text },
  secundario: { ...fuente(), flexShrink: 0, fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  fuerte: { ...fuente(tokens.peso.medium), color: tokens.color.accent },
  mensaje: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  enlace: { color: tokens.color.accent, textDecorationLine: 'underline' },
  zonaGrafica: { height: 96, marginTop: MEDIDAS.separacion },
  separado: { marginTop: MEDIDAS.separacion },
});
