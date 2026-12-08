import { Fragment, useEffect, useState } from 'react';
import { getTonelaje, getVolumen } from '@/api/estadisticas.js';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import { desdeDeRango } from '@compartido/rangos.js';
import { etiquetaDe } from '@compartido/opciones.js';
import {
  BANDA_VOLUMEN,
  ESCALA_VOLUMEN,
  estadoVolumen,
  formatSeries,
  fraccionBarra,
  musculosEntrenados,
  musculosPorZona,
  repartoPerfiles,
  textoAccesibleMusculo,
  textoEstadoVolumen,
  textoFechasSemana,
  textoLunes,
  textoPerfilesMusculo,
  textoSemanaVolumen,
} from '@compartido/volumen.js';
import styles from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// La sección Volumen de Inicio (bloque 13d, tarjeta Volumen del design system). Orden fijo, no
// son widgets: series efectivas por músculo (con su semana), el detalle del músculo elegido,
// tonelaje por ejercicio y reparto por perfil. El cálculo lo hace el servidor; los textos, la
// banda y el estado, compartido/volumen.js (los mismos que en la app).
//   - En el móvil, el detalle se abre debajo de la fila del músculo; en escritorio (≥ 1024 px),
//     a la derecha de la lista, con el primero entrenado elegido al entrar.
// Props: rangos (los del catálogo del Dashboard, 1S … Total), conPerfil (la preferencia).

const TONELAJE_VISIBLES = 5;
const ANCHO_ESCRITORIO = '(min-width: 1024px)';

