import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getFuerza, getFuerzaEjercicio } from '@/api/estadisticas.js';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import HojaPeriodo from '@/components/HojaPeriodo/HojaPeriodo.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import MarcaPR from '@/components/MarcaPR/MarcaPR.jsx';
import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import useEscritorio from '@/hooks/useEscritorio.js';
import GraficaFuerza from '@/pages/Dashboard/fuerza/GraficaFuerza.jsx';
import FiltroLugar, { SoloEn } from '@/pages/Dashboard/FiltroLugar.jsx';
import PastillaPersonalizado from '@/pages/Dashboard/PastillaPersonalizado.jsx';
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
// La tarjeta, su cabecera y el selector de periodo son los mismos que en Volumen: se reutilizan sus
// clases en vez de copiarlas.
import comun from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';
import styles from '@/pages/Dashboard/fuerza/SeccionFuerza.module.css';

// La sección Fuerza de Inicio (bloque 13e, tarjeta Fuerza del design system, revisión 1). Orden
// fijo, no son widgets. El cálculo lo hace el servidor (utils/fuerza.js); los textos, la base 100 y
// los periodos, compartido/fuerza.js (los mismos que en la app).
//   - Un PERIODO para toda la sección (1M · 3M · 6M · 1A · Total, y Personalizado con sus dos días,
//     bloque 20). La lista y el detalle se piden con el mismo `desde` y `hasta`.
//   - Móvil: la lista para elegir y, al tocar, el ejercicio en su propia vista con "‹ Ejercicios";
//     su nombre abre una hoja para cambiar de ejercicio sin volver.
//   - Escritorio (≥ 1024 px): manda la gráfica del ejercicio elegido (8 de 12 columnas) y la lista
//     queda a su derecha; debajo, el resto del detalle y Comparar.
// Props: esfuerzo (la preferencia: 'no', 'rpe' o 'rir') y filtroLugar (bloque 19, como en
// Volumen). Con un lugar, la lista y el detalle cuentan solo sus sesiones; "Tu récord" y "Te
// falta" siguen siendo los de todos los lugares (el servidor no filtra los récords).

const VISIBLES = 7;
const CHIPS_COMPARAR = 8;
const COLORES = ['var(--chart-series-1)', 'var(--chart-series-2)', 'var(--chart-series-3)', 'var(--chart-series-4)'];
const kg = (n) => `${formatKg(Math.round(n * 10) / 10)} kg`;

