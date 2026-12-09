import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';
import { PERSONALIZADO, diasDePeriodo, hoyLocal, limitesDeRango, textoDias } from '@compartido/periodos.js';
import { rpeARir } from '@compartido/esfuerzo.js';
import { formatKg } from '@compartido/formato.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import {
  MAX_COMPARAR,
  PERIODOS_FUERZA,
  PERIODO_FUERZA_POR_DEFECTO,
  base100,
  sentidoCambio,
  textoAccesibleFuerza,
  textoCambio,
  textoFechaCorta,
  textoKgMes,
  textoRecord,
  textoTeFalta,
} from '@compartido/fuerza.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Icono from '@/componentes/Icono.jsx';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import GraficaFuerza from '@/inicio/fuerza/GraficaFuerza.jsx';
import { MEDIDAS } from '@/inicio/medidas.js';
import Tarjeta, { TarjetaSinCabecera } from '@/inicio/TarjetaSeccion.jsx';
import FiltroLugar, { SoloEn } from '@/inicio/FiltroLugar.jsx';
import HojaPeriodo from '@/inicio/HojaPeriodo.jsx';
import PastillaPersonalizado from '@/inicio/PastillaPersonalizado.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// La sección Fuerza de Inicio en la app (bloque 13e, tarjeta Fuerza del design system, revisión 1),
// como client/src/pages/Dashboard/fuerza/SeccionFuerza.jsx en la web, en su versión de móvil:
//   - Un PERIODO para toda la sección (1M · 3M · 6M · 1A · Total, y Personalizado con sus dos días,
//     bloque 20).
//   - La lista para elegir (y Comparar debajo) y, al tocar, el ejercicio en su propia vista con
//     "‹ Ejercicios"; su nombre abre una hoja para cambiar de ejercicio sin volver.
// El cálculo lo hace el servidor; los textos, la base 100 y los periodos, compartido/fuerza.js.
// Props: esfuerzo (la preferencia: 'no', 'rpe' o 'rir'), version (cambia al volver a la pestaña:
// se pide de nuevo), pedir (el GET de Inicio) y alAbrir (sube la pantalla al abrir un ejercicio).

const VISIBLES = 7;
const CHIPS_COMPARAR = 8;
const COLORES = [tokens.color.chartSeries1, tokens.color.chartSeries2, tokens.color.chartSeries3, tokens.color.chartSeries4];
const redondear = (n) => Math.round(n * 10) / 10;
const kg = (n) => `${formatKg(redondear(n))} kg`;
// La ruta con sus parámetros: desde, hasta (bloque 20) y lugar (bloque 19), cada uno solo si hay.
const conDesde = (ruta, { desde, hasta }, lugar) => {
  const params = [desde && `desde=${encodeURIComponent(desde)}`, hasta && `hasta=${encodeURIComponent(hasta)}`, lugar && `lugar=${lugar}`].filter(Boolean);
  return params.length ? `${ruta}?${params.join('&')}` : ruta;
};

