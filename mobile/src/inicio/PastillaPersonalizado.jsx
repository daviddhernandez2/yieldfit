import { Pressable, StyleSheet } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { tokens } from '@/tema/index.js';

// La última pastilla del periodo en Fuerza y Volumen (bloque 20, tarjeta Intervalos), como en la web:
// Personalizado, solo con el icono del calendario (con el texto no cabe en una línea a 375 px).
// VoiceOver dice "Personalizado". Tocarla abre la hoja de fechas; queda elegida al aplicar. Recibe
// los estilos de las pastillas de su sección (rango y rangoElegido) para ser igual que las otras.
export default function PastillaPersonalizado({ elegida, onTocar, estiloRango, estiloElegido, estiloPulsado }) {
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="radio"
      accessibilityLabel="Personalizado"
      accessibilityState={{ selected: elegida }}
      hitSlop={8}
      style={({ pressed }) => [estiloRango, estilos.icono, elegida && estiloElegido, pressed && estiloPulsado]}
    >
      <Icono nombre="calendario" tam={14} color={elegida ? tokens.color.accent : tokens.color.textMuted} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  icono: { width: 36, paddingHorizontal: 0, alignItems: 'center' },
});
