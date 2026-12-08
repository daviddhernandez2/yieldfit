import { Pressable, StyleSheet, View } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { CristalNavegacion } from '@/componentes/Cristal.jsx';
import { tokens } from '@/tema/index.js';

// Botón de solo icono (bloque 12): la tarjeta BotonIcono del design system, como en la web.
//   - circulo (por defecto): para navegar (volver, cuenta, cerrar una hoja). Círculo de 44 con el
//     cristal de la navegación (tarjeta Cristal, "sobre negro", 2026-12-08) e icono color-text;
//     pulsado, un velo color-hover encima.
//   - sinFondo: dentro de una tarjeta (quitar una serie, cerrar un aviso). Solo el icono, de 32, en
//     color-text-muted; pulsado, un círculo color-hover y el icono en color-text.
// En los dos, la zona táctil mide 48 aunque se vea más pequeño. Icono de trazo 1,5 a 20.
// `etiqueta` es obligatoria: no hay texto visible.
export default function BotonIcono({ icono, etiqueta, onPress, variante = 'circulo', desactivado = false }) {
  const circulo = variante === 'circulo';
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: desactivado }}
      style={[estilos.zona, desactivado && estilos.desactivado]}
    >
      {({ pressed }) => (
        <View style={[circulo ? estilos.circulo : estilos.sinFondo, pressed && !circulo && estilos.sinFondoPulsado]}>
          {circulo ? <CristalNavegacion radio={tokens.radio.pill} /> : null}
          {circulo && pressed ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, estilos.velo]} /> : null}
          <Icono nombre={icono} tam={20} color={circulo || pressed ? tokens.color.text : tokens.color.textMuted} />
        </View>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  zona: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circulo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  // El relleno lo pinta el SVG del cristal: el pulsado va en un velo encima, no en el fondo.
  velo: { borderRadius: tokens.radio.pill, backgroundColor: tokens.color.hover },
  sinFondo: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  sinFondoPulsado: { backgroundColor: tokens.color.hover },
  desactivado: { opacity: 0.4 },
});
