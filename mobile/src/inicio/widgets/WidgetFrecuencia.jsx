import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { mediaPorSemana, mesesDeSemanas, semanasDeFrecuencia, textoSemana } from '@compartido/actividad.js';
import { formatDuracion } from '@compartido/formato.js';
import { mesesQueCaben } from '@compartido/pesoCorporal.js';
import MenuOpciones from '@/componentes/MenuOpciones.jsx';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { e } from '../estilos.js';
import { MEDIDAS } from '../medidas.js';

// Con más semanas que estas, solo lleva punto la elegida: 53 puntos en un M se pisan.
const MAX_PUNTOS = 26;
// Alto de la línea por tamaño, el de la web (lo que cabe en el contenido con los meses debajo,
// 4 + 12 px): M 68 y G 190. Con más, se salía por abajo del relleno.
const ALTO_LINEA = { M: 68, G: 190 };
const MARGEN = 5; // a los lados, para que el primer y el último punto no se corten
const ANCHO_RESUMEN_M = 132;

let contador = 0; // ids únicos del degradado: puede haber dos widgets de frecuencia

const textoSesiones = (n) => (n === 1 ? 'sesión' : 'sesiones');

// La línea de las semanas, como LineaSemanas en la web: un punto por semana en el verde de los
// datos, con un relleno suave, la rejilla en 0, 2 y 4 sesiones y los meses debajo. La elegida, con
// el punto relleno y una guía vertical. Se elige tocando o arrastrando el dedo (la semana más
// cercana); con VoiceOver, deslizando arriba y abajo (adjustable).
function LineaSemanas({ semanas, alto, elegida, onElegir }) {
  const [ancho, setAncho] = useState(0);
  const [id] = useState(() => `frecuencia-${(contador += 1)}`);
  const n = semanas.length;
  const actual = n - 1;
  // La escala llega al menos a 4 sesiones: con pocas, una semana de 1 no llega arriba del todo.
  const max = Math.max(4, ...semanas.map((s) => s.sesiones));
  const x = (i) => (n === 1 ? ancho / 2 : MARGEN + (i * (ancho - 2 * MARGEN)) / (n - 1));
  const y = (v) => alto - 5 - (v / max) * (alto - 14);
  const trazo = semanas.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s.sesiones).toFixed(1)}`).join(' ');
  // Se omite un mes si no cabe hasta el siguiente (en 1A, 12 meses en un M no caben todos).
  const meses = mesesQueCaben(mesesDeSemanas(semanas), x);
  const elegirEn = (px) => {
    if (!ancho || n < 2) return;
    const i = Math.round(((px - MARGEN) / (ancho - 2 * MARGEN)) * (n - 1));
    onElegir(Math.min(actual, Math.max(0, i)));
  };
  const s = semanas[elegida];

  return (
    <View
      style={estilos.linea}
      onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(ev) => elegirEn(ev.nativeEvent.locationX)}
      onResponderMove={(ev) => elegirEn(ev.nativeEvent.locationX)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Sesiones por semana"
      accessibilityValue={{ text: `${textoSemana(s, elegida === actual)}: ${s.sesiones} ${textoSesiones(s.sesiones)}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(ev) => onElegir(Math.min(actual, Math.max(0, elegida + (ev.nativeEvent.actionName === 'increment' ? 1 : -1))))}
    >
      {ancho > 0 ? (
        <>
          <Svg width={ancho} height={alto}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={tokens.color.chartGain} stopOpacity={0.18} />
                <Stop offset="1" stopColor={tokens.color.chartGain} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {[0, 2, 4].map((v) => <Line key={v} x1={0} x2={ancho} y1={y(v)} y2={y(v)} stroke={tokens.color.chartGrid} />)}
            <Line x1={x(elegida)} x2={x(elegida)} y1={0} y2={alto} stroke={tokens.color.borderStrong} strokeDasharray="2 3" />
            <Path d={`${trazo} L${x(actual)} ${alto} L${x(0)} ${alto} Z`} fill={`url(#${id})`} />
            <Path d={trazo} fill="none" stroke={tokens.color.chartGain} strokeWidth={1.5} strokeLinejoin="round" />
            {semanas.map((sem, i) => (n > MAX_PUNTOS && i !== elegida ? null : (
              <Circle
                key={sem.inicio}
                cx={x(i)}
                cy={y(sem.sesiones)}
                r={i === elegida ? 4.5 : 2.5}
                fill={i === elegida ? tokens.color.chartGain : tokens.color.surface1}
                stroke={tokens.color.chartGain}
                strokeWidth={1.5}
              />
            )))}
          </Svg>
          <View style={estilos.meses}>
            {meses.map((m) => (
              // El primero, desde su punto; el de la última semana, hasta su punto; el resto, centrado.
              <Text
                key={m.indice}
                style={[
                  estilos.mes,
                  m.indice === elegida && estilos.mesElegido,
                  m.indice === 0 ? { left: x(0) } : m.indice === actual ? { right: ancho - x(actual) } : { left: x(m.indice) - 20, width: 40, textAlign: 'center' },
                ]}
              >
                {m.mes}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

// Frecuencia semanal (M y G; revisión del 2026-12-07, "como la de Strava"), como en la web. Arriba,
// la semana elegida: sus sesiones en la cifra y, en el pie, cuál es y su tiempo. Por defecto, esta
// semana. Debajo, la línea de las semanas del rango. La media sigue en el dato de la cabecera y, tras
// ella, el menú del rango (bloque 20; antes, 12 semanas fijas): 3M, 6M o 1A, sin Personalizado.
//   - M: el resumen a la izquierda (132 px) y la línea a la derecha.
//   - G: el resumen arriba y la línea a todo el ancho.
// Props: tamano, actividad, error, atenuado, rango, rangos (los del catálogo para este widget) y
// onCambiarRango(valor).
export default function WidgetFrecuencia({ tamano, actividad, error, atenuado, rango, rangos = [], onCambiarRango }) {
  const semanas = (actividad?.semanas ?? []).slice(-semanasDeFrecuencia(rango));
  const actualRango = rangos.find((r) => r.valor === rango);
  const actual = semanas.length - 1;
  const [elegidaGuardada, setElegida] = useState(null);
  const elegida = elegidaGuardada ?? actual; // null: esta semana, aunque lleguen datos nuevos
  const medio = tamano !== 'G';
  const alto = ALTO_LINEA[medio ? 'M' : 'G'];

  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (!actividad) cuerpo = <Cargando que="la frecuencia" alto={alto} />;
  else if (semanas.length === 0) cuerpo = <Text style={e.mensaje}>Sin semanas todavía.</Text>;
  else {
    const s = semanas[elegida];
    const esActual = elegida === actual;
    const tiempo = s.segundos ? formatDuracion(s.segundos) : 'sin sesiones';
    const resumen = (
      <View style={medio ? estilos.resumenM : null} accessibilityLiveRegion="polite">
        <View style={e.cifra}>
          <Text style={e.textoCifra}>
            {s.sesiones}
            <Text style={e.unidad}> {textoSesiones(s.sesiones)}</Text>
          </Text>
        </View>
        {medio ? (
          <>
            <Text style={[e.pie, esActual && estilos.actual]} numberOfLines={1}>{textoSemana(s, esActual, true)}</Text>
            <Text style={[e.pie, estilos.pieSeguido]} numberOfLines={1}>{tiempo}</Text>
          </>
        ) : (
          <Text style={e.pie} numberOfLines={1}>
            <Text style={esActual ? estilos.actual : null}>{textoSemana(s, esActual)}</Text>
            {s.segundos ? ` · ${tiempo}` : ''}
          </Text>
        )}
      </View>
    );
    cuerpo = (
      <View style={medio ? estilos.medio : estilos.grande}>
        {resumen}
        <LineaSemanas semanas={semanas} alto={alto} elegida={elegida} onElegir={(i) => setElegida(i === actual ? null : i)} />
      </View>
    );
  }

  return (
    <MarcoWidget
      etiqueta="Frecuencia semanal"
      dato={actividad ? `${mediaPorSemana(semanas).toLocaleString('es-ES')} por semana ·` : null}
      menu={
        !atenuado && rangos.length > 0 ? (
          <MenuOpciones
            texto={actualRango?.etiqueta ?? rango}
            etiqueta={`Rango de la frecuencia semanal: ${actualRango?.titulo ?? rango}`}
            opciones={rangos.map((r) => ({ valor: r.valor, texto: r.titulo }))}
            valor={rango}
            onElegir={(valor) => onCambiarRango?.(valor)}
            alinear="fin"
          />
        ) : null
      }
      atenuado={atenuado}
    >
      {cuerpo}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  medio: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.md },
  grande: { gap: MEDIDAS.separacion },
  resumenM: { width: ANCHO_RESUMEN_M },
  // "Esta semana", en el verde de los datos.
  actual: { color: tokens.color.accent },
  pieSeguido: { marginTop: 0 },
  linea: { flex: 1, minWidth: 0 },
  // Los meses, bajo la semana en que empiezan: 4 px por debajo, 11 px.
  meses: { height: 12, marginTop: tokens.espacio.xs },
  mes: { ...fuente(), position: 'absolute', fontSize: 11, lineHeight: 12, color: tokens.color.textMuted },
  mesElegido: { color: tokens.color.text },
});
