import { useEffect, useId, useRef, useState } from 'react';
import MarcoWidget from '@/pages/Dashboard/widgets/MarcoWidget.jsx';
import Cargando from '@/pages/Dashboard/widgets/Cargando.jsx';
import { mediaPorSemana, mesesDeSemanas, textoSemana } from '@compartido/actividad.js';
import { formatDuracion } from '@compartido/formato.js';
import styles from '@/pages/Dashboard/widgets/Widget.module.css';

// Semanas que se muestran (el servidor manda más, para la Racha).
const SEMANAS = 12;
// Alto de la línea por tamaño. Sale de lo que cabe en el contenido del widget, con los meses
// debajo (4 + 12 px):
//   - M (una fila de 168 px): contenido de 84 px en escritorio (92 en el móvil) → 84 − 16 = 68.
//   - G (dos filas y el hueco): contenido de 276 → 276 − resumen (32 + 8 + 18) − 12 − 16 = 190.
// La revisión del 2026-12-07 los ponía a 100 y 208 y se salían por abajo del relleno.
const ALTO_LINEA = { M: 68, G: 190 };
// Relleno a los lados para que el primer y el último punto no se corten.
const MARGEN = 5;

const textoSesiones = (n) => (n === 1 ? 'sesión' : 'sesiones');

