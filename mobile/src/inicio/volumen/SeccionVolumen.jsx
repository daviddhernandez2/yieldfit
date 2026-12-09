import { Fragment, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { etiquetaDe } from '@compartido/opciones.js';
import { diasDeSemanas, hoyLocal, semanasPersonalizadas } from '@compartido/periodos.js';
import {
  BANDA_VOLUMEN,
  ESCALA_VOLUMEN,
  MARCAS_ESCALA,
  PERIODOS_VOLUMEN,
  diferenciaReferencia,
  estadoVolumen,
  formatSeries,
  fraccionBarra,
  musculosEntrenados,
  musculosPorZona,
  textoAccesibleGrupo,
  textoAccesibleMusculo,
  textoDias,
  textoEstadoConDiferencia,
  textoFechasRango,
  textoFechasSemana,
  textoLunes,
  textoMediaRango,
  textoPerfilesMusculo,
  textoSemanaVolumen,
  textoSeriesEjercicio,
} from '@compartido/volumen.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import FiltroLugar, { SoloEn } from '@/inicio/FiltroLugar.jsx';
import HojaPeriodo from '@/inicio/HojaPeriodo.jsx';
import PastillaPersonalizado from '@/inicio/PastillaPersonalizado.jsx';
import { useOpciones } from '@/datos/opciones.js';
import { MEDIDAS } from '@/inicio/medidas.js';
import Tarjeta from '@/inicio/TarjetaSeccion.jsx';
import PerfilGrupos from '@/inicio/volumen/PerfilGrupos.jsx';
import RadarGrupos from '@/inicio/volumen/RadarGrupos.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// La sección Volumen de Inicio en la app (bloque 13d, tarjeta Volumen del design system), como
// client/src/pages/Dashboard/volumen/SeccionVolumen.jsx en la web. Orden fijo, no son widgets:
// el periodo, el radar por grupo (13g), las series efectivas por músculo agrupadas con el total de
// cada grupo (con el detalle del elegido debajo de su fila), el reparto por perfil de cada grupo y el
// tonelaje por ejercicio. El cálculo lo hace el servidor; los textos, la banda, el estado y la
// geometría del radar, compartido/volumen.js (los mismos que en la web).
// Props: conPerfil (la preferencia "Perfil de resistencia"), version (cambia al volver a la
// pestaña: se pide de nuevo) y pedir (el GET de Inicio, que lleva al login si la sesión caducó).

const TONELAJE_VISIBLES = 5;
const pct = (fraccion) => `${fraccion * 100}%`;
const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';

export default function SeccionVolumen({ conPerfil, filtroLugar, version, pedir }) {
  const opciones = useOpciones();
  // El periodo: cuántas semanas (1 = una semana) y, con una, cuál (0 = esta).
  const [semanas, setSemanas] = useState(1);
  const [semana, setSemana] = useState(0);
  // Personalizado (bloque 20): sus días (de lunes a domingo) o null, y si su hoja está abierta. Con
  // él, `semanas` y `semana` son las que salen de esos días.
  const [dias, setDias] = useState(null);
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  const [estado, setEstado] = useState({ datos: null, error: '' });
  const [elegido, setElegido] = useState(null); // el músculo abierto (su valor)
  // El lugar del filtro (bloque 19): manda en toda la sección, como el periodo.
  const lugar = filtroLugar?.valor ?? null;

  useEffect(() => {
    let montado = true;
    // Los datos anteriores se quedan mientras llegan los nuevos (no parpadea al cambiar).
    setEstado((e) => ({ datos: e.datos, error: '' }));
    pedir(`/estadisticas/volumen?zona=${encodeURIComponent(zona())}&semanas=${semanas}&semana=${semanas === 1 || dias ? semana : 0}${lugar ? `&lugar=${lugar}` : ''}`)
      .then((d) => montado && setEstado({ datos: d.volumen, error: '' }))
      .catch(() => montado && setEstado({ datos: null, error: 'No se ha podido cargar el volumen. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [semanas, semana, dias, lugar, version, pedir]);

  const datos = estado.datos;
  const zonas = datos && opciones ? musculosPorZona(datos.musculos, opciones.musculos) : null;
  const rango = datos && datos.periodo.semanas > 1 ? textoFechasRango(datos.periodo.inicio, datos.periodo.fin) : null;

  return (
    <View style={estilos.seccion}>
      <Periodo
        semanas={semanas}
        semana={semana}
        personalizado={dias !== null}
        periodo={datos?.periodo}
        onSemanas={(n) => {
          setSemanas(n);
          setSemana(0);
          setDias(null);
        }}
        onSemana={setSemana}
        onPersonalizado={() => setHojaPeriodo(true)}
        soloEn={<SoloEn filtro={filtroLugar} />}
      />
      <HojaPeriodo
        visible={hojaPeriodo}
        semanas
        // Abre con las semanas que se ven (con una semana suelta de hoy, la pasada: la de hoy no se elige).
        inicial={dias ?? diasDeSemanas(semanas, semanas === 1 ? semana : 0, hoyLocal())}
        onCerrar={() => setHojaPeriodo(false)}
        onAplicar={(elegidos) => {
          const elegidas = semanasPersonalizadas(elegidos, hoyLocal());
          setHojaPeriodo(false);
          if (elegidas.error) return; // la hoja no deja aplicar algo así; por si acaso
          setSemanas(elegidas.semanas);
          setSemana(elegidas.semana);
          // Una sola semana es la vista de Semana, con sus flechas.
          setDias(elegidas.semanas === 1 ? null : elegidos);
        }}
      />
      <FiltroLugar filtro={filtroLugar} />

      <RadarGrupos zonas={zonas} semanas={datos?.periodo.semanas ?? semanas} />

      <Tarjeta etiqueta="Series efectivas por músculo" dato={semanas === 1 ? 'Por semana' : 'Media semanal'}>
        {estado.error ? <Text style={estilos.error}>{estado.error}</Text> : null}
        {!estado.error && !zonas ? (
          <ZonaCarga etiqueta="Cargando el volumen">
            <View style={estilos.huesos}>
              <Esqueleto ancho="60%" />
              {Array.from({ length: 8 }, (_, i) => (
                <Esqueleto key={i} alto={28} />
              ))}
            </View>
          </ZonaCarga>
        ) : null}
        {zonas ? (
          <>
            <View style={estilos.resumen}>
              <Text style={estilos.textoResumen}>
                <Text style={estilos.cifraResumen}>{formatSeries(datos.periodo.series)}</Text> {datos.periodo.semanas > 1 ? 'series/sem' : 'series'}
              </Text>
              <Text style={estilos.textoResumen}>
                <Text style={estilos.cifraResumen}>{datos.periodo.sesiones}</Text> {datos.periodo.sesiones === 1 ? 'sesión' : 'sesiones'}
              </Text>
              <Text style={estilos.textoResumen}>
                <Text style={estilos.cifraResumen}>{musculosEntrenados(datos.musculos)}</Text> de {datos.musculos.length} músculos
              </Text>
            </View>
            <View style={estilos.leyenda}>
              <View style={estilos.muestra} />
              <Text style={estilos.textoLeyenda}>
                Referencia orientativa: {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max} series a la semana por músculo
              </Text>
            </View>
            <Escala />

            {zonas.map((z) => (
              <View key={z.zona}>
                <CabeceraGrupo zona={z} semanas={datos.periodo.semanas} />
                {z.filas.map((m, i) => {
                  const abierto = elegido === m.musculo;
                  return (
                    <Fragment key={m.musculo}>
                      <FilaMusculo musculo={m} semanas={datos.periodo.semanas} primera={i === 0} abierto={abierto} onTocar={() => setElegido(abierto ? null : m.musculo)} />
                      {abierto ? <DetalleMusculo musculo={m} nombre={m.nombre} semanas={datos.semanas} periodo={datos.periodo} conPerfil={conPerfil} /> : null}
                    </Fragment>
                  );
                })}
              </View>
            ))}

            {datos.sinDetallar.length > 0 ? (
              <Text style={estilos.nota}>
                Sin detallar:{' '}
                {datos.sinDetallar
                  .map((g) => `${textoSeriesEjercicio(g.series, datos.periodo.semanas)} de ${etiquetaDe(opciones.gruposMusculares, g.grupoMuscular)} (${g.ejercicios.join(', ')})`)
                  .join('; ')}
                . Indica sus músculos en Ejercicios para que cuenten aquí.
              </Text>
            ) : null}
          </>
        ) : null}
      </Tarjeta>

      <PerfilGrupos perfiles={datos?.perfiles} zonas={zonas} rango={rango} semanas={datos?.periodo.semanas} conPerfil={conPerfil} />
      <Tonelaje filas={datos?.tonelaje} rango={rango} error={estado.error} />
    </View>
  );
}

// El periodo de la sección: Semana · 4S · 3M · 6M · 1A y, debajo, las flechas de la semana o la
// línea de la media con sus fechas.
function Periodo({ semanas, semana, personalizado, periodo, onSemanas, onSemana, onPersonalizado, soloEn }) {
  return (
    <View style={estilos.periodo}>
      <View style={estilos.rangos} accessibilityRole="radiogroup" accessibilityLabel="Periodo">
        {PERIODOS_VOLUMEN.map((p) => {
          const elegido = !personalizado && semanas === p.semanas;
          return (
            <Pressable
              key={p.semanas}
              onPress={() => onSemanas(p.semanas)}
              accessibilityRole="radio"
              accessibilityLabel={p.titulo}
              accessibilityState={{ selected: elegido }}
              hitSlop={8}
              style={({ pressed }) => [estilos.rango, elegido && estilos.rangoElegido, pressed && estilos.pulsado]}
            >
              <Text style={[estilos.textoRango, elegido && estilos.textoRangoElegido]}>{p.etiqueta}</Text>
            </Pressable>
          );
        })}
        <PastillaPersonalizado
          elegida={personalizado}
          onTocar={onPersonalizado}
          estiloRango={estilos.rango}
          estiloElegido={estilos.rangoElegido}
          estiloPulsado={estilos.pulsado}
        />
      </View>
      {semanas === 1 ? (
        <View style={estilos.semana}>
          <BotonIcono icono="atras" etiqueta="Semana anterior" onPress={() => onSemana(semana + 1)} />
          <View style={estilos.semanaTexto} accessibilityLiveRegion="polite">
            <Text style={estilos.semanaTitulo}>{textoSemanaVolumen(semana)}</Text>
            {periodo?.semanas === 1 ? (
              <Text style={estilos.semanaFechas}>
                {textoFechasSemana(periodo.inicio, periodo.fin)}
                {soloEn}
              </Text>
            ) : null}
          </View>
          <BotonIcono icono="adelante" etiqueta="Semana siguiente" onPress={() => onSemana(Math.max(0, semana - 1))} desactivado={semana === 0} />
        </View>
      ) : (
        <Text style={estilos.textoPeriodo} accessibilityLiveRegion="polite">
          <Text style={estilos.textoPeriodoFuerte}>{textoMediaRango(semanas)}</Text>
          {periodo?.semanas === semanas ? ` · ${textoFechasRango(periodo.inicio, periodo.fin)}` : ''}
          {personalizado ? (
            <>
              {'  '}
              <Text style={estilos.cambiar} onPress={onPersonalizado} accessibilityRole="button">
                Cambiar
              </Text>
            </>
          ) : null}
          {soloEn}
        </Text>
      )}
    </View>
  );
}

// La escala sobre la lista (0 · 10 · 20), alineada con la columna de las barras. "25+" no cabe en
// la barra del móvil (unos 80 px): la barra llena ya dice que pasa de 25.
function Escala() {
  return (
    <View style={[estilos.filaColumnas, estilos.escala]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={estilos.colNombre} />
      <View style={estilos.colPista}>
        {MARCAS_ESCALA.filter((m) => m.posicion < 1).map((m, i) => (
          <Text key={m.texto} style={[estilos.marca, { left: pct(m.posicion) }, i > 0 && estilos.marcaCentrada]}>
            {m.texto}
          </Text>
        ))}
      </View>
      <Text style={[estilos.colValor, estilos.tituloColumna]}>series</Text>
      <Text style={[estilos.colDiferencia, estilos.tituloColumna]}>dif.</Text>
    </View>
  );
}

const INICIO_BANDA = BANDA_VOLUMEN.min / ESCALA_VOLUMEN;
const FIN_BANDA = BANDA_VOLUMEN.max / ESCALA_VOLUMEN;

// Las guías de 10 y 20 (discontinuas) con la franja entre ellas, de arriba abajo de la fila: de
// fila en fila se leen como dos líneas continuas. En SVG porque en iOS un borde discontinuo solo
// sale si son los cuatro lados.
function Guias() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Rect x={pct(INICIO_BANDA)} y="0" width={pct(FIN_BANDA - INICIO_BANDA)} height="100%" fill={tokens.color.accentSoft} />
      <Line x1={pct(INICIO_BANDA)} x2={pct(INICIO_BANDA)} y1="0" y2="100%" stroke={tokens.color.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
      <Line x1={pct(FIN_BANDA)} x2={pct(FIN_BANDA)} y1="0" y2="100%" stroke={tokens.color.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
    </Svg>
  );
}

// La cabecera de un grupo (13g): su nombre, su media por músculo (si tiene más de uno) y su total en
// la columna de las series. El total es la suma de sus músculos, no las series que se hicieron.
function CabeceraGrupo({ zona, semanas }) {
  return (
    <View style={[estilos.filaColumnas, estilos.grupo]} accessible accessibilityRole="header" accessibilityLabel={textoAccesibleGrupo(zona, semanas)}>
      <Text style={[estilos.colNombre, estilos.grupoNombre]} numberOfLines={1}>
        {zona.zona.toUpperCase()}
      </Text>
      <Text style={[estilos.colPista, estilos.grupoMedia]}>
        {zona.filas.length > 1 ? (
          <>
            media <Text style={estilos.grupoCifra}>{formatSeries(zona.media)}</Text>
          </>
        ) : null}
      </Text>
      <Text style={[estilos.colValor, estilos.grupoTotal]}>{formatSeries(zona.total)}</Text>
      <Text style={[estilos.colDiferencia, estilos.grupoUnidad]}>total</Text>
    </View>
  );
}

// Opción A del 13g: todo verde según cuánto se llega. Por debajo, verde oscuro; dentro, verde pleno
// ("llego"); por encima, verde pleno hasta 20 y lo que sobra en blanco. Nunca rojo (no es una
// pérdida). Antes, gris por debajo, que se confundía con "sin series".
const COLOR_RELLENO = { bajo: tokens.color.green700, en: tokens.color.chartGain, sobre: tokens.color.chartGain };
const COLOR_VALOR = { sin: tokens.color.textMuted, bajo: tokens.color.textMuted, en: tokens.color.accent, sobre: tokens.color.accent };

function FilaMusculo({ musculo, semanas, primera, abierto, onTocar }) {
  const estado = estadoVolumen(musculo.series);
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="button"
      accessibilityLabel={textoAccesibleMusculo(musculo.nombre, musculo.series, semanas)}
      accessibilityState={{ expanded: abierto }}
      style={({ pressed }) => [estilos.filaColumnas, estilos.musculo, primera && estilos.primeraFila, (abierto || pressed) && estilos.abierto]}
    >
      <Text style={[estilos.colNombre, estilos.nombre, estado === 'sin' && estilos.apagado]} numberOfLines={1}>
        {musculo.nombre}
      </Text>
      <View style={[estilos.colPista, estilos.celdaPista]}>
        <Guias />
        <View style={estilos.pista}>
          {estado !== 'sin' ? (
            <View
              style={[
                estilos.relleno,
                { width: pct(fraccionBarra(Math.min(musculo.series, BANDA_VOLUMEN.max))), backgroundColor: COLOR_RELLENO[estado] },
                estado === 'sobre' && estilos.rellenoCortado,
              ]}
            />
          ) : null}
          {estado === 'sobre' ? <View style={[estilos.exceso, { left: pct(FIN_BANDA), width: pct(fraccionBarra(musculo.series) - FIN_BANDA) }]} /> : null}
        </View>
      </View>
      <Text style={[estilos.colValor, estilos.valor, { color: COLOR_VALOR[estado] }]}>{formatSeries(musculo.series)}</Text>
      <Text style={[estilos.colDiferencia, estilos.diferencia, estado === 'sobre' && estilos.claro]}>{diferenciaReferencia(musculo.series)}</Text>
    </Pressable>
  );
}

function DetalleMusculo({ musculo, nombre, semanas, periodo, conPerfil }) {
  const max = Math.max(ESCALA_VOLUMEN, ...musculo.tendencia);
  const estado = estadoVolumen(musculo.series);
  const perfiles = conPerfil && musculo.series > 0 ? textoPerfilesMusculo(musculo.perfiles) : '';
  const primeraDelPeriodo = semanas.length - periodo.semanas;
  // Con un rango largo hay más barras (26 o 52): más juntas.
  const hueco = semanas.length > 26 ? 1 : semanas.length > 12 ? 3 : 6;
  const abajo = BANDA_VOLUMEN.min / max;
  const arriba = BANDA_VOLUMEN.max / max;
  return (
    <View style={estilos.detalle}>
      <View style={estilos.detalleTitulo}>
        <Text style={estilos.detalleNombre}>{nombre}</Text>
        <Text style={[estilos.estado, estado === 'en' && estilos.estadoEn]}>{textoEstadoConDiferencia(musculo.series)}</Text>
      </View>
      {periodo.semanas === 1 && musculo.dias > 0 ? <Text style={estilos.dias}>{textoDias(musculo.dias)}</Text> : null}
      <View
        style={[estilos.barras, { gap: hueco }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Series de ${nombre} en las últimas ${semanas.length} semanas: ${musculo.tendencia.map(formatSeries).join(', ')}`}
      >
        {/* La banda 10–20 detrás de las barras, con sus bordes discontinuos. */}
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Rect x="0" y={pct(1 - arriba)} width="100%" height={pct(arriba - abajo)} fill={tokens.color.border} />
          <Line x1="0" x2="100%" y1={pct(1 - arriba)} y2={pct(1 - arriba)} stroke={tokens.color.borderStrong} strokeDasharray="3 3" />
          <Line x1="0" x2="100%" y1={pct(1 - abajo)} y2={pct(1 - abajo)} stroke={tokens.color.borderStrong} strokeDasharray="3 3" />
        </Svg>
        {musculo.tendencia.map((n, i) => (
          <View key={semanas[i]} style={estilos.columnaBarra}>
            <View style={[estilos.barra, { height: pct(n / max) }, i >= primeraDelPeriodo && estilos.barraPeriodo]} />
          </View>
        ))}
      </View>
      <View style={estilos.fechasBarras}>
        <Text style={estilos.fecha}>{textoLunes(semanas[0])}</Text>
        <Text style={estilos.fecha}>{textoLunes(semanas.at(-1))}</Text>
      </View>

      <Text style={estilos.subtitulo}>{periodo.semanas === 1 ? 'Qué suma esa semana' : 'Qué suma (media semanal)'}</Text>
      {musculo.ejercicios.length === 0 ? (
        <Text style={estilos.nota}>Ningún ejercicio en este periodo.</Text>
      ) : (
        musculo.ejercicios.map((e) => (
          <View key={e.exerciseId} style={estilos.ejercicio}>
            <View style={estilos.ejercicioTexto}>
              <Text style={estilos.ejercicioNombre}>{e.nombre}</Text>
              <Text style={estilos.ejercicioDetalle}>
                {textoSeriesEjercicio(e.series, periodo.semanas)} · {e.factor === 1 ? 'primario' : 'secundario'}
              </Text>
            </View>
            <Text style={estilos.aporte}>{formatSeries(e.aporte)}</Text>
          </View>
        ))
      )}
      {perfiles ? <Text style={estilos.nota}>Perfil: {perfiles}</Text> : null}
    </View>
  );
}

function Tonelaje({ filas, rango, error }) {
  const [todos, setTodos] = useState(false);
  const visibles = filas && (todos ? filas : filas.slice(0, TONELAJE_VISIBLES));
  return (
    <Tarjeta etiqueta="Tonelaje por ejercicio" dato={rango ? `Total · ${rango}` : 'La semana'}>
      {error ? <Text style={estilos.error}>No se ha podido cargar el tonelaje.</Text> : null}
      {!error && !filas ? (
        <ZonaCarga etiqueta="Cargando el tonelaje">
          <View style={estilos.huesos}>
            {Array.from({ length: 4 }, (_, i) => (
              <Esqueleto key={i} alto={32} />
            ))}
          </View>
        </ZonaCarga>
      ) : null}
      {filas && filas.length === 0 ? <Text style={estilos.nota}>Sin series en este periodo.</Text> : null}
      {visibles?.map((f, i) => (
        <View key={f.exerciseId} style={[estilos.tonelaje, i === 0 && estilos.primeraFila]}>
          <View style={estilos.tonelajeFila}>
            <Text style={estilos.tonelajeNombre} numberOfLines={1}>
              {f.nombre}
            </Text>
            <Text style={estilos.kg}>
              {f.kg.toLocaleString('es-ES')} <Text style={estilos.unidad}>kg</Text>
            </Text>
          </View>
          <View style={estilos.barraTonelaje}>
            <View style={[estilos.rellenoTonelaje, { width: pct(f.kg / filas[0].kg) }]} />
          </View>
        </View>
      ))}
      {filas && filas.length > TONELAJE_VISIBLES ? (
        <Pressable onPress={() => setTodos((t) => !t)} accessibilityRole="button" hitSlop={8} style={estilos.verMas}>
          <Text style={estilos.textoVerMas}>{todos ? 'Ver menos' : `Ver los ${filas.length} ejercicios`}</Text>
        </Pressable>
      ) : null}
    </Tarjeta>
  );
}

// Columnas de una fila de músculo y de la escala: nombre · barra · series · diferencia (las de la web).
const COLUMNAS = { nombre: 108, valor: 40, diferencia: 36, hueco: 10 };

const estilos = StyleSheet.create({
  seccion: { gap: MEDIDAS.hueco },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  huesos: { gap: tokens.espacio.sm },
  pulsado: { opacity: 0.7 },

  // Periodo
  periodo: { gap: MEDIDAS.separacion },
  rangos: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.xs },
  rango: { height: 28, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.pill },
  rangoElegido: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accent },
  textoRango: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoRangoElegido: { color: tokens.color.accent },
  semana: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm },
  semanaTexto: { flex: 1, alignItems: 'center' },
  semanaTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  semanaFechas: { ...fuente(), marginTop: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoPeriodo: { ...fuente(), fontSize: 13, lineHeight: 18, color: tokens.color.textMuted },
  textoPeriodoFuerte: { ...fuente(tokens.peso.medium), color: tokens.color.text },
  cambiar: { ...fuente(), color: tokens.color.accent },

  // Resumen, leyenda y escala
  resumen: { flexDirection: 'row', flexWrap: 'wrap', columnGap: tokens.espacio.md, rowGap: tokens.espacio.xs },
  textoResumen: { ...fuente(), fontSize: 13, color: tokens.color.textMuted },
  cifraResumen: { ...fuenteMono, color: tokens.color.text },
  leyenda: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: MEDIDAS.separacion },
  muestra: { width: 22, height: 10, backgroundColor: tokens.color.accentSoft, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, borderRadius: 2 },
  textoLeyenda: { ...fuente(), flex: 1, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  filaColumnas: { flexDirection: 'row', gap: COLUMNAS.hueco, paddingHorizontal: tokens.espacio.xs },
  escala: { marginTop: tokens.espacio.md, height: 14 },
  colNombre: { width: COLUMNAS.nombre, flexShrink: 1, minWidth: 0 },
  colPista: { flex: 1, minWidth: 0 },
  colValor: { width: COLUMNAS.valor, textAlign: 'right' },
  colDiferencia: { width: COLUMNAS.diferencia, textAlign: 'right' },
  marca: { ...fuenteMono, position: 'absolute', top: 0, fontSize: 11, color: tokens.color.textMuted },
  // Centrada en su posición: el texto mide como mucho 2 cifras (unos 14 px).
  marcaCentrada: { marginLeft: -7 },
  tituloColumna: { ...fuenteMono, fontSize: 11, color: tokens.color.textMuted },

  // Músculos
  // Cabecera de grupo (13g): las columnas de las filas, con el total en la de las series.
  grupo: { alignItems: 'flex-end', paddingTop: 18, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: tokens.color.border },
  grupoNombre: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.66, color: tokens.color.text },
  grupoMedia: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  grupoCifra: { ...fuenteMono },
  grupoTotal: { ...fuenteMono, fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.text },
  grupoUnidad: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  musculo: { minHeight: 40, borderTopWidth: 1, borderTopColor: tokens.color.border, borderRadius: tokens.radio.sm },
  primeraFila: { borderTopWidth: 0 },
  abierto: { backgroundColor: tokens.color.accentSoft },
  nombre: { ...fuente(), alignSelf: 'center', fontSize: tokens.letra.sm, color: tokens.color.text },
  apagado: { color: tokens.color.textMuted },
  celdaPista: { justifyContent: 'center' },
  // Translúcida para que la franja se siga viendo a través de la pista.
  pista: { height: 8, overflow: 'hidden', backgroundColor: tokens.color.border, borderRadius: tokens.radio.pill },
  relleno: { height: '100%', borderRadius: tokens.radio.pill },
  rellenoCortado: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  exceso: { position: 'absolute', top: 0, bottom: 0, backgroundColor: tokens.color.text, borderTopRightRadius: tokens.radio.pill, borderBottomRightRadius: tokens.radio.pill },
  valor: { ...fuenteMono, alignSelf: 'center', fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'] },
  diferencia: { ...fuenteMono, alignSelf: 'center', fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  claro: { color: tokens.color.text },
  nota: { ...fuente(), marginTop: tokens.espacio.md, fontSize: 13, lineHeight: 19, color: tokens.color.textMuted },

  // Detalle
  detalle: { paddingTop: MEDIDAS.separacion, paddingBottom: tokens.espacio.md, paddingHorizontal: tokens.espacio.xs },
  detalleTitulo: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: tokens.espacio.sm },
  detalleNombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, color: tokens.color.text },
  estado: { ...fuente(), flexShrink: 1, fontSize: 13, textAlign: 'right', color: tokens.color.textMuted },
  estadoEn: { color: tokens.color.accent },
  dias: { ...fuente(), marginTop: tokens.espacio.xs, fontSize: 13, color: tokens.color.textMuted },
  barras: { flexDirection: 'row', alignItems: 'flex-end', height: 96, marginTop: tokens.espacio.md },
  columnaBarra: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  barra: { minHeight: 2, backgroundColor: tokens.color.accentMedium, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  barraPeriodo: { backgroundColor: tokens.color.chartGain },
  fechasBarras: { flexDirection: 'row', justifyContent: 'space-between', marginTop: tokens.espacio.xs },
  fecha: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  subtitulo: { ...fuente(tokens.peso.medium), marginTop: tokens.espacio.md, marginBottom: 6, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  ejercicio: { flexDirection: 'row', justifyContent: 'space-between', gap: tokens.espacio.sm, paddingVertical: tokens.espacio.sm, borderTopWidth: 1, borderTopColor: tokens.color.border },
  ejercicioTexto: { flex: 1, minWidth: 0 },
  ejercicioNombre: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  ejercicioDetalle: { ...fuente(), marginTop: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  aporte: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },

  // Tonelaje
  tonelaje: { gap: tokens.espacio.xs, paddingVertical: 10, borderTopWidth: 1, borderTopColor: tokens.color.border },
  tonelajeFila: { flexDirection: 'row', justifyContent: 'space-between', gap: MEDIDAS.separacion },
  tonelajeNombre: { ...fuente(), flex: 1, minWidth: 0, fontSize: tokens.letra.sm, color: tokens.color.text },
  kg: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.text },
  unidad: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  barraTonelaje: { height: 4, overflow: 'hidden', backgroundColor: tokens.color.surface2, borderRadius: tokens.radio.pill },
  rellenoTonelaje: { height: '100%', backgroundColor: tokens.color.accentMedium, borderRadius: tokens.radio.pill },
  verMas: { marginTop: tokens.espacio.sm, minHeight: 32, justifyContent: 'center' },
  textoVerMas: { ...fuente(), fontSize: 13, color: tokens.color.accent },
});
