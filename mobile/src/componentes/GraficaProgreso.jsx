import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { FECHA_COMPLETA, escalarSerie, indiceMasCercano, trazoArea, trazoMonotono } from '@compartido/grafica.js';
import { formatPorcentaje } from '@compartido/formato.js';
import { tokens, fuente } from '@/tema/index.js';

// Gráfica del progreso de un grupo (bloque 12c): la GraficaProgreso de la web (Recharts) dibujada con
// react-native-svg (decisión de David). Un área con la curva suave de la web, la línea de 1,5 px en
// chart-gain y debajo un degradado del 22 % al 0 %; ocupa todo el alto de su caja (96 px en un G).
// Las cuentas (escala, curva, punto más cercano) están en compartido/grafica.js, con pruebas.
//
// Como el tooltip de la web: al tocarla o arrastrar el dedo, el punto más cercano se marca y arriba
// sale su fecha y el progreso hasta ese día. Al soltar, desaparece.
// Props: serie [{ fecha, indice }] (GET /api/progress).
let contador = 0;

export default function GraficaProgreso({ serie }) {
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  const [tocado, setTocado] = useState(null);
  const [id] = useState(() => `degradado-${(contador += 1)}`);
  const puntos = useMemo(() => escalarSerie(serie, medida.ancho, medida.alto), [serie, medida]);

  const tocar = (x) => setTocado(indiceMasCercano(puntos, x));
  const punto = tocado !== null ? puntos[tocado] : null;
  const dato = tocado !== null ? serie[tocado] : null;

  return (
    <View
      style={estilos.caja}
      onLayout={(e) => setMedida({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => tocar(e.nativeEvent.locationX)}
      onResponderMove={(e) => tocar(e.nativeEvent.locationX)}
      onResponderRelease={() => setTocado(null)}
      onResponderTerminate={() => setTocado(null)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Gráfica del progreso: de ${formatPorcentaje(0)} a ${formatPorcentaje((serie.at(-1)?.indice ?? 100) - 100)}`}
    >
      {medida.ancho > 0 && puntos.length > 0 ? (
        <Svg width={medida.ancho} height={medida.alto}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={tokens.color.chartGain} stopOpacity={0.22} />
              <Stop offset="1" stopColor={tokens.color.chartGain} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={trazoArea(puntos, medida.alto)} fill={`url(#${id})`} />
          <Path d={trazoMonotono(puntos)} fill="none" stroke={tokens.color.chartGain} strokeWidth={1.5} />
          {punto ? (
            <>
              <Line x1={punto.x} y1={0} x2={punto.x} y2={medida.alto} stroke={tokens.color.border} strokeWidth={1} />
              <Circle cx={punto.x} cy={punto.y} r={4} fill={tokens.color.chartGain} />
            </>
          ) : null}
        </Svg>
      ) : null}
      {dato ? (
        <View style={[estilos.burbuja, punto.x > medida.ancho / 2 ? { right: medida.ancho - punto.x + 8 } : { left: punto.x + 8 }]} pointerEvents="none">
          <Text style={estilos.fecha}>{new Date(dato.fecha).toLocaleDateString('es-ES', FECHA_COMPLETA)}</Text>
          <Text style={estilos.valor}>Progreso: {formatPorcentaje(dato.indice - 100)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1 },
  // Como el tooltip de la web: surface-2, borde y radius-sm.
  burbuja: {
    position: 'absolute',
    top: 0,
    paddingVertical: tokens.espacio.xs,
    paddingHorizontal: tokens.espacio.sm,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.sm,
  },
  fecha: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  valor: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
});
