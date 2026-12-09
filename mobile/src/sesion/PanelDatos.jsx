import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { formatKg } from '@compartido/formato.js';
import { sentidoCambio, textoCambio } from '@compartido/fuerza.js';
import { textoAccesiblePanel, textoPesoPanel, textoResumenPanel } from '@compartido/panelDatos.js';
import { ESCALA_VOLUMEN, BANDA_VOLUMEN, formatSeries } from '@compartido/volumen.js';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Panel de datos de un ejercicio en la sesión en curso (13f, tarjeta PanelDatos), como
// client/src/pages/ActiveSession/PanelDatos.jsx en la web. Todo lo calcula compartido/panelDatos.js
// (panelDeEjercicio); aquí solo se pinta. Plegado, una línea con el récord y el peso que lo bate;
// abierto, las baldosas en dos columnas (en Lite, solo Récord y Para batirlo).
// Props: panel, lite, abierto, onAlternar, etiquetaMusculo(valor) → nombre.

// La línea de la tendencia, sin ejes: solo la forma (la escala la da el %). El viewBox se estira al
// ancho de la baldosa; el trazo no (vectorEffect), para que no engorde.
const ANCHO_CHISPA = 140;
const ALTO_CHISPA = 28;
function Chispa({ puntos }) {
  const valores = puntos.map((p) => p.valor);
  const min = Math.min(...valores);
  const rango = Math.max(...valores) - min || 1;
  const xy = valores.map((v, i) => [(i * ANCHO_CHISPA) / (valores.length - 1), ALTO_CHISPA - 3 - ((v - min) / rango) * (ALTO_CHISPA - 6)]);
  return (
    <Svg width="100%" height={ALTO_CHISPA} viewBox={`0 0 ${ANCHO_CHISPA} ${ALTO_CHISPA}`} preserveAspectRatio="none" style={estilos.chispa}>
      <Path
        d={`M${xy.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`}
        fill="none"
        stroke={tokens.color.accent}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </Svg>
  );
}

// La barra de la tarjeta Volumen: lo de antes de hoy, lo de hoy en verde claro y la banda 10–20.
const pct = (n) => `${(Math.min(Math.max(n, 0), ESCALA_VOLUMEN) / ESCALA_VOLUMEN) * 100}%`;
function Barra({ previas, hoy }) {
  return (
    <View style={estilos.barra}>
      <View style={[estilos.tramo, estilos.banda, { left: pct(BANDA_VOLUMEN.min), width: pct(BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) }]} />
      <View style={[estilos.tramo, estilos.lleno, { left: 0, width: pct(previas) }]} />
      <View style={[estilos.tramo, estilos.hoy, { left: pct(previas), width: pct(hoy) }]} />
    </View>
  );
}

// Una baldosa: rótulo, valor (con su unidad en pequeño) y pie. Se lee como una frase (`frase`).
function Dato({ clave, valor, unidad, pie, frase, batido, colorValor, children }) {
  return (
    <View style={[estilos.dato, batido && estilos.batido]} accessible accessibilityLabel={frase}>
      <Text style={[estilos.clave, batido && estilos.verde]} numberOfLines={1}>{clave}</Text>
      {valor !== undefined ? (
        <Text style={[estilos.valor, batido && estilos.verde, colorValor && { color: colorValor }]} numberOfLines={1}>
          {valor}
          {unidad ? <Text style={[estilos.unidad, batido && estilos.verde]}> {unidad}</Text> : null}
        </Text>
      ) : null}
      {children}
      {pie ? <Text style={estilos.pie}>{pie}</Text> : null}
    </View>
  );
}

const SIN = '—';

