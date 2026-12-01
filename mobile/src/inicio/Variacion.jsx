import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { formatConSigno } from '@compartido/formato.js';
import { tokens, fuente } from '@/tema/index.js';
import { MEDIDAS } from './medidas.js';

// Un % con flecha y signo, como en bolsa (design system: ↗ sube, ↘ baja; nunca solo el color). Como
// Variacion en la web. tamano: "grande" (la cifra de un widget: el % como unidad pequeña y, desde
// ±10 %, sin decimales, para que quepa en un P) o "normal" (en una línea de texto).
export default function Variacion({ valor, tamano = 'normal' }) {
  const grande = tamano === 'grande';
  const color = valor > 0 ? tokens.color.chartGain : valor < 0 ? tokens.color.chartLoss : tokens.color.textMuted;
  const numero = formatConSigno(grande && Math.abs(valor) >= 10 ? Math.round(valor) : valor);
  const lado = grande ? MEDIDAS.cifra * 0.7 : tokens.letra.sm * 0.8;
  return (
    <View style={estilos.fila} accessible accessibilityLabel={`${valor > 0 ? 'sube' : valor < 0 ? 'baja' : 'igual'} ${numero} por ciento`}>
      {valor !== 0 ? (
        <Svg width={lado} height={lado} viewBox="0 0 12 12">
          <Path d={valor > 0 ? 'M3 9 9 3M4.5 3H9v4.5' : 'M3 3l6 6M9 4.5V9H4.5'} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
      <Text style={[grande ? estilos.grande : estilos.normal, { color }]}>
        {numero}
        {grande ? <Text style={estilos.unidad}>{'\u2009%'}</Text> : '\u00a0%'}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  normal: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'] },
  grande: { ...fuente(tokens.peso.medium), fontSize: MEDIDAS.cifra, lineHeight: MEDIDAS.cifra + 4, letterSpacing: -0.64, fontVariant: ['tabular-nums'] },
  unidad: { ...fuente(), fontSize: tokens.letra.sm, letterSpacing: 0 },
});
