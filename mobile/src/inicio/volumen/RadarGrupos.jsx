import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { BANDA_VOLUMEN, estadoVolumen, formatSeries, geometriaRadar, textoAccesibleGrupo, textoEstadoVolumen } from '@compartido/volumen.js';
import Esqueleto from '@/componentes/Esqueleto.jsx';
import { MEDIDAS } from '@/inicio/medidas.js';
import Tarjeta from '@/inicio/TarjetaSeccion.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// El radar por grupo muscular en la app (bloque 13g), como RadarGrupos.jsx de la web: un eje por
// grupo grande con la MEDIA por músculo y la franja 10–20 como anillo. La geometría es la de
// compartido/volumen.js (geometriaRadar), así que las dos se ven igual.
// El dibujo va en SVG; los nombres de los ejes, en Pressable encima (posición absoluta, escalada al
// ancho medido): así tienen VoiceOver, una zona táctil de 48 px y la fuente Geist, que dentro del SVG
// no se alinea igual. Tocar un grupo da su total debajo.
// Props: zonas (musculosPorZona) o null mientras carga, y semanas (las del periodo).

// El lado del dibujo (viewBox) y el margen para los nombres, los de la web. Se pinta al ancho de la
// tarjeta, como mucho 340.
const TAM = 300;
const MARGEN = 50;
const ANCHO_MAX = 340;
// La caja de cada nombre: ancho de sobra para "Hombros" y alto táctil de 48.
const CAJA = { ancho: 72, alto: 48 };

const COLOR_PUNTO = { sin: tokens.color.borderStrong, bajo: tokens.color.green700, en: tokens.color.chartGain, sobre: tokens.color.chartGain };

