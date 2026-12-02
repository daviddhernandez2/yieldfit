import { Pressable, StyleSheet, View } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import { tokens } from '@/tema/index.js';

// Botón de solo icono (bloque 12): la tarjeta BotonIcono del design system, como en la web.
//   - circulo (por defecto): para navegar (volver, cuenta, cerrar una hoja). Círculo de 40 de
//     cristal (color-glass) con su contorno de luz (paso 10, tarjeta Cristal) e icono color-text;
//     pulsado, surface-3.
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
        <View style={[circulo ? estilos.circulo : estilos.sinFondo, pressed && (circulo ? estilos.circuloPulsado : estilos.sinFondoPulsado)]}>
          {circulo ? <ContornoCristal radio={tokens.radio.pill} /> : null}
          <Icono nombre={icono} tam={20} color={circulo || pressed ? tokens.color.text : tokens.color.textMuted} />
        </View>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  zona: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circulo: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.pill,
    ...estiloCristal(),
  },
  circuloPulsado: { backgroundColor: tokens.color.surface3 },
  sinFondo: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  sinFondoPulsado: { backgroundColor: tokens.color.hover },
  desactivado: { opacity: 0.4 },
});