export default function SeccionFuerza({ esfuerzo, filtroLugar }) {
  const escritorio = useEscritorio();
  const [periodo, setPeriodo] = useState(PERIODO_FUERZA_POR_DEFECTO);
  // Los dos días de Personalizado ({ desde, hasta }), o null; y si su hoja está abierta.
  const [dias, setDias] = useState(null);
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  // Los límites del periodo se calculan una vez por periodo (con el reloj del dispositivo, como los
  // grupos): si cambiaran en cada render, las peticiones se repetirían sin parar.
  const { desde, hasta } = useMemo(() => limitesDeRango(periodo, dias ?? {}), [periodo, dias]);
  const lugar = filtroLugar?.valor ?? null;
  const [lista, setLista] = useState({ datos: null, error: '' });
  // El ejercicio abierto (su id), o null. En escritorio, sin elegir, el primero de la lista.
  const [elegido, setElegido] = useState(null);
  const [detalle, setDetalle] = useState({ datos: null, error: '', id: null });
  const [hoja, setHoja] = useState(false);
  const arriba = useRef(null);

  useEffect(() => {
    let montado = true;
    setLista((l) => ({ datos: l.datos, error: '' }));
    getFuerza({ desde, hasta }, lugar)
      .then((r) => montado && setLista({ datos: r.data.fuerza, error: '' }))
      .catch(() => montado && setLista({ datos: null, error: 'No se han podido cargar tus ejercicios. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [desde, hasta, lugar]);

  const ejercicios = lista.datos;
  const idAbierto = elegido ?? (escritorio ? ejercicios?.[0]?.exerciseId ?? null : null);
  const resumen = ejercicios?.find((e) => e.exerciseId === idAbierto) ?? null;

  useEffect(() => {
    if (!idAbierto) return undefined;
    let montado = true;
    setDetalle((d) => ({ datos: d.id === idAbierto ? d.datos : null, error: '', id: idAbierto }));
    getFuerzaEjercicio(idAbierto, { desde, hasta }, lugar)
      .then((r) => montado && setDetalle({ datos: r.data.fuerza, error: '', id: idAbierto }))
      .catch(() => montado && setDetalle({ datos: null, error: 'No se ha podido cargar este ejercicio.', id: idAbierto }));
    return () => {
      montado = false;
    };
  }, [idAbierto, desde, hasta, lugar]);

  // Al abrir un ejercicio en el móvil, la vista empieza arriba (si no, se abriría a media página).
  const abrir = (id) => {
    setElegido(id);
    setHoja(false);
    if (!escritorio) arriba.current?.scrollIntoView({ block: 'start' });
  };

  const datosDetalle = detalle.id === idAbierto ? detalle.datos : null;
  // La hoja abre con los días del periodo que se ve (en Total, desde la primera sesión de la lista).
  const primera = primeraDeLista(ejercicios);
  const inicialHoja = periodo === PERSONALIZADO ? dias : diasDePeriodo(periodo, new Date(), primera ? hoyLocal(new Date(primera)) : null);
  const periodoBarra = (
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
      {hojaPeriodo && (
        <HojaPeriodo
          inicial={inicialHoja}
          onCerrar={() => setHojaPeriodo(false)}
          onAplicar={(elegidos) => {
            setDias(elegidos);
            setPeriodo(PERSONALIZADO);
            setHojaPeriodo(false);
          }}
        />
      )}
    </>
  );

  if (lista.error) {
    return (
      <div className={comun.seccion}>
        {periodoBarra}
        <p className={comun.error}>{lista.error}</p>
      </div>
    );
  }

  if (ejercicios && ejercicios.length === 0) {
    return (
      <div className={comun.seccion}>
        {periodoBarra}
        <section className={`${comun.tarjeta} glassCard`}>
          <p className={styles.vacio}>Sin sesiones de fuerza en este periodo{lugar ? ' en este lugar' : ''}.</p>
        </section>
      </div>
    );
  }

  const detalleTarjetas = resumen && (
    <>
      <Records datos={datosDetalle} />
      <Intensidad datos={datosDetalle} />
      <Relativa datos={datosDetalle} />
      <Esfuerzo datos={datosDetalle} modo={esfuerzo} />
    </>
  );

  // --- Escritorio ---
  if (escritorio) {
    return (
      <div className={comun.seccion} ref={arriba}>
        {periodoBarra}
        <div className={styles.principal}>
          <Principal resumen={resumen} datos={datosDetalle} error={detalle.error} alto={320} />
          <Lista ejercicios={ejercicios} elegido={idAbierto} onElegir={abrir} titulo="Elige un ejercicio" />
        </div>
        {resumen && (
          <>
            <div className={styles.tres}>
              <Records datos={datosDetalle} />
              <Intensidad datos={datosDetalle} />
              <Relativa datos={datosDetalle} />
            </div>
            <div className={esfuerzo === 'no' ? undefined : styles.dos}>
              <Esfuerzo datos={datosDetalle} modo={esfuerzo} />
            </div>
          </>
        )}
        {ejercicios && <Comparar ejercicios={ejercicios} />}
      </div>
    );
  }

  // --- Móvil: la lista o el ejercicio abierto ---
  return (
    <div className={comun.seccion} ref={arriba}>
      {periodoBarra}
      {resumen ? (
        <>
          <button type="button" className={styles.volver} onClick={() => setElegido(null)}>
            <Icono nombre="atras" tam={16} />
            Ejercicios
          </button>
          <Principal resumen={resumen} datos={datosDetalle} error={detalle.error} alto={180} onCambiar={() => setHoja(true)} />
          {detalleTarjetas}
          {hoja && <HojaEjercicios ejercicios={ejercicios} elegido={idAbierto} onElegir={abrir} onCerrar={() => setHoja(false)} />}
        </>
      ) : (
        <>
          <Lista ejercicios={ejercicios} elegido={null} onElegir={abrir} titulo="Ejercicios de fuerza" />
          {ejercicios && <Comparar ejercicios={ejercicios} />}
        </>
      )}
    </div>
  );
}

// La primera sesión que hay en la lista (en ms), o null.
const primeraDeLista = (ejercicios) => (ejercicios?.length ? Math.min(...ejercicios.map((e) => new Date(e.puntos[0].fecha).getTime())) : null);

// El periodo, arriba: los botones y las fechas que abarca. En Total, desde la primera sesión del
// periodo que haya en la lista; en Personalizado, sus dos días y "Cambiar", que reabre la hoja.
function Periodo({ periodo, onPeriodo, onPersonalizado, desde, dias, primera, soloEn }) {
  const texto = dias ? (
    <>
      <b>{textoDias(dias.desde, dias.hasta)}</b>
      <button type="button" className={comun.cambiar} onClick={onPersonalizado}>
        Cambiar
      </button>
    </>
  ) : desde ? (
    `${textoFechaCorta(desde)} – ${textoFechaCorta(new Date())}`
  ) : primera ? (
    `Desde el ${textoFechaCorta(primera)}`
  ) : (
    ''
  );
  return (
    <div className={styles.periodo}>
      <div className={comun.rangos} role="group" aria-label="Periodo">
        {PERIODOS_FUERZA.map((p) => (
          <button
            key={p.valor}
            type="button"
            className={`${comun.rango} ${periodo === p.valor ? comun.rangoElegido : ''}`}
            aria-pressed={periodo === p.valor}
            title={p.titulo}
            onClick={() => onPeriodo(p.valor)}
          >
            {p.etiqueta}
          </button>
        ))}
        <PastillaPersonalizado elegida={periodo === PERSONALIZADO} onTocar={onPersonalizado} />
      </div>
      <span className={comun.textoPeriodo} aria-live="polite">
        {texto}
        {soloEn}
      </span>
    </div>
  );
}

// El cambio del periodo en una píldora: verde si sube, rojo si baja (es rendimiento), gris si no.
function Cambio({ valor }) {
  return <span className={`${styles.cambio} ${styles[sentidoCambio(valor)]}`}>{textoCambio(valor)}</span>;
}

// Una fila para elegir: el ejercicio, cómo va respecto a su récord, el 1RM y el cambio del periodo.
function Fila({ e, elegido, onTocar }) {
  return (
    <button
      type="button"
      className={`${styles.fila} ${elegido ? styles.filaElegida : ''}`}
      onClick={onTocar}
      aria-current={elegido || undefined}
      aria-label={textoAccesibleFuerza(e)}
    >
      <Miniatura id={elegirPictograma({ presetId: e.presetId, grupoMuscular: e.grupoMuscular })} tam={32} />
      <span className={styles.filaTexto}>
        <span className={styles.filaNombre}>{e.nombre}</span>
        <span className={styles.filaRecord}>
          {e.enRecord && <MarcaPR etiqueta="En su récord" />}
          {textoRecord(e)}
        </span>
      </span>
      <span className={styles.filaCifras}>
        <span className={styles.kg}>
          {formatKg(Math.round(e.actual * 10) / 10)}
          <small> kg</small>
        </span>
        <Cambio valor={e.cambio} />
      </span>
    </button>
  );
}

function Lista({ ejercicios, elegido, onElegir, titulo }) {
  const [todos, setTodos] = useState(false);
  const visibles = todos ? ejercicios : ejercicios?.slice(0, VISIBLES);
  return (
    <section className={`${comun.tarjeta} glassCard`} aria-labelledby="fuerza-lista">
      <div className={comun.cabecera}>
        <h2 id="fuerza-lista" className={comun.etiqueta}>
          {titulo}
        </h2>
        <span className={comun.dato}>los más entrenados</span>
      </div>
      {!ejercicios ? (
        <ZonaCarga etiqueta="Cargando tus ejercicios">
          {Array.from({ length: 6 }, (_, i) => (
            <Esqueleto key={i} alto="48px" />
          ))}
        </ZonaCarga>
      ) : (
        <>
          <div className={styles.columnas} aria-hidden="true">
            <span>Ejercicio</span>
            <span>1RM · periodo</span>
          </div>
          <div>
            {visibles.map((e) => (
              <Fila key={e.exerciseId} e={e} elegido={e.exerciseId === elegido} onTocar={() => onElegir(e.exerciseId)} />
            ))}
          </div>
          {ejercicios.length > VISIBLES && (
            <button type="button" className={comun.verMas} onClick={() => setTodos(!todos)}>
              {todos ? 'Ver menos' : `Ver los ${ejercicios.length} ejercicios`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

// La tarjeta principal: el ejercicio elegido, su 1RM y la gráfica grande. El nombre y las cifras
// salen de la lista (se ven al momento); la gráfica, del detalle, cuando llega.
function Principal({ resumen, datos, error, alto, onCambiar }) {
  if (!resumen) {
    return (
      <section className={`${comun.tarjeta} glassCard`}>
        <Esqueleto alto={`${alto + 120}px`} forma="bloque" />
      </section>
    );
  }
  const falta = textoTeFalta(resumen);
  const titulo = onCambiar ? (
    <button type="button" className={styles.elegir} onClick={onCambiar} aria-label={`${resumen.nombre}. Cambiar de ejercicio`}>
      <span>{resumen.nombre}</span>
      {/* "adelante" girado: el design system no tiene un chevron hacia abajo y "abajo" es la flecha de bajar. */}
      <span className={styles.chevron}>
        <Icono nombre="adelante" tam={16} />
      </span>
    </button>
  ) : (
    <h2 className={styles.titulo}>{resumen.nombre}</h2>
  );
  return (
    <section className={`${comun.tarjeta} glassCard`} aria-label={`1RM de ${resumen.nombre}`}>
      {titulo}
      <p className={styles.cifra}>
        {formatKg(Math.round(resumen.actual * 10) / 10)}
        <small>kg</small>
      </p>
      <p className={styles.pieCifra}>
        1RM estimado <Cambio valor={resumen.cambio} />
        <span className={styles[sentidoCambio(resumen.kgMes)]}>{textoKgMes(resumen.kgMes)}</span>
      </p>

      <div className={styles.grafica}>
        {error && <p className={comun.error}>{error}</p>}
        {!error && !datos && <Esqueleto alto={`${alto}px`} forma="bloque" />}
        {datos && (
          <>
            <GraficaFuerza
              alto={alto}
              series={[
                { id: 'unaRM', nombre: '1RM', puntos: datos.puntos, color: 'var(--chart-gain)', area: true, conPuntos: datos.puntos.length <= 60 },
                { id: 'tendencia', nombre: 'Tendencia', puntos: datos.recta, color: 'var(--color-text-muted)', discontinua: true },
              ]}
              referencias={[{ valor: datos.record, texto: `Récord ${formatKg(Math.round(datos.record * 10) / 10)}`, posicion: 'insideTopLeft' }]}
              formatoValor={(v) => kg(v)}
            />
            <ul className={styles.leyenda}>
              <li>
                <i style={{ borderColor: 'var(--chart-gain)' }} />
                1RM de cada sesión
              </li>
              <li>
                <i className={styles.discontinua} style={{ borderColor: 'var(--color-text-muted)' }} />
                Tendencia
              </li>
              <li>
                <i className={styles.discontinua} style={{ borderColor: 'var(--color-border-strong)' }} />
                Tu récord
              </li>
            </ul>
          </>
        )}
      </div>

      <dl className={styles.datos}>
        <div>
          <dt>Tu récord</dt>
          <dd>{kg(resumen.record)}</dd>
          <dd className={styles.datoPie}>{resumen.fechaRecord ? textoFechaCorta(resumen.fechaRecord) : '—'}</dd>
        </div>
        <div>
          <dt>Te falta</dt>
          <dd className={falta.valor === 'Nada' ? styles.sube : undefined}>{falta.valor}</dd>
          <dd className={styles.datoPie}>{falta.detalle}</dd>
        </div>
        <div>
          <dt>Sesiones</dt>
          <dd>{resumen.sesiones}</dd>
          <dd className={styles.datoPie}>en el periodo</dd>
        </div>
      </dl>
    </section>
  );
}

// Tarjeta con la anatomía de los widgets (etiqueta en pastilla y dato a la derecha).
function Tarjeta({ etiqueta, dato, children }) {
  return (
    <section className={`${comun.tarjeta} glassCard`} aria-label={etiqueta}>
      <div className={comun.cabecera}>
        <h3 className={comun.etiqueta}>{etiqueta}</h3>
        {dato && <span className={comun.dato}>{dato}</span>}
      </div>
      {children}
    </section>
  );
}
const Cargando = () => <Esqueleto alto="160px" forma="bloque" />;

function Records({ datos }) {
  return (
    <Tarjeta etiqueta="Récords por repeticiones" dato="histórico">
      {!datos ? (
        <Cargando />
      ) : (
        <>
          <ul className={styles.records}>
            {datos.recordsPorReps.map((r) => (
              <li key={r.reps}>
                <span className={styles.recordsReps}>
                  {r.reps} {r.reps === 1 ? 'rep' : 'reps'}
                </span>
                <span className={styles.recordsPeso}>{r.peso === null ? '—' : kg(r.peso)}</span>
                <span className={styles.recordsFecha}>{r.fecha ? textoFechaCorta(r.fecha) : ''}</span>
              </li>
            ))}
          </ul>
          <p className={styles.explica}>El mayor peso levantado con al menos esas repeticiones, sin calentamientos.</p>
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
          <ul className={styles.zonas}>
            {datos.intensidad.zonas.map((z) => (
              <li key={z.etiqueta} aria-label={`${z.etiqueta}: ${z.series} series, ${formatKg(z.porcentaje)} %`}>
                <span className={styles.zonaNombre}>{z.etiqueta}</span>
                <span className={styles.zonaPista}>
                  <i style={{ width: `${(z.porcentaje / mayor) * 100}%` }} />
                </span>
                <span className={styles.zonaValor}>{Math.round(z.porcentaje)} %</span>
              </li>
            ))}
          </ul>
          <p className={styles.explica}>Cada serie efectiva del periodo, en % del mejor 1RM que tenías ese día.</p>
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
          <p className={styles.cifraPequena}>
            {formatKg(datos.relativa.at(-1).valor)} ×<small> tu peso</small>
          </p>
          <GraficaFuerza
            alto={72}
            series={[{ id: 'relativa', nombre: 'Fuerza relativa', puntos: datos.relativa, color: 'var(--chart-neutral)' }]}
            formatoValor={(v) => `${formatKg(v)} ×`}
          />
        </>
      ) : (
        <p className={styles.explica}>Registra tu peso en Perfil para verla.</p>
      )}
    </Tarjeta>
  );
}

// El esfuerzo: la gráfica en la unidad del usuario (RPE o RIR) y el 1RM con el RPE en base 100 (siempre
// RPE: el RIR puede valer 0 y no se puede dividir entre 0). Sin esfuerzo por serie, un texto.
function Esfuerzo({ datos, modo }) {
  if (modo === 'no') {
    return (
      <Tarjeta etiqueta="Esfuerzo">
        <p className={styles.explica}>Elige RPE o RIR en Perfil → Entrenamiento para comparar el 1RM con tu esfuerzo.</p>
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
        <p className={styles.explica}>Aún no has apuntado el {unidad} de este ejercicio en este periodo.</p>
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
        <p className={styles.cifraPequena}>
          {formatKg(puntos.at(-1).valor)}
          <small> {unidad} en la última sesión</small>
        </p>
        <GraficaFuerza
          alto={96}
          dominio={dominio}
          series={[{ id: 'esfuerzo', nombre: unidad, puntos, color: 'var(--chart-neutral)', conPuntos: puntos.length <= 60 }]}
          formatoValor={(v) => `${unidad} ${formatKg(v)}`}
        />
      </Tarjeta>
      <Tarjeta etiqueta="1RM y esfuerzo" dato="base 100">
        <div className={styles.grafica}>
          <GraficaFuerza
            alto={120}
            series={[
              { id: 'unaRM', nombre: '1RM', puntos: b1, color: 'var(--chart-gain)' },
              { id: 'rpe', nombre: 'RPE', puntos: b2, color: 'var(--chart-neutral)' },
            ]}
            referencias={[{ valor: 100, texto: '100' }]}
            formatoValor={(v) => formatKg(Math.round(v * 10) / 10)}
          />
        </div>
        <ul className={styles.leyenda}>
          <li>
            <i style={{ borderColor: 'var(--chart-gain)' }} />
            1RM <b>{formatKg(Math.round(b1.at(-1).valor * 10) / 10)}</b>
          </li>
          <li>
            <i style={{ borderColor: 'var(--chart-neutral)' }} />
            RPE <b>{formatKg(Math.round(b2.at(-1).valor * 10) / 10)}</b>
          </li>
        </ul>
        <p className={styles.explica}>Las dos empiezan en 100. Si el 1RM sube y el RPE baja, mueves más peso con menos esfuerzo.</p>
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
      <div className={styles.pastillas} role="group" aria-label="Ejercicios que se comparan">
        {pastillas.map((e) => {
          const i = ids.indexOf(e.exerciseId);
          return (
            <button
              key={e.exerciseId}
              type="button"
              className={`${styles.pastilla} ${i >= 0 ? styles.pastillaElegida : ''}`}
              aria-pressed={i >= 0}
              disabled={i < 0 && ids.length >= MAX_COMPARAR}
              onClick={() => alternar(e.exerciseId)}
            >
              {i >= 0 && <i style={{ background: COLORES[i] }} />}
              {e.nombre}
            </button>
          );
        })}
      </div>
      {series.length > 0 ? (
        <>
          <div className={styles.grafica}>
            <GraficaFuerza alto={160} series={series} referencias={[{ valor: 100, texto: '100' }]} formatoValor={(v) => formatKg(Math.round(v * 10) / 10)} />
          </div>
          <ul className={styles.leyenda}>
            {series.map((s) => (
              <li key={s.id}>
                <i style={{ borderColor: s.color }} />
                {s.nombre} <b>{s.puntos.length ? formatKg(Math.round(s.puntos.at(-1).valor * 10) / 10) : '—'}</b>
              </li>
            ))}
          </ul>
          <p className={styles.explica}>Cada ejercicio empieza en 100 el primer día del periodo, como al comparar valores en bolsa: 106 es un 6 % más.</p>
        </>
      ) : (
        <p className={styles.explica}>Elige hasta {MAX_COMPARAR} ejercicios para compararlos.</p>
      )}
    </Tarjeta>
  );
}

// La hoja para cambiar de ejercicio sin volver a la lista (móvil). En un portal, encima de todo, como
// el catálogo de widgets. Escape o tocar fuera la cierran.
function HojaEjercicios({ ejercicios, elegido, onElegir, onCerrar }) {
  const titulo = useRef(null);
  useEffect(() => {
    titulo.current?.focus();
    const alPulsar = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onCerrar]);
  return createPortal(
    <div className={styles.velo} onClick={onCerrar}>
      <div className={styles.hoja} role="dialog" aria-modal="true" aria-labelledby="fuerza-hoja" onClick={(e) => e.stopPropagation()}>
        <div className={styles.hojaCabecera}>
          <h2 id="fuerza-hoja" ref={titulo} tabIndex={-1} className={styles.hojaTitulo}>
            Cambiar de ejercicio
          </h2>
          <BotonIcono icono="cerrar" etiqueta="Cerrar" variante="sinFondo" onClick={onCerrar} />
        </div>
        <div className={styles.hojaLista}>
          {ejercicios.map((e) => (
            <Fila key={e.exerciseId} e={e} elegido={e.exerciseId === elegido} onTocar={() => onElegir(e.exerciseId)} />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