export default function RadarGrupos({ zonas, semanas }) {
  const [ancho, setAncho] = useState(0);
  const [elegida, setElegida] = useState(null); // el nombre de la zona tocada
  const zona = zonas?.find((z) => z.zona === elegida);
  const geo = zonas && geometriaRadar(zonas, TAM, MARGEN);
  const lado = Math.min(ancho, ANCHO_MAX);
  const escala = lado / TAM;

  return (
    <Tarjeta etiqueta="Por grupo muscular" dato="Media por músculo">
      <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {!geo ? (
          <Esqueleto alto={260} />
        ) : lado > 0 ? (
          <View style={[estilos.lienzo, { width: lado, height: lado }]}>
            <Svg width={lado} height={lado} viewBox={`0 0 ${TAM} ${TAM}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Path d={geo.banda} fill={tokens.color.accentSoft} fillRule="evenodd" />
              {geo.anillos.map((a) => (
                <Polygon
                  key={a.valor}
                  points={a.puntos}
                  fill="none"
                  stroke={a.guia ? tokens.color.borderStrong : tokens.color.border}
                  strokeDasharray={a.guia ? '3 3' : undefined}
                />
              ))}
              {geo.ejes.map((e) => (
                <Line key={e.zona} x1={geo.centro} y1={geo.centro} x2={e.fin[0]} y2={e.fin[1]} stroke={tokens.color.border} />
              ))}
              <Polygon points={geo.poligono} fill={tokens.color.accentSoft} stroke={tokens.color.chartGain} strokeWidth={1.5} strokeLinejoin="round" />
              {geo.ejes.map((e) => (
                <Circle
                  key={e.zona}
                  cx={e.punto[0]}
                  cy={e.punto[1]}
                  r={e.zona === elegida ? 5 : 3.5}
                  fill={COLOR_PUNTO[e.estado]}
                  stroke={tokens.color.surface1}
                  strokeWidth={1.5}
                />
              ))}
            </Svg>
            {geo.ejes.map((e, i) => {
              // En el eje de arriba, la cifra iría hacia el centro y pisaría un punto alto: la caja
              // sube para que los dos queden por encima del borde (como en la web).
              const arriba = e.etiqueta.ancla === 'middle' && e.etiqueta.y < geo.centro;
              const x = e.etiqueta.x * escala;
              const izquierda = e.etiqueta.ancla === 'middle' ? x - CAJA.ancho / 2 : e.etiqueta.ancla === 'start' ? x : x - CAJA.ancho;
              const alinear = e.etiqueta.ancla === 'middle' ? 'center' : e.etiqueta.ancla === 'start' ? 'flex-start' : 'flex-end';
              const elegido = e.zona === elegida;
              return (
                <Pressable
                  key={e.zona}
                  onPress={() => setElegida(elegido ? null : e.zona)}
                  accessibilityRole="button"
                  accessibilityLabel={textoAccesibleGrupo(zonas[i], semanas)}
                  accessibilityState={{ selected: elegido }}
                  style={[estilos.eje, { left: izquierda, top: e.etiqueta.y * escala - (arriba ? 35 : 24), alignItems: alinear }]}
                >
                  <Text style={[estilos.nombreEje, elegido && estilos.nombreElegido]}>{e.zona}</Text>
                  <Text style={estilos.cifraEje}>{formatSeries(e.media)}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {geo ? (
        <>
          <View style={estilos.leyenda} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={estilos.elemento}>
              <View style={estilos.muestraBanda} />
              <Text style={estilos.textoLeyenda}>
                Referencia {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max}
              </Text>
            </View>
            <View style={estilos.elemento}>
              <View style={estilos.muestraLinea} />
              <Text style={estilos.textoLeyenda}>{semanas > 1 ? 'Media semanal' : 'La semana'}</Text>
            </View>
          </View>
          <View style={estilos.elegido} accessibilityLiveRegion="polite">
            <Text style={estilos.textoElegido}>{zona ? <TextoGrupo zona={zona} semanas={semanas} /> : 'Toca un grupo para ver su total.'}</Text>
          </View>
        </>
      ) : null}
    </Tarjeta>
  );
}

// "Piernas: 45 series en 5 músculos · 9 de media. Por debajo de la referencia."
function TextoGrupo({ zona, semanas }) {
  const varios = zona.filas.length > 1;
  return (
    <>
      <Text style={estilos.fuerte}>{zona.zona}</Text>: <Text style={estilos.cifra}>{formatSeries(zona.total)}</Text> {semanas > 1 ? 'series/sem' : 'series'} en{' '}
      {zona.filas.length} {varios ? 'músculos' : 'músculo'}
      {varios ? (
        <>
          {' · '}
          <Text style={estilos.cifra}>{formatSeries(zona.media)}</Text> de media
        </>
      ) : null}
      . {estadoVolumen(zona.media) === 'sin' ? 'Sin series.' : `${textoEstadoVolumen(zona.media)}.`}
    </>
  );
}

const estilos = StyleSheet.create({
  lienzo: { alignSelf: 'center', marginTop: tokens.espacio.sm },
  eje: { position: 'absolute', width: CAJA.ancho, height: CAJA.alto, justifyContent: 'center' },
  nombreEje: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  nombreElegido: { color: tokens.color.text },
  cifraEje: { ...fuenteMono, fontSize: 11, color: tokens.color.textMuted },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 6, marginTop: tokens.espacio.xs },
  elemento: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muestraBanda: { width: 14, height: 8, backgroundColor: tokens.color.accentSoft, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, borderRadius: 2 },
  muestraLinea: { width: 14, height: 2, backgroundColor: tokens.color.chartGain, borderRadius: tokens.radio.pill },
  textoLeyenda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  elegido: { marginTop: MEDIDAS.separacion, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: tokens.color.surface2, borderRadius: tokens.radio.sm },
  textoElegido: { ...fuente(), fontSize: 13, lineHeight: 19, color: tokens.color.textMuted },
  fuerte: { ...fuente(tokens.peso.medium), color: tokens.color.text },
  cifra: { ...fuenteMono, color: tokens.color.text },
});
