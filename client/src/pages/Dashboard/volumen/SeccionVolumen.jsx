import { Fragment, useEffect, useState } from 'react';
import { getVolumen } from '@/api/estadisticas.js';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import HojaPeriodo from '@/components/HojaPeriodo/HojaPeriodo.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import useEscritorio from '@/hooks/useEscritorio.js';
import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import FiltroLugar, { SoloEn } from '@/pages/Dashboard/FiltroLugar.jsx';
import PastillaPersonalizado from '@/pages/Dashboard/PastillaPersonalizado.jsx';
import PerfilGrupos from '@/pages/Dashboard/volumen/PerfilGrupos.jsx';
import RadarGrupos from '@/pages/Dashboard/volumen/RadarGrupos.jsx';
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
import styles from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// La sección Volumen de Inicio (bloque 13d, tarjeta Volumen del design system). Orden fijo, no
// son widgets. Desde el 13g (tarjeta Volumen de un vistazo) empieza por los dos resúmenes por grupo
// grande, el radar y el reparto por perfil; luego, las series por músculo agrupadas con el total de
// cada grupo, el detalle del músculo elegido y el tonelaje. En el móvil, el reparto va después de la
// lista. El cálculo lo hace el servidor; los textos, la banda, el estado y la geometría del radar,
// compartido/volumen.js (los mismos que en la app).
//   - Un PERIODO para las tres tarjetas, arriba: una semana (con flechas) o la media semanal de
//     las 4, 13, 26 o 52 semanas completas anteriores, o de las que se elijan en Personalizado
//     (bloque 20: semanas enteras, sin la de hoy y como mucho 52). Una sola petición trae todo.
//   - En el móvil, el detalle se abre debajo de la fila del músculo; en escritorio (≥ 1024 px),
//     a la derecha de la lista, con el primero entrenado elegido al entrar.
// Props: conPerfil (la preferencia "Perfil de resistencia") y filtroLugar (bloque 19: { lugares,
// valor, onElegir } con la preferencia del lugar encendida, o null). El lugar manda en toda la
// sección, como el periodo.

const TONELAJE_VISIBLES = 5;
const pct = (fraccion) => `${fraccion * 100}%`;

