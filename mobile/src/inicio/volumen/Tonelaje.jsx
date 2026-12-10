import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  cambioTonelaje,
  formatKgTonelaje,
  resumenTonelajeEjercicio,
  sentidoTonelaje,
  textoAccesibleTonelaje,
  textoCambioTonelaje,
  textoFechasRango,
  textoFrenteAnterior,
  textoLunes,
} from '@compartido/volumen.js';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Hoja from '@/componentes/Hoja.jsx';
import { MEDIDAS } from '@/inicio/medidas.js';
import Tarjeta from '@/inicio/TarjetaSeccion.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// La tarjeta "Tonelaje por ejercicio" de la sección Volumen en la app (bloque 13h, tarjeta Tonelaje
// del design system), como client/src/pages/Dashboard/volumen/Tonelaje.jsx en la web: el total del
// periodo con su cambio frente al periodo anterior del mismo largo, una fila por ejercicio con su
// cambio y, al tocarla, una hoja con sus kg por semana. El cálculo lo hace el servidor; los textos y
// el %, compartido/volumen.js.
// Props: filas (datos.tonelaje), total (datos.tonelajeTotal), periodo (datos.periodo) y error.

const VISIBLES = 5;
const pct = (fraccion) => `${fraccion * 100}%`;

// El cambio en su pastilla: verde si sube, rojo tonal si baja, gris si igual o nuevo (David).
const COLOR = { sube: tokens.color.chartGain, baja: tokens.color.chartLoss, igual: tokens.color.textMuted, nuevo: tokens.color.textMuted };
const FONDO = { sube: tokens.color.accentSoft, baja: tokens.color.dangerFill, igual: tokens.color.surface2, nuevo: tokens.color.surface2 };
function Cambio({ cambio }) {
  const sentido = sentidoTonelaje(cambio);
  return (
    <View style={[estilos.cambio, { backgroundColor: FONDO[sentido] }]}>
      <Text style={[sentido === 'nuevo' ? estilos.textoNuevo : estilos.textoCambio, { color: COLOR[sentido] }]}>{textoCambioTonelaje(cambio)}</Text>
    </View>
  );
}