export default function SeccionFuerza({ esfuerzo, filtroLugar, version, pedir, alAbrir }) {
  const [periodo, setPeriodo] = useState(PERIODO_FUERZA_POR_DEFECTO);
  // Los dos días de Personalizado ({ desde, hasta }), o null; y si su hoja está abierta.
  const [dias, setDias] = useState(null);
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  // Los límites del periodo se calculan una vez por periodo: si cambiaran en cada render, las
  // peticiones se repetirían sin parar.
  const { desde, hasta } = useMemo(() => limitesDeRango(periodo, dias ?? {}), [periodo, dias]);
  // El lugar del filtro (bloque 19): la lista y el detalle cuentan solo sus sesiones; "Tu récord" y
  // "Te falta" siguen siendo los de todos los lugares (el servidor no filtra los récords).
  const lugar = filtroLugar?.valor ?? null;
  const [lista, setLista] = useState({ datos: null, error: '' });
  const [elegido, setElegido] = useState(null); // el ejercicio abierto (su id), o null: la lista
  const [detalle, setDetalle] = useState({ datos: null, error: '', id: null });
  const [hoja, setHoja] = useState(false);

  useEffect(() => {
    let montado = true;
    // Los datos anteriores se quedan mientras llegan los nuevos (no parpadea al cambiar).
    setLista((l) => ({ datos: l.datos, error: '' }));
    pedir(conDesde('/estadisticas/fuerza', { desde, hasta }, lugar))
      .then((d) => montado && setLista({ datos: d.fuerza, error: '' }))
      .catch(() => montado && setLista({ datos: null, error: 'No se han podido cargar tus ejercicios. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [desde, hasta, lugar, version, pedir]);

  const ejercicios = lista.datos;
  const resumen = ejercicios?.find((e) => e.exerciseId === elegido) ?? null;

  useEffect(() => {
    if (!elegido) return undefined;
    let montado = true;
    setDetalle((d) => ({ datos: d.id === elegido ? d.datos : null, error: '', id: elegido }));
    pedir(conDesde(`/estadisticas/fuerza/${elegido}`, { desde, hasta }, lugar))
      .then((d) => montado && setDetalle({ datos: d.fuerza, error: '', id: elegido }))
      .catch(() => montado && setDetalle({ datos: null, error: 'No se ha podido cargar este ejercicio.', id: elegido }));
    return () => {
      montado = false;
    };
  }, [elegido, desde, hasta, lugar, version, pedir]);

  const abrir = (id) => {
    setElegido(id);
    setHoja(false);
    alAbrir?.();
  };

  const datos = detalle.id === elegido ? detalle.datos : null;
  // La hoja abre con los días del periodo que se ve (en Total, desde la primera sesión de la lista).
  const primera = primeraDeLista(ejercicios);
  const barra = (
    <>
      <Periodo
        periodo={periodo}
        onPeriodo={setPeriodo}
        onPersonalizado={() => setHojaPeriodo(true)}
        desde={desde}
        dias={periodo === PERSONALIZADO ? dias : null}
        primera={primera}
        soloEn={<SoloEn filtro={filtroLugar} />}
      />
      <FiltroLugar filtro={filtroLugar} />
      <HojaPeriodo
        visible={hojaPeriodo}
        inicial={periodo === PERSONALIZADO && dias ? dias : diasDePeriodo(periodo, new Date(), primera ? hoyLocal(new Date(primera)) : null)}
        onCerrar={() => setHojaPeriodo(false)}
        onAplicar={(elegidos) => {
          setDias(elegidos);
          setPeriodo(PERSONALIZADO);
          setHojaPeriodo(false);
        }}
      />
    </>
  );

  if (lista.error) {
    return (
      <View style={estilos.seccion}>
        {barra}
        <Text style={estilos.error}>{lista.error}</Text>
      </View>
    );
  }

  if (ejercicios && ejercicios.length === 0) {
    return (
      <View style={estilos.seccion}>
        {barra}
        <Tarjeta etiqueta="Ejercicios de fuerza">
          <Text style={estilos.explica}>Sin sesiones de fuerza en este periodo{lugar ? ' en este lugar' : ''}.</Text>
        </Tarjeta>
      </View>
    );
  }

  return (
    <View style={estilos.seccion}>
      {barra}
      {resumen ? (
        <>
          <Pressable
            onPress={() => setElegido(null)}
            accessibilityRole="button"
            accessibilityLabel="Volver a los ejercicios"
            hitSlop={8}
            style={({ pressed }) => [estilos.volver, pressed && estilos.pulsado]}
          >
            <Icono nombre="atras" tam={16} />
            <Text style={estilos.textoVolver}>Ejercicios</Text>
          </Pressable>
          <Principal resumen={resumen} datos={datos} error={detalle.error} onCambiar={() => setHoja(true)} />
          <Records datos={datos} />
          <Intensidad datos={datos} />
          <Relativa datos={datos} />
          <Esfuerzo datos={datos} modo={esfuerzo} />
          <HojaEjercicios visible={hoja} ejercicios={ejercicios} elegido={elegido} onElegir={abrir} onCerrar={() => setHoja(false)} />
        </>
      ) : (
        <>
          <Lista ejercicios={ejercicios} onElegir={abrir} />
          {ejercicios ? <Comparar ejercicios={ejercicios} /> : null}
        </>
      )}
    </View>
  );
}

// El periodo, arriba: los botones y las fechas que abarca. En Total, desde la primera sesión del
// periodo que haya en la lista.
// La primera sesión que hay en la lista (en ms), o null.
const primeraDeLista = (ejercicios) => (ejercicios?.length ? Math.min(...ejercicios.map((e) => new Date(e.puntos[0].fecha).getTime())) : null);

// En Personalizado, la línea dice sus dos días y "Cambiar" vuelve a abrir la hoja.
function Periodo({ periodo, onPeriodo, onPersonalizado, desde, dias, primera, soloEn }) {
  const texto = dias ? null : desde ? `${textoFechaCorta(desde)} – ${textoFechaCorta(new Date())}` : primera ? `Desde el ${textoFechaCorta(primera)}` : '';
  return (
    <View style={estilos.periodo}>
      <View style={estilos.rangos} accessibilityRole="radiogroup" accessibilityLabel="Periodo">
        {PERIODOS_FUERZA.map((p) => {
          const elegido = periodo === p.valor;
          return (
            <Pressable
              key={p.valor}
              onPress={() => onPeriodo(p.valor)}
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
          elegida={periodo === PERSONALIZADO}
          onTocar={onPersonalizado}
          estiloRango={estilos.rango}
          estiloElegido={estilos.rangoElegido}
          estiloPulsado={estilos.pulsado}
        />
      </View>
      <Text style={estilos.textoPeriodo} accessibilityLiveRegion="polite">
        {dias ? (
          <>
            <Text style={estilos.textoPeriodoFuerte}>{textoDias(dias.desde, dias.hasta)}</Text>
            {'  '}
            <Text style={estilos.cambiar} onPress={onPersonalizado} accessibilityRole="button">
              Cambiar
            </Text>
          </>
        ) : (
          texto
        )}
        {soloEn}
      </Text>
    </View>
  );
}

const COLOR_SENTIDO = { sube: tokens.color.chartGain, baja: tokens.color.chartLoss, igual: tokens.color.textMuted };
const FONDO_SENTIDO = { sube: tokens.color.accentSoft, baja: tokens.color.dangerFill, igual: tokens.color.surface2 };

// El cambio del periodo en una píldora: verde si sube, rojo si baja (es rendimiento), gris si no.
function Cambio({ valor, grande = false }) {
  const sentido = sentidoCambio(valor);
  return (
    <View style={[estilos.cambio, { backgroundColor: FONDO_SENTIDO[sentido] }]}>
      <Text style={[estilos.textoCambio, grande && estilos.textoCambioGrande, { color: COLOR_SENTIDO[sentido] }]}>{textoCambio(valor)}</Text>
    </View>
  );
}

// Una fila para elegir: el ejercicio, cómo va respecto a su récord, el 1RM y el cambio del periodo.
function Fila({ e, elegido, primera, onTocar }) {
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="button"
      accessibilityLabel={textoAccesibleFuerza(e)}
      accessibilityState={{ selected: elegido }}
      style={({ pressed }) => [estilos.fila, primera && estilos.primeraFila, (elegido || pressed) && estilos.filaElegida]}
    >
      <Miniatura id={elegirPictograma({ presetId: e.presetId, grupoMuscular: e.grupoMuscular })} tam={32} />
      <View style={estilos.filaTexto}>
        <Text style={estilos.filaNombre} numberOfLines={1}>
          {e.nombre}
        </Text>
        <View style={estilos.filaRecord}>
          {e.enRecord ? <MarcaPR etiqueta="En su récord" /> : null}
          <Text style={estilos.textoRecord} numberOfLines={1}>
            {textoRecord(e)}
          </Text>
        </View>
      </View>
      <View style={estilos.filaCifras}>
        <Text style={estilos.kg}>
          {formatKg(redondear(e.actual))}
          <Text style={estilos.unidad}> kg</Text>
        </Text>
        <Cambio valor={e.cambio} />
      </View>
    </Pressable>
  );
}

function Lista({ ejercicios, onElegir }) {
  const [todos, setTodos] = useState(false);
  const visibles = todos ? ejercicios : ejercicios?.slice(0, VISIBLES);
  return (
    <Tarjeta etiqueta="Ejercicios de fuerza" dato="los más entrenados">
      {!ejercicios ? (
        <ZonaCarga etiqueta="Cargando tus ejercicios">
          <View style={estilos.huesos}>
            {Array.from({ length: 6 }, (_, i) => (
              <Esqueleto key={i} alto={48} />
            ))}
          </View>
        </ZonaCarga>
      ) : (
        <>
          <View style={estilos.columnas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text style={estilos.tituloColumna}>Ejercicio</Text>
            <Text style={estilos.tituloColumna}>1RM · periodo</Text>
          </View>
          {visibles.map((e, i) => (
            <Fila key={e.exerciseId} e={e} primera={i === 0} onTocar={() => onElegir(e.exerciseId)} />
          ))}
          {ejercicios.length > VISIBLES ? (
            <Pressable onPress={() => setTodos((t) => !t)} accessibilityRole="button" hitSlop={8} style={estilos.verMas}>
              <Text style={estilos.textoVerMas}>{todos ? 'Ver menos' : `Ver los ${ejercicios.length} ejercicios`}</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </Tarjeta>
  );
}

// La leyenda de una gráfica: una muestra de línea (continua o discontinua), el nombre y, si lo hay,
// el último valor.
function Leyenda({ elementos }) {
  return (
    <View style={estilos.leyenda} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {elementos.map((l) => (
        <View key={l.texto} style={estilos.elementoLeyenda}>
          {/* En SVG: en iOS un borde discontinuo solo sale si son los cuatro lados. */}
          <Svg width={14} height={2}>
            <Line x1={0} x2={14} y1={1} y2={1} stroke={l.color} strokeWidth={2} strokeDasharray={l.discontinua ? '3 2' : undefined} />
          </Svg>
          <Text style={estilos.textoLeyenda}>
            {l.texto}
            {l.valor ? <Text style={estilos.valorLeyenda}> {l.valor}</Text> : null}
          </Text>
        </View>
      ))}
    </View>
  );
}

// La tarjeta principal: el ejercicio elegido, su 1RM y la gráfica grande. El nombre y las cifras
// salen de la lista (se ven al momento); la gráfica, del detalle, cuando llega.
function Principal({ resumen, datos, error, onCambiar }) {
  const falta = textoTeFalta(resumen);
  const sentidoKg = sentidoCambio(resumen.kgMes);
  return (
    <TarjetaSinCabecera etiqueta={`1RM de ${resumen.nombre}`}>
      <Pressable
        onPress={onCambiar}
        accessibilityRole="button"
        accessibilityLabel={`${resumen.nombre}. Cambiar de ejercicio`}
        hitSlop={6}
        style={({ pressed }) => [estilos.elegir, pressed && estilos.pulsado]}
      >
        <Text style={estilos.titulo} numberOfLines={1}>
          {resumen.nombre}
        </Text>
        {/* "adelante" girado: el design system no tiene un chevron hacia abajo. */}
        <View style={estilos.chevron}>
          <Icono nombre="adelante" tam={16} />
        </View>
      </Pressable>
      <Text style={estilos.cifra}>
        {formatKg(redondear(resumen.actual))}
        <Text style={estilos.cifraUnidad}> kg</Text>
      </Text>
      <View style={estilos.pieCifra}>
        <Text style={estilos.textoPie}>1RM estimado</Text>
        <Cambio valor={resumen.cambio} grande />
        <Text style={[estilos.textoPie, { color: COLOR_SENTIDO[sentidoKg] }]}>{textoKgMes(resumen.kgMes)}</Text>
      </View>

      <View style={estilos.grafica}>
        {error ? <Text style={estilos.error}>{error}</Text> : null}
        {!error && !datos ? <Esqueleto alto={200} forma="bloque" /> : null}
        {datos ? (
          <>
            <GraficaFuerza
              alto={180}
              etiqueta={`1RM de ${resumen.nombre} en el periodo: de ${kg(datos.puntos[0].valor)} a ${kg(datos.puntos.at(-1).valor)}`}
              series={[
                { id: 'unaRM', nombre: '1RM', puntos: datos.puntos, color: tokens.color.chartGain, area: true, conPuntos: datos.puntos.length <= 60 },
                { id: 'tendencia', nombre: 'Tendencia', puntos: datos.recta ?? [], color: tokens.color.textMuted, discontinua: true },
              ]}
              referencias={[{ valor: datos.record, texto: `Récord ${formatKg(redondear(datos.record))}`, posicion: 'insideTopLeft' }]}
              formatoValor={kg}
            />
            <Leyenda
              elementos={[
                { texto: '1RM de cada sesión', color: tokens.color.chartGain },
                { texto: 'Tendencia', color: tokens.color.textMuted, discontinua: true },
                { texto: 'Tu récord', color: tokens.color.borderStrong, discontinua: true },
              ]}
            />
          </>
        ) : null}
      </View>

      <View style={estilos.datos}>
        <Dato titulo="Tu récord" valor={kg(resumen.record)} pie={resumen.fechaRecord ? textoFechaCorta(resumen.fechaRecord) : '—'} />
        <Dato titulo="Te falta" valor={falta.valor} pie={falta.detalle} verde={falta.valor === 'Nada'} />
        <Dato titulo="Sesiones" valor={String(resumen.sesiones)} pie="en el periodo" />
      </View>
    </TarjetaSinCabecera>
  );
}

function Dato({ titulo, valor, pie, verde = false }) {
  return (
    <View style={estilos.dato} accessible accessibilityLabel={`${titulo}: ${valor}, ${pie}`}>
      <Text style={estilos.datoTitulo} numberOfLines={1}>
        {titulo}
      </Text>
      <Text style={[estilos.datoValor, verde && { color: tokens.color.chartGain }]} numberOfLines={1}>
        {valor}
      </Text>
      <Text style={estilos.datoPie} numberOfLines={1}>
        {pie}
      </Text>
    </View>
  );
}

const Cargando = () => <Esqueleto alto={160} forma="bloque" />;

function Records({ datos }) {
  return (
    <Tarjeta etiqueta="Récords por repeticiones" dato="histórico">
      {!datos ? (
        <Cargando />
      ) : (
        <>
          {datos.recordsPorReps.map((r, i) => (
            <View
              key={r.reps}
              style={[estilos.record, i === 0 && estilos.primeraFila]}
              accessible
              accessibilityLabel={`${r.reps} ${r.reps === 1 ? 'repetición' : 'repeticiones'}: ${r.peso === null ? 'sin récord' : kg(r.peso)}${r.fecha ? `, ${textoFechaCorta(r.fecha)}` : ''}`}
            >
              <Text style={estilos.recordReps}>
                {r.reps} {r.reps === 1 ? 'rep' : 'reps'}
              </Text>
              <Text style={estilos.recordPeso}>{r.peso === null ? '—' : kg(r.peso)}</Text>
              <Text style={estilos.recordFecha}>{r.fecha ? textoFechaCorta(r.fecha) : ''}</Text>
            </View>
          ))}
          <Text style={estilos.explica}>El mayor peso levantado con al menos esas repeticiones, sin calentamientos.</Text>
        </>
      )}
    </Tarjeta>
  );
}

function Intensidad({ datos }) {
  const mayor = datos ? Math.max(1, ...datos.intensidad.zonas.map((z) => z.porcentaje)) : 1;
  return (
    <Tarjeta etiqueta="Intensidad" dato="% de las series">
      {!datos ? (
        <Cargando />
      ) : (
        <>
          {datos.intensidad.zonas.map((z) => (
            <View key={z.etiqueta} style={estilos.zona} accessible accessibilityLabel={`${z.etiqueta}: ${z.series} series, ${formatKg(z.porcentaje)} %`}>
              <Text style={estilos.zonaNombre}>{z.etiqueta}</Text>
              <View style={estilos.zonaPista}>
                <View style={[estilos.zonaRelleno, { width: `${(z.porcentaje / mayor) * 100}%` }]} />
              </View>
              <Text style={estilos.zonaValor}>{Math.round(z.porcentaje)} %</Text>
            </View>
          ))}
          <Text style={estilos.explica}>Cada serie efectiva del periodo, en % del mejor 1RM que tenías ese día.</Text>
        </>
      )}
    </Tarjeta>
  );
}

function Relativa({ datos }) {
  return (
    <Tarjeta etiqueta="Fuerza relativa" dato="1RM ÷ peso corporal">
      {!datos ? (
        <Cargando />
      ) : datos.relativa ? (
        <>
          <Text style={estilos.cifraPequena}>
            {formatKg(datos.relativa.at(-1).valor)} ×<Text style={estilos.cifraPequenaTexto}> tu peso</Text>
          </Text>
          <GraficaFuerza
            alto={72}
            etiqueta={`Fuerza relativa: de ${formatKg(datos.relativa[0].valor)} a ${formatKg(datos.relativa.at(-1).valor)} veces tu peso`}
            series={[{ id: 'relativa', nombre: 'Fuerza relativa', puntos: datos.relativa, color: tokens.color.chartNeutral }]}
            formatoValor={(v) => `${formatKg(v)} ×`}
          />
        </>
      ) : (
        <Text style={estilos.explica}>Registra tu peso en Perfil para verla.</Text>
      )}
    </Tarjeta>
  );
}

// El esfuerzo: la gráfica en la unidad del usuario (RPE o RIR) y el 1RM con el RPE en base 100
// (siempre RPE: el RIR puede valer 0 y no se puede dividir entre 0). Sin esfuerzo por serie, un texto.
function Esfuerzo({ datos, modo }) {
  if (modo === 'no') {
    return (
      <Tarjeta etiqueta="Esfuerzo">
        <Text style={estilos.explica}>Elige RPE o RIR en Perfil → Entrenamiento para comparar el 1RM con tu esfuerzo.</Text>
      </Tarjeta>
    );
  }
  const unidad = modo === 'rir' ? 'RIR' : 'RPE';
  if (!datos) {
    return (
      <>
        <Tarjeta etiqueta={`${unidad} medio por sesión`}>
          <Cargando />
        </Tarjeta>
        <Tarjeta etiqueta="1RM y esfuerzo">
          <Cargando />
        </Tarjeta>
      </>
    );
  }
  if (datos.esfuerzo.length === 0) {
    return (
      <Tarjeta etiqueta={`${unidad} medio por sesión`}>
        <Text style={estilos.explica}>Aún no has apuntado el {unidad} de este ejercicio en este periodo.</Text>
      </Tarjeta>
    );
  }
  const puntos = modo === 'rir' ? datos.esfuerzo.map((p) => ({ fecha: p.fecha, valor: rpeARir(p.valor) })) : datos.esfuerzo;
  const valores = puntos.map((p) => p.valor);
  const dominio = modo === 'rir' ? [0, Math.max(4, ...valores)] : [Math.min(6, ...valores), 10];
  const b1 = base100(datos.puntos);
  const b2 = base100(datos.esfuerzo);
  return (
    <>
      <Tarjeta etiqueta={`${unidad} medio por sesión`} dato="series efectivas">
        <Text style={estilos.cifraPequena}>
          {formatKg(puntos.at(-1).valor)}
          <Text style={estilos.cifraPequenaTexto}> {unidad} en la última sesión</Text>
        </Text>
        <GraficaFuerza
          alto={96}
          dominio={dominio}
          etiqueta={`${unidad} medio por sesión: ${valores.map(formatKg).join(', ')}`}
          series={[{ id: 'esfuerzo', nombre: unidad, puntos, color: tokens.color.chartNeutral, conPuntos: puntos.length <= 60 }]}
          formatoValor={(v) => `${unidad} ${formatKg(v)}`}
        />
      </Tarjeta>
      <Tarjeta etiqueta="1RM y esfuerzo" dato="base 100">
        <GraficaFuerza
          alto={120}
          etiqueta={`1RM y RPE en base 100: el 1RM acaba en ${formatKg(redondear(b1.at(-1).valor))} y el RPE en ${formatKg(redondear(b2.at(-1).valor))}`}
          series={[
            { id: 'unaRM', nombre: '1RM', puntos: b1, color: tokens.color.chartGain },
            { id: 'rpe', nombre: 'RPE', puntos: b2, color: tokens.color.chartNeutral },
          ]}
          referencias={[{ valor: 100, texto: '100' }]}
          formatoValor={(v) => formatKg(redondear(v))}
        />
        <Leyenda
          elementos={[
            { texto: '1RM', color: tokens.color.chartGain, valor: formatKg(redondear(b1.at(-1).valor)) },
            { texto: 'RPE', color: tokens.color.chartNeutral, valor: formatKg(redondear(b2.at(-1).valor)) },
          ]}
        />
        <Text style={estilos.explica}>Las dos empiezan en 100. Si el 1RM sube y el RPE baja, mueves más peso con menos esfuerzo.</Text>
      </Tarjeta>
    </>
  );
}

// Comparar hasta MAX_COMPARAR ejercicios en base 100. Por defecto, los tres más entrenados. Las
// pastillas son las de los CHIPS_COMPARAR más entrenados, más los elegidos que no estén entre ellos.
function Comparar({ ejercicios }) {
  const [elegidos, setElegidos] = useState(null);
  const ids = (elegidos ?? ejercicios.slice(0, 3).map((e) => e.exerciseId)).filter((id) => ejercicios.some((e) => e.exerciseId === id));
  const pastillas = [...ejercicios.slice(0, CHIPS_COMPARAR), ...ejercicios.slice(CHIPS_COMPARAR).filter((e) => ids.includes(e.exerciseId))];
  const alternar = (id) => {
    if (ids.includes(id)) setElegidos(ids.filter((x) => x !== id));
    else if (ids.length < MAX_COMPARAR) setElegidos([...ids, id]);
  };
  const series = ids.map((id, i) => {
    const e = ejercicios.find((x) => x.exerciseId === id);
    return { id, nombre: e.nombre, puntos: base100(e.puntos), color: COLORES[i] };
  });
  return (
    <Tarjeta etiqueta="Comparar en base 100" dato={`hasta ${MAX_COMPARAR}`}>
      <View style={estilos.pastillas} accessibilityLabel="Ejercicios que se comparan">
        {pastillas.map((e) => {
          const i = ids.indexOf(e.exerciseId);
          const desactivada = i < 0 && ids.length >= MAX_COMPARAR;
          return (
            <Pressable
              key={e.exerciseId}
              onPress={() => alternar(e.exerciseId)}
              disabled={desactivada}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: i >= 0, disabled: desactivada }}
              hitSlop={4}
              style={({ pressed }) => [estilos.pastilla, i >= 0 && estilos.pastillaElegida, desactivada && estilos.desactivada, pressed && estilos.pulsado]}
            >
              {i >= 0 ? <View style={[estilos.punto, { backgroundColor: COLORES[i] }]} /> : null}
              <Text style={[estilos.textoPastilla, i >= 0 && estilos.textoPastillaElegida]} numberOfLines={1}>
                {e.nombre}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {series.length > 0 ? (
        <>
          <View style={estilos.grafica}>
            <GraficaFuerza
              alto={160}
              etiqueta={`Comparación en base 100: ${series.map((s) => `${s.nombre} ${s.puntos.length ? formatKg(redondear(s.puntos.at(-1).valor)) : 'sin datos'}`).join(', ')}`}
              series={series}
              referencias={[{ valor: 100, texto: '100' }]}
              formatoValor={(v) => formatKg(redondear(v))}
            />
          </View>
          <Leyenda elementos={series.map((s) => ({ texto: s.nombre, color: s.color, valor: s.puntos.length ? formatKg(redondear(s.puntos.at(-1).valor)) : '—' }))} />
          <Text style={estilos.explica}>Cada ejercicio empieza en 100 el primer día del periodo, como al comparar valores en bolsa: 106 es un 6 % más.</Text>
        </>
      ) : (
        <Text style={estilos.explica}>Elige hasta {MAX_COMPARAR} ejercicios para compararlos.</Text>
      )}
    </Tarjeta>
  );
}

// La hoja para cambiar de ejercicio sin volver a la lista, como la del Selector: sube desde abajo y
// se cierra tocando fuera, con la X o con el gesto de volver.
function HojaEjercicios({ visible, ejercicios, elegido, onElegir, onCerrar }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <View style={estilos.velo}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" />
        <SafeAreaView edges={['bottom']} style={estilos.hoja}>
          <View style={estilos.hojaCabecera}>
            <Text style={estilos.hojaTitulo} accessibilityRole="header">
              Cambiar de ejercicio
            </Text>
            <BotonIcono icono="cerrar" etiqueta="Cerrar" variante="sinFondo" onPress={onCerrar} />
          </View>
          <ScrollView contentContainerStyle={estilos.hojaLista}>
            {ejercicios.map((e, i) => (
              <Fila key={e.exerciseId} e={e} primera={i === 0} elegido={e.exerciseId === elegido} onTocar={() => onElegir(e.exerciseId)} />
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  seccion: { gap: MEDIDAS.hueco },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  huesos: { gap: tokens.espacio.sm },
  pulsado: { opacity: 0.7 },
  desactivada: { opacity: 0.45 },
  explica: { ...fuente(), marginTop: MEDIDAS.separacion, fontSize: tokens.letra.xs, lineHeight: 18, color: tokens.color.textMuted },

  // Periodo (los mismos botones que Volumen)
  periodo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm },
  rangos: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.xs },
  rango: { height: 28, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.pill },
  rangoElegido: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accent },
  textoRango: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoRangoElegido: { color: tokens.color.accent },
  textoPeriodo: { ...fuente(), fontSize: 13, color: tokens.color.textMuted },
  textoPeriodoFuerte: { ...fuente(tokens.peso.medium), color: tokens.color.text },
  cambiar: { ...fuente(), color: tokens.color.accent },

  // Lista
  columnas: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 32 + MEDIDAS.separacion + tokens.espacio.sm, paddingRight: tokens.espacio.sm, paddingBottom: 6 },
  tituloColumna: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: MEDIDAS.separacion,
    minHeight: 60,
    marginHorizontal: -tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.sm,
    paddingVertical: tokens.espacio.sm,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border,
    borderRadius: tokens.radio.sm,
  },
  primeraFila: { borderTopWidth: 0 },
  filaElegida: { backgroundColor: tokens.color.accentSoft },
  filaTexto: { flex: 1, minWidth: 0, gap: 3 },
  filaNombre: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  filaRecord: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoRecord: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  filaCifras: { alignItems: 'flex-end', gap: 3 },
  kg: { ...fuenteMono, fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.text },
  unidad: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  cambio: { paddingHorizontal: 6, borderRadius: tokens.radio.pill },
  textoCambio: { ...fuente(), fontSize: tokens.letra.xs, lineHeight: 18, fontVariant: ['tabular-nums'] },
  textoCambioGrande: { fontSize: 13 },
  verMas: { marginTop: tokens.espacio.sm, minHeight: 32, justifyContent: 'center' },
  textoVerMas: { ...fuente(), fontSize: 13, color: tokens.color.accent },

  // Vista del ejercicio
  volver: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: tokens.espacio.xs, minHeight: 44, paddingRight: tokens.espacio.sm },
  textoVolver: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  elegir: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: tokens.espacio.sm, minHeight: 44 },
  titulo: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.lg, color: tokens.color.text },
  chevron: { transform: [{ rotate: '90deg' }] },
  cifra: { ...fuente(tokens.peso.medium), marginTop: tokens.espacio.xs, fontSize: 40, lineHeight: 44, fontVariant: ['tabular-nums'], color: tokens.color.text },
  cifraUnidad: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
  pieCifra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: tokens.espacio.sm, rowGap: tokens.espacio.xs, marginTop: tokens.espacio.sm },
  textoPie: { ...fuente(), fontSize: 13, color: tokens.color.textMuted },
  grafica: { marginTop: tokens.espacio.md },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: tokens.espacio.xs, marginTop: MEDIDAS.separacion },
  elementoLeyenda: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  textoLeyenda: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  valorLeyenda: { ...fuenteMono, color: tokens.color.text },
  datos: { flexDirection: 'row', gap: tokens.espacio.sm, marginTop: tokens.espacio.md },
  dato: { flex: 1, minWidth: 0, paddingVertical: tokens.espacio.sm, paddingHorizontal: 10, backgroundColor: tokens.color.surface2, borderRadius: tokens.radio.sm },
  datoTitulo: { ...fuente(), fontSize: 11, color: tokens.color.textMuted },
  datoValor: { ...fuenteMono, marginTop: 2, fontSize: tokens.letra.sm, color: tokens.color.text },
  datoPie: { ...fuente(), marginTop: 1, fontSize: 11, color: tokens.color.textMuted },

  // Récords e intensidad
  record: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, height: 40, borderTopWidth: 1, borderTopColor: tokens.color.border },
  recordReps: { ...fuente(), width: 64, fontSize: 13, color: tokens.color.textMuted },
  recordPeso: { ...fuenteMono, flex: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  recordFecha: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  zona: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, height: 32 },
  zonaNombre: { ...fuenteMono, width: 64, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  zonaPista: { flex: 1, height: 8, overflow: 'hidden', backgroundColor: tokens.color.surface2, borderRadius: tokens.radio.pill },
  zonaRelleno: { height: '100%', backgroundColor: tokens.color.accentMedium, borderRadius: tokens.radio.pill },
  zonaValor: { ...fuenteMono, width: 40, textAlign: 'right', fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  cifraPequena: { ...fuente(tokens.peso.medium), marginBottom: tokens.espacio.sm, fontSize: tokens.letra.xl, lineHeight: 28, color: tokens.color.text },
  cifraPequenaTexto: { ...fuente(), fontSize: 13, color: tokens.color.textMuted },

  // Comparar
  pastillas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pastilla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    minHeight: 28,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  pastillaElegida: { backgroundColor: tokens.color.surface2, borderColor: tokens.color.borderStrong },
  punto: { width: 8, height: 8, borderRadius: tokens.radio.pill },
  textoPastilla: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoPastillaElegida: { color: tokens.color.text },

  // Hoja
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: tokens.color.overlay },
  hoja: {
    maxHeight: '80%',
    paddingTop: tokens.espacio.md,
    paddingHorizontal: tokens.espacio.lg,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: tokens.color.border,
    borderTopLeftRadius: tokens.radio.lg,
    borderTopRightRadius: tokens.radio.lg,
  },
  hojaCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, marginBottom: tokens.espacio.sm },
  hojaTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  hojaLista: { paddingHorizontal: tokens.espacio.sm, paddingBottom: tokens.espacio.lg },
});