export default function SeccionVolumen({ conPerfil, filtroLugar }) {
  const escritorio = useEscritorio();
  const { opciones } = useOpcionesEjercicio();
  // El periodo: cuántas semanas (1 = una semana) y, con una, cuál (0 = esta).
  const [semanas, setSemanas] = useState(1);
  const [semana, setSemana] = useState(0);
  // Personalizado (bloque 20): sus días (de lunes a domingo) o null, y si su hoja está abierta. Con
  // él, `semanas` y `semana` son las que salen de esos días.
  const [dias, setDias] = useState(null);
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  const [estado, setEstado] = useState({ datos: null, error: '' });
  // El músculo abierto (su valor), o null. En escritorio siempre hay uno.
  const [elegido, setElegido] = useState(null);
  const lugar = filtroLugar?.valor ?? null;

  useEffect(() => {
    let montado = true;
    // Los datos anteriores se quedan mientras llegan los nuevos (no parpadea al cambiar).
    setEstado((e) => ({ datos: e.datos, error: '' }));
    getVolumen(semanas, semanas === 1 || dias ? semana : 0, lugar)
      .then((r) => montado && setEstado({ datos: r.data.volumen, error: '' }))
      .catch(() => montado && setEstado({ datos: null, error: 'No se ha podido cargar el volumen. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [semanas, semana, dias, lugar]);

  const datos = estado.datos;
  const musculoElegido =
    datos?.musculos.find((m) => m.musculo === elegido) ??
    (escritorio ? (datos?.musculos.find((m) => m.series > 0) ?? datos?.musculos[0]) : null);

  const zonas = datos && opciones ? musculosPorZona(datos.musculos, opciones.musculos) : null;
  const nombreDe = (valor) => zonas?.flatMap((z) => z.filas).find((f) => f.musculo === valor)?.nombre ?? valor;
  // Con un rango, lo que dice cada cabecera; con una semana, "la semana".
  const rango = datos && datos.periodo.semanas > 1 ? textoFechasRango(datos.periodo.inicio, datos.periodo.fin) : null;

  const detalle = musculoElegido && datos && (
    <DetalleMusculo musculo={musculoElegido} nombre={nombreDe(musculoElegido.musculo)} semanas={datos.semanas} periodo={datos.periodo} conPerfil={conPerfil} />
  );

  const tarjetaMusculos = (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-musculos">
      <div className={styles.cabecera}>
        <h2 id="volumen-musculos" className={styles.etiqueta}>Series efectivas por músculo</h2>
        <span className={styles.dato}>{semanas === 1 ? 'Por semana' : 'Media semanal'}</span>
      </div>

      {estado.error && <p className={styles.error}>{estado.error}</p>}
      {!estado.error && !zonas && (
        <ZonaCarga etiqueta="Cargando el volumen">
          <Esqueleto ancho="60%" />
          {Array.from({ length: 8 }, (_, i) => (
            <Esqueleto key={i} alto="28px" />
          ))}
        </ZonaCarga>
      )}

      {zonas && (
        <>
          <p className={styles.resumen}>
            <span>
              <b>{formatSeries(datos.periodo.series)}</b> {datos.periodo.semanas > 1 ? 'series/sem' : 'series'}
            </span>
            <span>
              <b>{datos.periodo.sesiones}</b> {datos.periodo.sesiones === 1 ? 'sesión' : 'sesiones'}
            </span>
            <span>
              <b>{musculosEntrenados(datos.musculos)}</b> de {datos.musculos.length} músculos
            </span>
          </p>
          <p className={styles.leyenda}>
            <i aria-hidden="true" />
            Referencia orientativa: {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max} series a la semana por músculo
          </p>
          <Escala />

          {zonas.map((zona) => (
            <div key={zona.zona} className={styles.zona}>
              <CabeceraGrupo zona={zona} semanas={datos.periodo.semanas} />
              {zona.filas.map((m) => {
                const abierto = musculoElegido?.musculo === m.musculo;
                return (
                  <Fragment key={m.musculo}>
                    <FilaMusculo
                      musculo={m}
                      semanas={datos.periodo.semanas}
                      abierto={abierto}
                      onTocar={() => setElegido(abierto && !escritorio ? '' : m.musculo)}
                    />
                    {abierto && !escritorio && detalle}
                  </Fragment>
                );
              })}
            </div>
          ))}

          {datos.sinDetallar.length > 0 && (
            <p className={styles.sinDetallar}>
              Sin detallar:{' '}
              {datos.sinDetallar
                .map((g) => `${textoSeriesEjercicio(g.series, datos.periodo.semanas)} de ${etiquetaDe(opciones.gruposMusculares, g.grupoMuscular)} (${g.ejercicios.join(', ')})`)
                .join('; ')}
              . Indica sus músculos en Ejercicios para que cuenten aquí.
            </p>
          )}
        </>
      )}
    </section>
  );

  const radar = <RadarGrupos zonas={zonas} semanas={datos?.periodo.semanas ?? semanas} />;
  const perfil = <PerfilGrupos perfiles={datos?.perfiles} zonas={zonas} rango={rango} semanas={datos?.periodo.semanas} conPerfil={conPerfil} />;
  const tonelaje = <Tonelaje filas={datos?.tonelaje} rango={rango} error={estado.error} />;

  return (
    <div className={styles.seccion}>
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
      {hojaPeriodo && (
        <HojaPeriodo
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
      )}
      <FiltroLugar filtro={filtroLugar} />

      {escritorio ? (
        <>
          <div className={styles.reticulaResumen}>
            {radar}
            {perfil}
          </div>
          <div className={styles.reticula}>
            {tarjetaMusculos}
            <section className={`${styles.tarjeta} ${styles.detalleFijo} glassCard`} aria-label="Detalle del músculo">
              <div className={styles.cabecera}>
                <span className={styles.etiqueta}>Músculo</span>
                <span className={styles.dato}>Últimas {datos?.semanas.length ?? 12} semanas</span>
              </div>
              {detalle ?? <Esqueleto alto="200px" forma="bloque" />}
            </section>
          </div>
          {tonelaje}
        </>
      ) : (
        <>
          {radar}
          {tarjetaMusculos}
          {perfil}
          {tonelaje}
        </>
      )}
    </div>
  );
}

// El periodo de la sección: los botones (Semana · 4S · 3M · 6M · 1A) y, debajo, las flechas de la
// semana o la línea de la media con sus fechas (y "Cambiar" en Personalizado, que reabre la hoja).
function Periodo({ semanas, semana, personalizado, periodo, onSemanas, onSemana, onPersonalizado, soloEn }) {
  return (
    <div className={styles.periodo}>
      <div className={styles.rangos} role="group" aria-label="Periodo">
        {PERIODOS_VOLUMEN.map((p) => (
          <button
            key={p.semanas}
            type="button"
            className={`${styles.rango} ${!personalizado && semanas === p.semanas ? styles.rangoElegido : ''}`}
            aria-pressed={!personalizado && semanas === p.semanas}
            title={p.titulo}
            onClick={() => onSemanas(p.semanas)}
          >
            {p.etiqueta}
          </button>
        ))}
        <PastillaPersonalizado elegida={personalizado} onTocar={onPersonalizado} />
      </div>
      {semanas === 1 ? (
        <div className={styles.semana}>
          <button type="button" className={styles.flecha} onClick={() => onSemana(semana + 1)} aria-label="Semana anterior">
            <Icono nombre="atras" tam={16} />
          </button>
          <div className={styles.semanaTexto} aria-live="polite">
            <strong>{textoSemanaVolumen(semana)}</strong>
            {periodo?.semanas === 1 && (
              <small>
                {textoFechasSemana(periodo.inicio, periodo.fin)}
                {soloEn}
              </small>
            )}
          </div>
          <button type="button" className={styles.flecha} onClick={() => onSemana(Math.max(0, semana - 1))} disabled={semana === 0} aria-label="Semana siguiente">
            <Icono nombre="adelante" tam={16} />
          </button>
        </div>
      ) : (
        <p className={styles.textoPeriodo} aria-live="polite">
          <b>{textoMediaRango(semanas)}</b>
          {periodo?.semanas === semanas && ` · ${textoFechasRango(periodo.inicio, periodo.fin)}`}
          {personalizado && (
            <button type="button" className={styles.cambiar} onClick={onPersonalizado}>
              Cambiar
            </button>
          )}
          {soloEn}
        </p>
      )}
    </div>
  );
}

// La escala sobre la lista (0 · 10 · 20 · 25+), alineada con la columna de las barras.
function Escala() {
  return (
    <div className={styles.escala} aria-hidden="true">
      <span />
      <span className={styles.marcas}>
        {MARCAS_ESCALA.map((m) => (
          <span key={m.texto} style={{ left: pct(m.posicion) }}>
            {m.texto}
          </span>
        ))}
      </span>
      <span className={styles.columna}>series</span>
      <span className={styles.columna}>dif.</span>
    </div>
  );
}

const INICIO_BANDA = pct(BANDA_VOLUMEN.min / ESCALA_VOLUMEN);
const ANCHO_BANDA = pct((BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) / ESCALA_VOLUMEN);
const FIN_BANDA = pct(BANDA_VOLUMEN.max / ESCALA_VOLUMEN);

// La cabecera de un grupo en la lista (13g): su nombre, su media por músculo (si tiene más de uno) y
// su total en la columna de las series. El total es la suma de sus músculos, no las series que se
// hicieron: un ejercicio con dos músculos del mismo grupo suma a los dos.
function CabeceraGrupo({ zona, semanas }) {
  return (
    <h3 className={styles.grupo} aria-label={textoAccesibleGrupo(zona, semanas)}>
      <span className={styles.grupoNombre}>{zona.zona}</span>
      <span className={styles.grupoMedia}>
        {zona.filas.length > 1 && (
          <>
            media <b>{formatSeries(zona.media)}</b>
          </>
        )}
      </span>
      <span className={styles.grupoTotal}>{formatSeries(zona.total)}</span>
      <span className={styles.grupoUnidad}>total</span>
    </h3>
  );
}

function FilaMusculo({ musculo, semanas, abierto, onTocar }) {
  const estado = estadoVolumen(musculo.series);
  return (
    <button
      type="button"
      className={`${styles.musculo} ${styles[estado]} ${abierto ? styles.abierto : ''}`}
      onClick={onTocar}
      aria-expanded={abierto}
      aria-label={textoAccesibleMusculo(musculo.nombre, musculo.series, semanas)}
    >
      <span className={styles.nombre}>{musculo.nombre}</span>
      {/* Las guías de 10 y 20 ocupan todo el alto de la fila: de fila en fila se leen como dos
          líneas continuas, y la barra se ve dentro, fuera o pasada de la franja. */}
      <span className={styles.celdaPista} aria-hidden="true">
        <span className={styles.guias} style={{ left: INICIO_BANDA, width: ANCHO_BANDA }} />
        <span className={styles.pista}>
          {/* Por encima de la referencia, verde hasta 20 y lo que sobra en blanco (opción A del 13g). */}
          <span className={styles.relleno} style={{ width: pct(fraccionBarra(Math.min(musculo.series, BANDA_VOLUMEN.max))) }} />
          {estado === 'sobre' && (
            <span className={styles.exceso} style={{ left: FIN_BANDA, width: pct(fraccionBarra(musculo.series) - fraccionBarra(BANDA_VOLUMEN.max)) }} />
          )}
        </span>
      </span>
      <span className={styles.valor}>{formatSeries(musculo.series)}</span>
      <span className={styles.diferencia}>{diferenciaReferencia(musculo.series)}</span>
    </button>
  );
}

function DetalleMusculo({ musculo, nombre, semanas, periodo, conPerfil }) {
  const max = Math.max(ESCALA_VOLUMEN, ...musculo.tendencia);
  const estado = estadoVolumen(musculo.series);
  const perfiles = conPerfil && musculo.series > 0 ? textoPerfilesMusculo(musculo.perfiles) : '';
  // Las semanas del periodo, resaltadas: las últimas `periodo.semanas` de la tendencia.
  const primeraDelPeriodo = semanas.length - periodo.semanas;
  return (
    <div className={styles.detalle}>
      <div className={styles.detalleTitulo}>
        <b>{nombre}</b>
        <span className={estado === 'en' ? styles.estadoEn : styles.estadoOtro}>{textoEstadoConDiferencia(musculo.series)}</span>
      </div>
      {periodo.semanas === 1 && musculo.dias > 0 && <p className={styles.dias}>{textoDias(musculo.dias)}</p>}
      <div
        className={`${styles.barras} ${semanas.length > 26 ? styles.barrasFinas : semanas.length > 12 ? styles.barrasMedias : ''}`}
        role="img"
        aria-label={`Series de ${nombre} en las últimas ${semanas.length} semanas: ${musculo.tendencia.map(formatSeries).join(', ')}`}
      >
        <span
          className={styles.bandaH}
          style={{ bottom: `${(BANDA_VOLUMEN.min / max) * 100}%`, height: `${((BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) / max) * 100}%` }}
        />
        {musculo.tendencia.map((n, i) => (
          <span key={semanas[i]} className={`${styles.columnaBarra} ${i >= primeraDelPeriodo ? styles.columnaActual : ''}`}>
            <i style={{ height: `${(n / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className={styles.fechasBarras}>
        <span>{textoLunes(semanas[0])}</span>
        <span>{textoLunes(semanas.at(-1))}</span>
      </div>

      <h4 className={styles.subtitulo}>{periodo.semanas === 1 ? 'Qué suma esa semana' : 'Qué suma (media semanal)'}</h4>
      {musculo.ejercicios.length === 0 ? (
        <p className={styles.vacio}>Ningún ejercicio en este periodo.</p>
      ) : (
        <ul className={styles.ejercicios}>
          {musculo.ejercicios.map((e) => (
            <li key={e.exerciseId}>
              <span>
                {e.nombre}
                <small>
                  {textoSeriesEjercicio(e.series, periodo.semanas)} · {e.factor === 1 ? 'primario' : 'secundario'}
                </small>
              </span>
              <span className={styles.aporte}>{formatSeries(e.aporte)}</span>
            </li>
          ))}
        </ul>
      )}
      {perfiles && <p className={styles.perfilMusculo}>Perfil: {perfiles}</p>}
    </div>
  );
}

function Tonelaje({ filas, rango, error }) {
  const [todos, setTodos] = useState(false);
  const visibles = filas && (todos ? filas : filas.slice(0, TONELAJE_VISIBLES));
  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-tonelaje">
      <div className={styles.cabecera}>
        <h2 id="volumen-tonelaje" className={styles.etiqueta}>Tonelaje por ejercicio</h2>
        <span className={styles.dato}>{rango ? `Total · ${rango}` : 'La semana'}</span>
      </div>
      {error && <p className={styles.error}>No se ha podido cargar el tonelaje.</p>}
      {!error && !filas && (
        <ZonaCarga etiqueta="Cargando el tonelaje">
          {Array.from({ length: 4 }, (_, i) => (
            <Esqueleto key={i} alto="32px" />
          ))}
        </ZonaCarga>
      )}
      {filas && filas.length === 0 && <p className={styles.vacio}>Sin series en este periodo.</p>}
      {visibles && visibles.length > 0 && (
        <ul className={styles.tonelaje}>
          {visibles.map((f) => (
            <li key={f.exerciseId}>
              <span className={styles.tonelajeNombre}>{f.nombre}</span>
              <span className={styles.kg}>
                {f.kg.toLocaleString('es-ES')} <small>kg</small>
              </span>
              <span className={styles.barraTonelaje} aria-hidden="true">
                <i style={{ width: `${(f.kg / filas[0].kg) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {filas && filas.length > TONELAJE_VISIBLES && (
        <button type="button" className={styles.verMas} onClick={() => setTodos((t) => !t)}>
          {todos ? 'Ver menos' : `Ver los ${filas.length} ejercicios`}
        </button>
      )}
    </section>
  );
}