// La línea de las semanas: un punto por semana en el verde de los datos, con un relleno suave, la
// rejilla en 0, 2 y 4 sesiones y los meses en el eje. La elegida lleva el punto relleno y una guía
// vertical. Encima, una zona por semana para elegirla: botones de verdad, con su texto, para el
// teclado y el lector de pantalla. Mide su ancho (ResizeObserver): ocupa todo el que queda.
function LineaSemanas({ semanas, alto, elegida, onElegir }) {
  const idDegradado = useId();
  const marco = useRef(null);
  const [ancho, setAncho] = useState(0);

  useEffect(() => {
    if (!marco.current) return undefined;
    const observador = new ResizeObserver(([entrada]) => setAncho(entrada.contentRect.width));
    observador.observe(marco.current);
    return () => observador.disconnect();
  }, []);

  const n = semanas.length;
  const actual = n - 1;
  // La escala llega al menos a 4 sesiones: con pocas, una semana de 1 no llega arriba del todo.
  const max = Math.max(4, ...semanas.map((s) => s.sesiones));
  const x = (i) => (n === 1 ? ancho / 2 : MARGEN + (i * (ancho - 2 * MARGEN)) / (n - 1));
  const y = (v) => alto - 5 - (v / max) * (alto - 14);
  const trazo = semanas.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s.sesiones).toFixed(1)}`).join(' ');
  const meses = mesesDeSemanas(semanas);

  return (
    <div ref={marco} className={styles.lineaSemanas}>
      {ancho > 0 && (
        <>
          <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} className={styles.lineaSvg} aria-hidden="true">
            <defs>
              <linearGradient id={idDegradado} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--chart-gain)" stopOpacity={0.18} />
                <stop offset="1" stopColor="var(--chart-gain)" stopOpacity={0} />
              </linearGradient>
            </defs>
            {[0, 2, 4].map((v) => <line key={v} x1={0} x2={ancho} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" />)}
            <line x1={x(elegida)} x2={x(elegida)} y1={0} y2={alto} stroke="var(--color-border-strong)" strokeDasharray="2 3" />
            <path d={`${trazo} L${x(actual)} ${alto} L${x(0)} ${alto} Z`} fill={`url(#${idDegradado})`} />
            <path d={trazo} fill="none" stroke="var(--chart-gain)" strokeWidth={1.5} strokeLinejoin="round" />
            {semanas.map((s, i) => (
              <circle
                key={s.inicio}
                cx={x(i)}
                cy={y(s.sesiones)}
                r={i === elegida ? 4.5 : 2.5}
                fill={i === elegida ? 'var(--chart-gain)' : 'var(--surface-1)'}
                stroke="var(--chart-gain)"
                strokeWidth={1.5}
              />
            ))}
          </svg>
          <div className={styles.lineaZonas} style={{ height: alto }}>
            {semanas.map((s, i) => (
              <button
                key={s.inicio}
                type="button"
                className={styles.lineaZona}
                aria-label={`${textoSemana(s, i === actual)}: ${s.sesiones} ${textoSesiones(s.sesiones)}${s.segundos ? `, ${formatDuracion(s.segundos)}` : ''}`}
                aria-pressed={i === elegida}
                onMouseEnter={() => onElegir(i)}
                onFocus={() => onElegir(i)}
                onClick={() => onElegir(i)}
              />
            ))}
          </div>
          <div className={styles.lineaMeses} aria-hidden="true">
            {meses.map((m) => (
              <span
                key={m.indice}
                className={m.indice === elegida ? styles.lineaMesElegido : ''}
                style={{
                  left: x(m.indice),
                  // El primero, desde su punto; el de la última semana, hasta su punto: no se salen.
                  transform: m.indice === 0 ? 'none' : m.indice === actual ? 'translateX(-100%)' : 'translateX(-50%)',
                }}
              >
                {m.mes}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Frecuencia semanal (bloque 9d; revisión del 2026-12-07, "como la de Strava"). Arriba, la semana
// elegida: sus sesiones en la cifra y, en el pie, cuál es y su tiempo. Por defecto, esta semana.
// Debajo, la línea de las 12 últimas semanas: se elige pasando el ratón o tocando una semana; al
// salir, vuelve a esta semana. La media sigue en el dato de la cabecera.
//   - M: el resumen a la izquierda (132 px) y la línea a la derecha.
//   - G: el resumen arriba y la línea a todo el ancho.
// Ocupa todo el ancho que queda (excepción a "nada se estira", como la fila de la Racha).
// Props: tamano ("M" | "G"), actividad (null mientras carga), error.
export default function WidgetFrecuencia({ tamano, actividad, error, className = '' }) {
  const semanas = (actividad?.semanas ?? []).slice(-SEMANAS);
  const actual = semanas.length - 1;
  const [elegidaGuardada, setElegida] = useState(null);
  // null: esta semana (la última), aunque lleguen datos nuevos.
  const elegida = elegidaGuardada ?? actual;
  const medio = tamano !== 'G';

  let cuerpo;
  if (error) cuerpo = <p className={styles.error}>No se ha podido cargar.</p>;
  else if (!actividad) cuerpo = <Cargando que="la frecuencia" />;
  else if (semanas.length === 0) cuerpo = <p className={styles.pie}>Sin semanas todavía.</p>;
  else {
    const s = semanas[elegida];
    const esActual = elegida === actual;
    const tiempo = s.segundos ? formatDuracion(s.segundos) : 'sin sesiones';
    const resumen = (
      <div className={medio ? styles.frecuenciaResumenM : styles.frecuenciaResumen}>
        <span className={styles.cifra}>
          {s.sesiones}<span className={styles.unidad}>{textoSesiones(s.sesiones)}</span>
        </span>
        {medio ? (
          <>
            <span className={`${styles.pie} ${styles.unaLinea} ${esActual ? styles.frecuenciaActual : ''}`}>
              {textoSemana(s, esActual, true)}
            </span>
            <span className={`${styles.pie} ${styles.unaLinea} ${styles.pieSeguido}`}>{tiempo}</span>
          </>
        ) : (
          <span className={`${styles.pie} ${styles.unaLinea}`}>
            <span className={esActual ? styles.frecuenciaActual : ''}>{textoSemana(s, esActual)}</span>
            {s.segundos ? ` · ${tiempo}` : ''}
          </span>
        )}
      </div>
    );
    cuerpo = (
      // Al salir con el ratón, vuelve a esta semana. aria-live: al elegir con el teclado, el
      // resumen se anuncia (los botones ya dicen su semana; esto confirma la elección).
      <div className={medio ? styles.frecuenciaM : styles.frecuenciaG} onMouseLeave={() => setElegida(null)}>
        <div aria-live="polite">{resumen}</div>
        <LineaSemanas
          semanas={semanas}
          alto={ALTO_LINEA[medio ? 'M' : 'G']}
          elegida={elegida}
          onElegir={(i) => setElegida(i === actual ? null : i)}
        />
      </div>
    );
  }

  return (
    <MarcoWidget
      etiqueta="Frecuencia semanal"
      dato={actividad && `${mediaPorSemana(semanas).toLocaleString('es-ES')} por semana`}
      className={className}
    >
      {cuerpo}
    </MarcoWidget>
  );
}
