import { StyleSheet } from 'react-native';
import { estiloCristal } from '@/componentes/Cristal.jsx';
import { MEDIDAS } from '@/inicio/medidas.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Lo común de las tarjetas del ejercicio (bloque 13b; design system, tarjeta Ejercicio, v3.1), como
// ExerciseForm.module.css en la web: tarjeta de cristal con el relleno de los widgets (20 en el
// móvil) y 16 dentro; título de tarjeta (lg 500) en una fila de 36 con su acción; metric-label en
// mayúsculas; ayuda en gris; nota sobre surface-2.
export const e = StyleSheet.create({
  seccion: { gap: tokens.espacio.md, padding: MEDIDAS.relleno, borderRadius: tokens.radio.lg, ...estiloCristal() },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, minHeight: 36, marginBottom: -tokens.espacio.xs },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.lg, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 21, color: tokens.color.textMuted },
  metrica: { ...fuente(tokens.peso.medium), marginBottom: tokens.espacio.sm, fontSize: tokens.letra.xs, letterSpacing: 0.7, textTransform: 'uppercase', color: tokens.color.textMuted },
  nota: { ...fuente(), paddingVertical: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.surface2, fontSize: tokens.letra.sm, lineHeight: 21, color: tokens.color.textMuted },
  contador: { ...fuenteMono, fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  // Texto a la izquierda y botón a la derecha ("Cambiados respecto al preset", "Eliminar").
  filaEntre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.md },
  enlace: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
});