export default function PanelDatos({ panel, lite, abierto, onAlternar, etiquetaMusculo }) {
  const { record, reps, mejorHoy, paraBatir, recordHoy, tendencia, volumen, sumaPesoCorporal } = panel;
  const sentido = tendencia ? sentidoCambio(tendencia.porcentaje) : 'igual';

  const baldosas = [];
  baldosas.push(
    record === null ? (
      <Dato key="record" clave="Récord · 1RM" valor={SIN} pie="Hoy marcas la referencia" frase="Récord: todavía no hay. Hoy marcas la referencia." />
    ) : (
      <Dato
        key="record"
        clave="Récord · 1RM"
        valor={formatKg(record)}
        unidad="kg"
        pie={mejorHoy !== null && reps ? `Mejor a ${reps}: ${formatKg(mejorHoy)} × ${reps}` : null}
        frase={`Récord: 1RM de ${formatKg(record)} kilos.${mejorHoy !== null && reps ? ` Mejor a ${reps} repeticiones: ${formatKg(mejorHoy)} kilos.` : ''}`}
      />
    )
  );
  baldosas.push(
    recordHoy ? (
      <Dato
        key="batir"
        batido
        clave="Récord hoy"
        valor={formatKg(recordHoy.unaRM)}
        unidad="kg"
        pie={`${textoPesoPanel(recordHoy.peso, sumaPesoCorporal)} × ${recordHoy.reps} · se confirma al guardar`}
        frase={`Récord hoy: 1RM de ${formatKg(recordHoy.unaRM)} kilos, con ${textoPesoPanel(recordHoy.peso, sumaPesoCorporal)} a ${recordHoy.reps} repeticiones. Se confirma al guardar.`}
      />
    ) : paraBatir ? (
      <Dato
        key="batir"
        clave="Para batirlo"
        valor={textoPesoPanel(paraBatir.peso, sumaPesoCorporal)}
        unidad={`× ${reps}`}
        pie={`1RM ${formatKg(paraBatir.unaRM)} kg`}
        frase={`Para batir el récord: ${textoPesoPanel(paraBatir.peso, sumaPesoCorporal)} a ${reps} repeticiones.`}
      />
    ) : (
      <Dato
        key="batir"
        clave="Para batirlo"
        valor={SIN}
        pie={record === null ? 'Desde la próxima vez' : 'Apunta una serie'}
        frase={`Para batir el récord: ${record === null ? 'desde la próxima vez' : 'apunta una serie'}.`}
      />
    )
  );
  if (!lite) {
    baldosas.push(
      tendencia ? (
        <Dato
          key="tendencia"
          clave="Tendencia"
          valor={textoCambio(tendencia.porcentaje)}
          colorValor={sentido === 'sube' ? tokens.color.chartGain : sentido === 'baja' ? tokens.color.chartLoss : null}
          frase={`Tendencia de las últimas sesiones: ${textoCambio(tendencia.porcentaje)}.`}
        >
          <Chispa puntos={tendencia.puntos} />
        </Dato>
      ) : (
        <Dato key="tendencia" clave="Tendencia" valor={SIN} pie="Hace falta otra sesión" frase="Tendencia: hace falta otra sesión." />
      )
    );
    if (volumen.length > 0) {
      baldosas.push(
        <Dato
          key="volumen"
          clave="Volumen semanal"
          pie={`Series esta semana · ${BANDA_VOLUMEN.min}–${BANDA_VOLUMEN.max}`}
          frase={`Volumen semanal: ${volumen.map(({ musculo, previas, hoy }) => `${etiquetaMusculo(musculo)}, ${formatSeries(previas + hoy)} series`).join('; ')}. Referencia, de ${BANDA_VOLUMEN.min} a ${BANDA_VOLUMEN.max}.`}
        >
          {volumen.map(({ musculo, previas, hoy }) => (
            <View key={musculo} style={estilos.musculo}>
              <View style={estilos.filaMusculo}>
                <Text style={estilos.nombreMusculo} numberOfLines={1}>{etiquetaMusculo(musculo)}</Text>
                <Text style={estilos.series}>{formatSeries(previas + hoy)}</Text>
              </View>
              <Barra previas={previas} hoy={hoy} />
            </View>
          ))}
        </Dato>
      );
    }
  }

  // De dos en dos: si queda una sola en la última fila, ocupa media fila (como la rejilla de la web).
  const filas = [];
  for (let i = 0; i < baldosas.length; i += 2) filas.push(baldosas.slice(i, i + 2));

  return (
    <View>
      <Pressable
        onPress={onAlternar}
        accessibilityRole="button"
        accessibilityLabel={textoAccesiblePanel(panel)}
        accessibilityState={{ expanded: abierto }}
        style={({ pressed }) => [estilos.resumen, pressed && estilos.resumenPulsado]}
      >
        <Text style={[estilos.texto, recordHoy && estilos.verde]} numberOfLines={1}>{textoResumenPanel(panel)}</Text>
        <Icono nombre={abierto ? 'arriba' : 'abajo'} tam={20} color={tokens.color.textMuted} />
      </Pressable>
      {abierto ? (
        <View style={estilos.rejilla}>
          {filas.map((fila, i) => (
            <View key={i} style={estilos.fila}>
              {fila}
              {fila.length === 1 ? <View style={estilos.hueco} /> : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Plegado: una línea de 44 (zona táctil) con el récord y el peso que lo bate.
  resumen: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 44, paddingHorizontal: tokens.espacio.xs, borderRadius: tokens.radio.sm },
  resumenPulsado: { backgroundColor: tokens.color.surface2 },
  texto: { ...fuente(), flex: 1, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  verde: { color: tokens.color.accent },
  // Abierto: baldosas surface-2 (dentro de una tarjeta, radius-sm), 8 entre ellas.
  rejilla: { gap: tokens.espacio.sm, paddingTop: tokens.espacio.xs, paddingBottom: tokens.espacio.sm },
  fila: { flexDirection: 'row', gap: tokens.espacio.sm },
  hueco: { flex: 1 },
  dato: { flex: 1, minWidth: 0, padding: tokens.espacio.sm, borderRadius: tokens.radio.sm, backgroundColor: tokens.color.surface2 },
  // Récord hoy: verde tonal, nunca sólido.
  batido: { backgroundColor: tokens.color.accentSoft },
  // Versalitas de 11 como las columnas de las series (y el `xs` de la web, que es 12 con 0,06 em).
  clave: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: tokens.color.textMuted },
  valor: { ...fuenteMono, marginTop: tokens.espacio.xs, fontSize: tokens.letra.lg, color: tokens.color.text, fontVariant: ['tabular-nums'] },
  unidad: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  pie: { ...fuente(), marginTop: tokens.espacio.xs, fontSize: tokens.letra.xs, lineHeight: 16, color: tokens.color.textMuted },
  chispa: { marginTop: tokens.espacio.xs },
  // Volumen: un músculo por fila, con la barra de la tarjeta Volumen (escala hasta 25).
  musculo: { marginTop: tokens.espacio.xs },
  filaMusculo: { flexDirection: 'row', justifyContent: 'space-between', gap: tokens.espacio.sm },
  nombreMusculo: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.xs, color: tokens.color.text },
  series: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.text },
  barra: { height: 6, marginTop: tokens.espacio.xs, overflow: 'hidden', borderRadius: tokens.radio.pill, backgroundColor: tokens.color.surface3 },
  tramo: { position: 'absolute', top: 0, bottom: 0 },
  banda: { backgroundColor: tokens.color.borderStrong },
  lleno: { borderRadius: tokens.radio.pill, backgroundColor: tokens.color.accent },
  hoy: { backgroundColor: tokens.color.accentMedium },
});
