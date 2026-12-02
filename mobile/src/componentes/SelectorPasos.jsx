import { Pressable, StyleSheet, Text, View } from 'react-native';
import { siguientePaso } from '@compartido/pasos.js';
import { tokens, fuente } from '@/tema/index.js';

// Selector por pasos "− 1:30 +" (bloque 12c): la tarjeta SelectorPasos del design system, como en la
// web. Para valores que se ajustan de poco en poco (series, descanso): con el dedo es más cómodo que
// escribir y no deja salirse de los límites. La cuenta, en compartido/pasos.js.
// Props: etiqueta, valor, onCambiar, paso, min, max, formato(valor) (cómo se ve), textoAccesible(valor)
// (cómo se lee), textoMenos, textoMas.
export default function SelectorPasos({ etiqueta, valor, onCambiar, paso = 1, min = 0, max = Infinity, formato = String, textoAccesible = String, textoMenos = 'Menos', textoMas = 'Más' }) {
  const cambiar = (direccion) => onCambiar(siguientePaso(valor, direccion, { paso, min, max }));
  const boton = (direccion, texto, desactivado) => (
    <Pressable onPress={() => cambiar(direccion)} disabled={desactivado} accessibilityRole="button" accessibilityLabel={texto} accessibilityState={{ disabled: desactivado }} style={estilos.boton}>
      {({ pressed }) => <Text style={[estilos.signo, pressed && estilos.signoPulsado, desactivado && estilos.desactivado]}>{direccion > 0 ? '+' : '−'}</Text>}
    </Pressable>
  );
  return (
    <View style={estilos.selector}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.control}>
        {boton(-1, textoMenos, valor <= min)}
        <Text style={estilos.valor} accessibilityLiveRegion="polite" accessibilityLabel={textoAccesible(valor)}>{formato(valor)}</Text>
        {boton(1, textoMas, valor >= max)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  selector: { flex: 1, minWidth: 0, gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  // Como en la web: 48 de alto, borde, radius-md y el fondo hundido (negro al 30 %, el de los campos).
  control: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.md, backgroundColor: tokens.color.surface1 },
  boton: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  signo: { ...fuente(), fontSize: tokens.letra.lg, color: tokens.color.text },
  signoPulsado: { color: tokens.color.accent },
  desactivado: { color: tokens.color.textMuted, opacity: 0.4 },
  valor: { ...fuente(tokens.peso.medium), flex: 1, textAlign: 'center', fontSize: tokens.letra.base, fontVariant: ['tabular-nums'], color: tokens.color.text },
});