export default function Tonelaje({ filas, total, periodo, error }) {
  const [todos, setTodos] = useState(false);
  // El ejercicio abierto en la hoja (su id): se busca en las filas de cada respuesta, así que al
  // cambiar de periodo la hoja enseña los datos nuevos o se cierra si ya no está.
  const [abierto, setAbierto] = useState(null);
  const visibles = filas && (todos ? filas : filas.slice(0, VISIBLES));
  const semanas = periodo?.semanas ?? 1;
  const fila = abierto ? filas?.find((f) => f.exerciseId === abierto) : null;
  // Con un servidor de antes del 13h no hay total ni periodo anterior: sin él, cada fila diría
  // "nuevo". Entonces la tarjeta queda como antes, sin la columna del cambio ni la hoja.
  const conCambio = Boolean(total);

  return (
    <Tarjeta etiqueta="Tonelaje por ejercicio" dato={periodo ? textoFechasRango(periodo.inicio, periodo.fin) : undefined}>
      {error ? <Text style={estilos.error}>No se ha podido cargar el tonelaje.</Text> : null}
      {!error && !filas ? (
        <ZonaCarga etiqueta="Cargando el tonelaje">
          <View style={estilos.huesos}>
            <Esqueleto alto={64} />
            {Array.from({ length: 4 }, (_, i) => (
              <Esqueleto key={i} alto={32} />
            ))}
          </View>
        </ZonaCarga>
      ) : null}
      {filas && filas.length === 0 ? <Text style={estilos.nota}>Sin series en este periodo.</Text> : null}
      {visibles && visibles.length > 0 ? (
        <>
          {total ? (
            <View>
              <Text style={estilos.cifra}>
                {formatKgTonelaje(total.kg)}
                <Text style={estilos.cifraUnidad}> kg movidos</Text>
              </Text>
              <View style={estilos.frente}>
                {total.anterior > 0 ? <Cambio cambio={cambioTonelaje(total.kg, total.anterior)} /> : null}
                <Text style={estilos.textoFrente}>{textoFrenteAnterior(total.anterior, semanas)}</Text>
              </View>
            </View>
          ) : null}
          <View style={[estilos.columnas, estilos.titulosColumnas]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={[estilos.tituloColumna, estilos.nombre]}>Ejercicio</Text>
            <Text style={estilos.tituloColumna}>kg</Text>
            {conCambio ? <Text style={[estilos.tituloColumna, estilos.derecha, { width: 64 }]}>cambio</Text> : null}
          </View>
          {visibles.map((f) => (
            <Pressable
              key={f.exerciseId}
              onPress={conCambio ? () => setAbierto(f.exerciseId) : undefined}
              disabled={!conCambio}
              accessibilityRole={conCambio ? 'button' : undefined}
              accessibilityLabel={conCambio ? textoAccesibleTonelaje(f, semanas) : `${f.nombre}: ${formatKgTonelaje(f.kg)} kg`}
              style={({ pressed }) => [estilos.fila, pressed && estilos.pulsada]}
            >
              <View style={estilos.columnas}>
                <Text style={[estilos.nombreFila, estilos.nombre]} numberOfLines={1}>
                  {f.nombre}
                </Text>
                <Text style={estilos.kg}>
                  {formatKgTonelaje(f.kg)} <Text style={estilos.unidad}>kg</Text>
                </Text>
                {conCambio ? (
                  <View style={estilos.columnaCambio}>
                    <Cambio cambio={cambioTonelaje(f.kg, f.anterior)} />
                  </View>
                ) : null}
              </View>
              <View style={estilos.barra}>
                <View style={[estilos.relleno, { width: pct(f.kg / filas[0].kg) }]} />
              </View>
            </Pressable>
          ))}
        </>
      ) : null}
      {filas && filas.length > VISIBLES ? (
        <Pressable onPress={() => setTodos((t) => !t)} accessibilityRole="button" hitSlop={8} style={estilos.verMas}>
          <Text style={estilos.textoVerMas}>{todos ? 'Ver menos' : `Ver los ${filas.length} ejercicios`}</Text>
        </Pressable>
      ) : null}
      <HojaEjercicio fila={fila} lunes={total?.semanas ?? []} periodo={periodo} onCerrar={() => setAbierto(null)} />
    </Tarjeta>
  );
}

// La hoja de un ejercicio: sus kg por semana del periodo (verde) y del anterior con el que se compara
// (verde oscuro), y tres datos. Las semanas en que no se hizo, una raya gris.
function HojaEjercicio({ fila, lunes, periodo, onCerrar }) {
  const visible = Boolean(fila && periodo && lunes.length);
  return (
    <Hoja
      visible={visible}
      titulo={fila?.nombre ?? ''}
      subtitulo={visible ? `kg por semana · ${fila.semanas.length} semanas hasta el ${textoLunes(periodo.fin)}` : undefined}
      onCerrar={onCerrar}
    >
      {visible ? <ContenidoHoja fila={fila} lunes={lunes} semanas={periodo.semanas} /> : null}
    </Hoja>
  );
}

function ContenidoHoja({ fila, lunes, semanas }) {
  const porSemana = fila.semanas;
  const max = Math.max(...porSemana, 1);
  const primeraDelPeriodo = porSemana.length - semanas;
  const hueco = porSemana.length > 52 ? 1 : porSemana.length > 12 ? 3 : 6;
  const { media, mejor, lunesMejor } = resumenTonelajeEjercicio(fila, semanas, lunes);
  const cambio = cambioTonelaje(fila.kg, fila.anterior);
  return (
    <View>
      <View
        style={[estilos.barras, { gap: hueco }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${fila.nombre}: kg por semana en ${porSemana.length} semanas: ${porSemana.map(formatKgTonelaje).join(', ')}`}
      >
        {porSemana.map((kg, i) => (
          <View key={lunes[i] ?? i} style={estilos.columnaBarra}>
            <View style={[estilos.barraSemana, { height: pct(kg / max) }, kg === 0 ? estilos.barraCero : i >= primeraDelPeriodo && estilos.barraPeriodo]} />
          </View>
        ))}
      </View>
      <View style={estilos.fechas}>
        <Text style={estilos.fecha}>{lunes[0] ? textoLunes(lunes[0]) : ''}</Text>
        <Text style={estilos.fecha}>{lunes.at(-1) ? textoLunes(lunes.at(-1)) : ''}</Text>
      </View>
      <View style={estilos.leyenda}>
        <View style={estilos.muestraFila}>
          <View style={[estilos.muestra, estilos.barraPeriodo]} />
          <Text style={estilos.textoLeyenda}>El periodo</Text>
        </View>
        <View style={estilos.muestraFila}>
          <View style={estilos.muestra} />
          <Text style={estilos.textoLeyenda}>Antes</Text>
        </View>
      </View>
      <View style={estilos.datos}>
        <Dato titulo="El periodo" valor={formatKgTonelaje(fila.kg)} pie={cambio === null ? 'nuevo' : `${textoCambioTonelaje(cambio)} frente al anterior`} />
        <Dato titulo="Media" valor={formatKgTonelaje(media)} pie="kg por semana" />
        <Dato titulo="Mejor semana" valor={formatKgTonelaje(mejor)} pie={lunesMejor ? `la del ${textoLunes(lunesMejor)}` : '—'} />
      </View>
      <Text style={estilos.pie}>
        Peso × repeticiones, sin calentamientos. Dos mancuernas de 30 kg cuentan 60; en dominadas y fondos se suma tu peso corporal.
      </Text>
    </View>
  );
}

function Dato({ titulo, valor, pie }) {
  return (
    <View style={estilos.dato}>
      <Text style={estilos.datoTitulo}>{titulo}</Text>
      <Text style={estilos.datoValor} numberOfLines={1}>
        {valor}
      </Text>
      <Text style={estilos.datoPie}>{pie}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  nota: { ...fuente(), fontSize: 13, lineHeight: 20, color: tokens.color.textMuted },
  huesos: { gap: tokens.espacio.sm },

  // El total
  cifra: { ...fuenteMono, fontSize: tokens.letra['2xl'], lineHeight: 36, letterSpacing: -0.5, color: tokens.color.text },
  cifraUnidad: { ...fuente(), fontSize: tokens.letra.sm, letterSpacing: 0, color: tokens.color.textMuted },
  frente: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  textoFrente: { ...fuente(), flexShrink: 1, fontSize: 13, lineHeight: 20, color: tokens.color.textMuted },
  cambio: { paddingHorizontal: 6, borderRadius: tokens.radio.pill },
  textoCambio: { ...fuenteMono, fontSize: tokens.letra.xs, lineHeight: 18 },
  textoNuevo: { ...fuente(), fontSize: tokens.letra.xs, lineHeight: 18 },

  // Ejercicio · kg · cambio
  columnas: { flexDirection: 'row', alignItems: 'center', gap: MEDIDAS.separacion },
  titulosColumnas: { marginTop: tokens.espacio.lg, paddingBottom: 6 },
  tituloColumna: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  nombre: { flex: 1, minWidth: 0 },
  columnaCambio: { width: 64, alignItems: 'flex-end' },
  derecha: { textAlign: 'right' },
  fila: { minHeight: 48, gap: 6, paddingVertical: 10, borderTopWidth: 1, borderTopColor: tokens.color.border },
  pulsada: { opacity: 0.7 },
  nombreFila: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  kg: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.text },
  unidad: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  barra: { height: 4, overflow: 'hidden', backgroundColor: tokens.color.surface2, borderRadius: tokens.radio.pill },
  relleno: { height: '100%', backgroundColor: tokens.color.accentMedium, borderRadius: tokens.radio.pill },
  verMas: { marginTop: tokens.espacio.sm, minHeight: 32, justifyContent: 'center' },
  textoVerMas: { ...fuente(), fontSize: 13, color: tokens.color.accent },

  // La hoja
  barras: { flexDirection: 'row', alignItems: 'flex-end', height: 120, marginTop: tokens.espacio.xs },
  columnaBarra: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  barraSemana: { minHeight: 2, backgroundColor: tokens.color.accentMedium, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  barraPeriodo: { backgroundColor: tokens.color.chartGain },
  barraCero: { backgroundColor: tokens.color.borderStrong },
  fechas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: tokens.espacio.xs },
  fecha: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  leyenda: { flexDirection: 'row', gap: tokens.espacio.md, marginTop: tokens.espacio.sm },
  muestraFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muestra: { width: 10, height: 10, borderRadius: 3, backgroundColor: tokens.color.accentMedium },
  textoLeyenda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  datos: { flexDirection: 'row', gap: tokens.espacio.sm, marginTop: tokens.espacio.md },
  dato: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
  },
  datoTitulo: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  datoValor: { ...fuenteMono, marginTop: 2, fontSize: 15, color: tokens.color.text },
  datoPie: { ...fuente(), marginTop: 1, fontSize: 11, color: tokens.color.textMuted },
  pie: { ...fuente(), marginTop: tokens.espacio.md, fontSize: tokens.letra.xs, lineHeight: 18, color: tokens.color.textMuted },
});