// ¿Escritorio? Cambia al girar o estrechar la ventana.
function useEscritorio() {
  const [es, setEs] = useState(() => window.matchMedia(ANCHO_ESCRITORIO).matches);
  useEffect(() => {
    const consulta = window.matchMedia(ANCHO_ESCRITORIO);
    const alCambiar = (e) => setEs(e.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return es;
}

export default function SeccionVolumen({ rangos, conPerfil }) {
  const escritorio = useEscritorio();
  const { opciones } = useOpcionesEjercicio();
  const [semana, setSemana] = useState(0);
  const [estado, setEstado] = useState({ datos: null, error: '' });
  // El músculo abierto (su valor), o null. En escritorio siempre hay uno.
  const [elegido, setElegido] = useState(null);

  useEffect(() => {
    let montado = true;
    setEstado((e) => ({ datos: e.datos, error: '' }));
    getVolumen(semana)
      .then((r) => montado && setEstado({ datos: r.data.volumen, error: '' }))
      .catch(() => montado && setEstado({ datos: null, error: 'No se ha podido cargar el volumen. Revisa la conexión.' }));
    return () => {
      montado = false;
    };
  }, [semana]);

  const datos = estado.datos;
  const musculoElegido =
    datos?.musculos.find((m) => m.musculo === elegido) ??
    (escritorio ? (datos?.musculos.find((m) => m.series > 0) ?? datos?.musculos[0]) : null);

  const zonas = datos && opciones ? musculosPorZona(datos.musculos, opciones.musculos) : null;
  const nombreDe = (valor) => zonas?.flatMap((z) => z.filas).find((f) => f.musculo === valor)?.nombre ?? valor;

  const detalle = musculoElegido && datos && (
    <DetalleMusculo musculo={musculoElegido} nombre={nombreDe(musculoElegido.musculo)} semanas={datos.semanas} conPerfil={conPerfil} />
  );

  const tarjetaMusculos = (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-musculos">
      <div className={styles.cabecera}>
        <h2 id="volumen-musculos" className={styles.etiqueta}>Series efectivas por músculo</h2>
        <span className={styles.dato}>Por semana</span>
      </div>

      <div className={styles.semana}>
        <button type="button" className={styles.flecha} onClick={() => setSemana((s) => s + 1)} aria-label="Semana anterior">
          <Icono nombre="atras" tam={16} />
        </button>
        <div className={styles.semanaTexto} aria-live="polite">
          <strong>{textoSemanaVolumen(semana)}</strong>
          {datos && <small>{textoFechasSemana(datos.semana.inicio, datos.semana.fin)}</small>}
        </div>
        <button type="button" className={styles.flecha} onClick={() => setSemana((s) => Math.max(0, s - 1))} disabled={semana === 0} aria-label="Semana siguiente">
          <Icono nombre="adelante" tam={16} />
        </button>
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
            <span><b>{datos.semana.series}</b> series</span>
            <span><b>{datos.semana.sesiones}</b> {datos.semana.sesiones === 1 ? 'sesión' : 'sesiones'}</span>
            <span><b>{musculosEntrenados(datos.musculos)}</b> de {datos.musculos.length} músculos</span>
          </p>
          <p className={styles.leyenda}>
            <i aria-hidden="true" />
            Referencia orientativa: {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max} series a la semana
          </p>

          {zonas.map((zona) => (
            <div key={zona.zona} className={styles.zona}>
              <h3 className={styles.zonaTitulo}>{zona.zona}</h3>
              {zona.filas.map((m) => {
                const abierto = musculoElegido?.musculo === m.musculo;
                return (
                  <Fragment key={m.musculo}>
                    <FilaMusculo
                      musculo={m}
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
                .map((g) => `${formatSeries(g.series)} ${g.series === 1 ? 'serie' : 'series'} de ${etiquetaDe(opciones.gruposMusculares, g.grupoMuscular)} (${g.ejercicios.join(', ')})`)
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
      {escritorio ? (
        <div className={styles.reticula}>
          {tarjetaMusculos}
          <section className={`${styles.tarjeta} ${styles.detalleFijo} glassCard`} aria-label="Detalle del músculo">
            <div className={styles.cabecera}>
              <span className={styles.etiqueta}>Músculo</span>
              <span className={styles.dato}>Últimas 12 semanas</span>
            </div>
            {detalle ?? <Esqueleto alto="200px" forma="bloque" />}
          </section>
        </div>
      ) : (
        tarjetaMusculos
      )}

      <div className={styles.reticulaMitades}>
        <Tonelaje rangos={rangos} />
        <Perfiles perfiles={datos?.perfiles} conPerfil={conPerfil} />
      </div>
    </div>
  );
}

function FilaMusculo({ musculo, abierto, onTocar }) {
  const estado = estadoVolumen(musculo.series);
  const ancho = `${(BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) / ESCALA_VOLUMEN * 100}%`;
  return (
    <button
      type="button"
      className={`${styles.musculo} ${styles[estado]} ${abierto ? styles.abierto : ''}`}
      onClick={onTocar}
      aria-expanded={abierto}
      aria-label={textoAccesibleMusculo(musculo.nombre, musculo.series, musculo.dias)}
    >
      <span className={styles.nombre}>{musculo.nombre}</span>
      <span className={styles.pista} aria-hidden="true">
        <span className={styles.banda} style={{ left: `${(BANDA_VOLUMEN.min / ESCALA_VOLUMEN) * 100}%`, width: ancho }} />
        <span className={styles.relleno} style={{ width: `${fraccionBarra(musculo.series) * 100}%` }} />
      </span>
      <span className={styles.valor}>{formatSeries(musculo.series)}</span>
      <span className={styles.dias}>{musculo.dias ? `${musculo.dias} d` : '—'}</span>
    </button>
  );
}

function DetalleMusculo({ musculo, nombre, semanas, conPerfil }) {
  const max = Math.max(ESCALA_VOLUMEN, ...musculo.tendencia);
  const estado = estadoVolumen(musculo.series);
  const perfiles = conPerfil && musculo.series > 0 ? textoPerfilesMusculo(musculo.perfiles) : '';
  return (
    <div className={styles.detalle}>
      <div className={styles.detalleTitulo}>
        <b>{nombre}</b>
        <span className={estado === 'en' ? styles.estadoEn : styles.estadoOtro}>{textoEstadoVolumen(musculo.series)}</span>
      </div>
      <div className={styles.barras} role="img" aria-label={`Series de ${nombre} en las últimas ${semanas.length} semanas: ${musculo.tendencia.map(formatSeries).join(', ')}`}>
        <span
          className={styles.bandaH}
          style={{ bottom: `${(BANDA_VOLUMEN.min / max) * 100}%`, height: `${((BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) / max) * 100}%` }}
        />
        {musculo.tendencia.map((n, i) => (
          <span key={semanas[i]} className={`${styles.columna} ${i === semanas.length - 1 ? styles.columnaActual : ''}`}>
            <i style={{ height: `${(n / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className={styles.fechasBarras}>
        <span>{textoLunes(semanas[0])}</span>
        <span>{textoLunes(semanas.at(-1))}</span>
      </div>

      <h4 className={styles.subtitulo}>Qué suma esta semana</h4>
      {musculo.ejercicios.length === 0 ? (
        <p className={styles.vacio}>Ningún ejercicio esta semana.</p>
      ) : (
        <ul className={styles.ejercicios}>
          {musculo.ejercicios.map((e) => (
            <li key={e.exerciseId}>
              <span>
                {e.nombre}
                <small>
                  {e.series} {e.series === 1 ? 'serie' : 'series'} · {e.factor === 1 ? 'primario' : 'secundario'}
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

function Tonelaje({ rangos }) {
  const [rango, setRango] = useState('1M');
  const [estado, setEstado] = useState({ filas: null, error: '' });
  const [todos, setTodos] = useState(false);

  useEffect(() => {
    let montado = true;
    setEstado({ filas: null, error: '' });
    getTonelaje(desdeDeRango(rango))
      .then((r) => montado && setEstado({ filas: r.data.tonelaje, error: '' }))
      .catch(() => montado && setEstado({ filas: null, error: 'No se ha podido cargar el tonelaje.' }));
    return () => {
      montado = false;
    };
  }, [rango]);

  const filas = estado.filas;
  const visibles = filas && (todos ? filas : filas.slice(0, TONELAJE_VISIBLES));
  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-tonelaje">
      <div className={styles.cabecera}>
        <h2 id="volumen-tonelaje" className={styles.etiqueta}>Tonelaje por ejercicio</h2>
        <span className={styles.dato}>kg × reps</span>
      </div>
      <div className={styles.rangos} role="group" aria-label="Rango">
        {(rangos ?? []).map((r) => (
          <button key={r.valor} type="button" className={`${styles.rango} ${rango === r.valor ? styles.rangoElegido : ''}`} aria-pressed={rango === r.valor} title={r.titulo} onClick={() => setRango(r.valor)}>
            {r.etiqueta}
          </button>
        ))}
      </div>
      {estado.error && <p className={styles.error}>{estado.error}</p>}
      {!estado.error && !filas && (
        <ZonaCarga etiqueta="Cargando el tonelaje">
          {Array.from({ length: 4 }, (_, i) => (
            <Esqueleto key={i} alto="32px" />
          ))}
        </ZonaCarga>
      )}
      {filas && filas.length === 0 && <p className={styles.vacio}>Sin series en este rango.</p>}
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

function Perfiles({ perfiles, conPerfil }) {
  const orden = perfiles ? Object.keys(perfiles) : [];
  const filas = repartoPerfiles(perfiles);
  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-perfiles">
      <div className={styles.cabecera}>
        <h2 id="volumen-perfiles" className={styles.etiqueta}>Reparto por perfil de resistencia</h2>
        <span className={styles.dato}>La semana</span>
      </div>
      {!conPerfil ? (
        <p className={styles.vacio}>Se ve si activas «Perfil de resistencia» en Perfil → Qué datos registrar.</p>
      ) : !perfiles ? (
        <Esqueleto alto="40px" />
      ) : filas.length === 0 ? (
        <p className={styles.vacio}>Sin series esta semana.</p>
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
