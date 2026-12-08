import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as TextoSvg } from 'react-native-svg';
import { textoFechaCorta } from '@compartido/fuerza.js';
import { areaLineal, escalarTiempo, indiceMasCercano, trazoLineal } from '@compartido/grafica.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Gráfica de series temporales de la sección Fuerza en la app (bloque 13e): la GraficaFuerza de la
// web (Recharts) dibujada con react-native-svg, como GraficaProgreso. Mismas props y mismo eje Y
// (compartido/grafica.js → escalarTiempo y dominioFuerza), así las dos se ven iguales.
//
// Props:
//   - series: [{ id, nombre, puntos, color, discontinua, conPuntos, area }]. La primera es la
//     principal: la que lleva el área y la que se marca al tocar.
//   - referencias: [{ valor, texto, posicion }] → líneas horizontales discontinuas (el récord, el
//     100). posicion 'insideTopLeft' pone el texto a la izquierda (el récord: la línea suele acabar
//     en él, a la derecha); por defecto, a la derecha.
//   - alto, dominio ([min, max] fijo) y formatoValor (valor → texto de la burbuja).
//
// Al tocar o arrastrar el dedo, como el tooltip de la web: una línea vertical en el punto más
// cercano de la principal y arriba su fecha y el valor de cada serie continua en el punto más
// cercano a esa x (las discontinuas, la tendencia, no se leen).
let contador = 0;

export default function GraficaFuerza({ series, referencias = [], alto = 120, dominio, formatoValor = (v) => String(v), etiqueta }) {
  const [ancho, setAncho] = useState(0);
  const [tocadoX, setTocadoX] = useState(null);
  const [id] = useState(() => `fuerza-${(contador += 1)}`);
  const escala = useMemo(() => (ancho > 0 ? escalarTiempo(series, ancho, alto, { referencias, dominio }) : null), [series, referencias, dominio, ancho, alto]);

  const principal = escala?.series[0];
  const iTocado = principal && tocadoX !== null && principal.xy.length ? indiceMasCercano(principal.xy, tocadoX) : null;
  const xTocado = iTocado !== null ? principal.xy[iTocado].x : null;
  const lecturas =
    xTocado === null
      ? []
      : escala.series
          .filter((s) => !s.discontinua && s.xy.length)
          .map((s) => {
            const i = indiceMasCercano(s.xy, xTocado);
            return { id: s.id, nombre: s.nombre, color: s.color, x: s.xy[i].x, y: s.xy[i].y, valor: s.puntos[i].valor };
          });

  const tocar = (x) => setTocadoX(x);
  const soltar = () => setTocadoX(null);

  return (
    <View>
      <View
        style={{ height: alto }}
        onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Si el gesto es un desplazamiento vertical, la lista lo pide y aquí se suelta.
        onResponderTerminationRequest={() => true}
        onResponderGrant={(e) => tocar(e.nativeEvent.locationX)}
        onResponderMove={(e) => tocar(e.nativeEvent.locationX)}
        onResponderRelease={soltar}
        onResponderTerminate={soltar}
        accessible
        accessibilityRole="image"
        accessibilityLabel={etiqueta}
      >
        {escala ? (
          <Svg width={ancho} height={alto}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={tokens.color.chartGain} stopOpacity={0.22} />
                <Stop offset="1" stopColor={tokens.color.chartGain} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {referencias.map((r) => {
              const y = escala.y(r.valor);
              const izquierda = r.posicion === 'insideTopLeft';
              return (
                <G key={r.texto}>
                  <Line x1={0} x2={ancho} y1={y} y2={y} stroke={tokens.color.borderStrong} strokeDasharray="4 4" strokeWidth={1} />
                  <TextoSvg
                    x={izquierda ? 6 : ancho - 6}
                    y={y - 4}
                    textAnchor={izquierda ? 'start' : 'end'}
                    fill={tokens.color.textMuted}
                    fontSize={10}
                    fontFamily={fuenteMono.fontFamily}
                  >
                    {r.texto}
                  </TextoSvg>
                </G>
              );
            })}
            {escala.series.map((s) => (
              <G key={s.id}>
                {s.area ? <Path d={areaLineal(s.xy, alto)} fill={`url(#${id})`} /> : null}
                <Path
                  d={trazoLineal(s.xy)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.discontinua ? 1 : 1.5}
                  strokeDasharray={s.discontinua ? '4 4' : undefined}
                  strokeLinejoin="round"
                />
                {s.conPuntos ? s.xy.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={2} fill={s.color} />) : null}
              </G>
            ))}
            {xTocado !== null ? (
              <>
                <Line x1={xTocado} x2={xTocado} y1={0} y2={alto} stroke={tokens.color.border} strokeWidth={1} />
                {lecturas.map((l) => (
                  <Circle key={l.id} cx={l.x} cy={l.y} r={4} fill={l.color} />
                ))}
              </>
            ) : null}
          </Svg>
        ) : null}
        {lecturas.length ? (
          <View style={[estilos.burbuja, xTocado > ancho / 2 ? { right: ancho - xTocado + 8 } : { left: xTocado + 8 }]} pointerEvents="none">
            <Text style={estilos.fecha}>{textoFechaCorta(principal.puntos[iTocado].fecha)}</Text>
            {lecturas.map((l) => (
              <Text key={l.id} style={estilos.valor} numberOfLines={1}>
                {lecturas.length > 1 ? `${l.nombre}: ` : ''}
                {formatoValor(l.valor)}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
      {escala ? (
        <View style={estilos.fechas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={estilos.textoFecha}>{textoFechaCorta(escala.t0)}</Text>
          <Text style={estilos.textoFecha}>{textoFechaCorta(escala.t1)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Como el tooltip de la web: surface-2, borde y radius-sm.
  burbuja: {
    position: 'absolute',
    top: 0,
    maxWidth: 200,
    paddingVertical: tokens.espacio.xs,
    paddingHorizontal: tokens.espacio.sm,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.sm,
  },
  fecha: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  valor: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  fechas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: tokens.espacio.xs },
  textoFecha: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
});
