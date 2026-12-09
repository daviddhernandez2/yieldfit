import { Fragment, useEffect, useState } from 'react';
import { getVolumen } from '@/api/estadisticas.js';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import useEscritorio from '@/hooks/useEscritorio.js';
import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import FiltroLugar, { SoloEn } from '@/pages/Dashboard/FiltroLugar.jsx';
import { etiquetaDe } from '@compartido/opciones.js';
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
  repartoPerfiles,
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
// son widgets: series efectivas por músculo, el detalle del músculo elegido, tonelaje por
// ejercicio y reparto por perfil. El cálculo lo hace el servidor; los textos, la banda y el
// estado, compartido/volumen.js (los mismos que en la app).
//   - Un PERIODO para las tres tarjetas, arriba: una semana (con flechas) o la media semanal de
//     las 4, 13, 26 o 52 semanas completas anteriores. Una sola petición trae todo.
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
  const [estado, setEstado] = useState({ datos: null, error: '' });
  // El músculo abierto (su valor), o null. En escritorio siempre hay uno.
  const [elegido, setElegido] = useState(null);
  const lugar = filtroLugar?.valor ?? null;

  useEffect(() => {
    let montado = true;
    // Los datos anteriores se quedan mientras llegan los nuevos (no parpadea al cambiar).
    setEstado((e) => ({ datos: e.datos, error: '' }));
    getVolumen(semanas, semanas === 1 ? semana : 0, lugar)
      .then((r) => montado && setEstado({ datos: r.data.volumen, error: '' }))
      .catch(() => montado && setEstado({ datos: null, error: 'No se ha podido cargar el volumen. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [semanas, semana, lugar]);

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
            Referencia orientativa: {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max} series a la semana
          </p>
          <Escala />

          {zonas.map((zona) => (
            <div key={zona.zona} className={styles.zona}>
              <h3 className={styles.zonaTitulo}>{zona.zona}</h3>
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

  return (
    <div className={styles.seccion}>
      <Periodo
        semanas={semanas}
        semana={semana}
        periodo={datos?.periodo}
        onSemanas={(n) => {
          setSemanas(n);
          setSemana(0);
        }}
        onSemana={setSemana}
        soloEn={<SoloEn filtro={filtroLugar} />}
      />
      <FiltroLugar filtro={filtroLugar} />

      {escritorio ? (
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
      ) : (
        tarjetaMusculos
      )}

      <div className={styles.reticulaMitades}>
        <Tonelaje filas={datos?.tonelaje} rango={rango} error={estado.error} />
        <Perfiles perfiles={datos?.perfiles} rango={rango} semanas={datos?.periodo.semanas} conPerfil={conPerfil} />
      </div>
    </div>
  );
}

// El periodo de la sección: los botones (Semana · 4S · 3M · 6M · 1A) y, debajo, las flechas de la
// semana o la línea de la media con sus fechas.
function Periodo({ semanas, semana, periodo, onSemanas, onSemana, soloEn }) {
  return (
    <div className={styles.periodo}>
      <div className={styles.rangos} role="group" aria-label="Periodo">
        {PERIODOS_VOLUMEN.map((p) => (
          <button
            key={p.semanas}
            type="button"
            className={`${styles.rango} ${semanas === p.semanas ? styles.rangoElegido : ''}`}
            aria-pressed={semanas === p.semanas}
            title={p.titulo}
            onClick={() => onSemanas(p.semanas)}
          >
            {p.etiqueta}
          </button>
        ))}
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
          <span className={styles.relleno} style={{ width: pct(fraccionBarra(musculo.series)) }} />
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

// Colores del reparto: el verde de datos cada vez más tenue (opacidad, no colores sueltos) y gris
// para "sin clasificar" (sin rojo: no es una pérdida). Por posición en la lista del servidor.
const OPACIDADES = [1, 0.6, 0.35, 0.18];
const tonoDe = (perfil, i) =>
  perfil === 'sinClasificar' ? { background: 'var(--color-border-strong)' } : { background: 'var(--color-accent)', opacity: OPACIDADES[i % OPACIDADES.length] };

function Perfiles({ perfiles, rango, semanas, conPerfil }) {
  const orden = perfiles ? Object.keys(perfiles) : [];
  const filas = repartoPerfiles(perfiles);
  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-perfiles">
      <div className={styles.cabecera}>
        <h2 id="volumen-perfiles" className={styles.etiqueta}>Reparto por perfil de resistencia</h2>
        <span className={styles.dato}>{rango ? `${semanas} semanas` : 'La semana'}</span>
      </div>
      {!conPerfil ? (
        <p className={styles.vacio}>Se ve si activas «Perfil de resistencia» en Perfil → Qué datos registrar.</p>
      ) : !perfiles ? (
        <Esqueleto alto="40px" />
      ) : filas.length === 0 ? (
        <p className={styles.vacio}>Sin series en este periodo.</p>
      ) : (
        <>
          <div className={styles.apilada} role="img" aria-label={filas.map((f) => `${f.nombre} ${f.porcentaje} %`).join(', ')}>
            {filas.map((f) => (
              <i key={f.perfil} style={{ width: `${f.porcentaje}%`, ...tonoDe(f.perfil, orden.indexOf(f.perfil)) }} />
            ))}
          </div>
          <ul className={styles.leyendaPerfiles}>
            {filas.map((f) => (
              <li key={f.perfil}>
                <i style={tonoDe(f.perfil, orden.indexOf(f.perfil))} aria-hidden="true" />
                {f.nombre}
                <b>{f.porcentaje} %</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
