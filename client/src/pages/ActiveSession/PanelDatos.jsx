import { formatKg } from '@compartido/formato.js';
import { sentidoCambio, textoCambio } from '@compartido/fuerza.js';
import { textoAccesiblePanel, textoPesoPanel, textoResumenPanel } from '@compartido/panelDatos.js';
import { ESCALA_VOLUMEN, BANDA_VOLUMEN, formatSeries } from '@compartido/volumen.js';
import styles from '@/pages/ActiveSession/PanelDatos.module.css';

const IconChevron = () => (
  <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

// La línea de la tendencia, sin ejes: solo la forma (la escala la da el %).
const Chispa = ({ puntos }) => {
  const ancho = 140;
  const alto = 28;
  const valores = puntos.map((p) => p.valor);
  const min = Math.min(...valores);
  const rango = Math.max(...valores) - min || 1;
  const xy = valores.map((v, i) => [(i * ancho) / (valores.length - 1), alto - 3 - ((v - min) / rango) * (alto - 6)]);
  return (
    <svg className={styles.chispa} viewBox={`0 0 ${ancho} ${alto}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${xy.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`} />
    </svg>
  );
};

// La barra de la tarjeta Volumen: lo de antes de hoy, lo de hoy en verde claro y la banda 10–20.
const pct = (n) => `${(Math.min(Math.max(n, 0), ESCALA_VOLUMEN) / ESCALA_VOLUMEN) * 100}%`;
const Barra = ({ previas, hoy }) => (
  <span className={styles.barra} aria-hidden="true">
    <span className={styles.banda} style={{ left: pct(BANDA_VOLUMEN.min), width: pct(BANDA_VOLUMEN.max - BANDA_VOLUMEN.min) }} />
    <span className={styles.lleno} style={{ width: pct(previas) }} />
    <span className={styles.hoy} style={{ left: pct(previas), width: pct(hoy) }} />
  </span>
);

// Panel de datos de un ejercicio en la sesión en curso (13f, tarjeta PanelDatos): entre la cabecera
// y las series. Plegado, una línea con el récord y el peso que lo bate; abierto, las baldosas (en
// Lite, solo Récord y Para batirlo). Todo lo calcula compartido/panelDatos.js (panelDeEjercicio).
// Props: panel, lite, abierto, onAlternar, etiquetaMusculo(valor) → nombre.
export default function PanelDatos({ panel, lite, abierto, onAlternar, etiquetaMusculo }) {
  const { record, reps, mejorHoy, paraBatir, recordHoy, tendencia, volumen, sumaPesoCorporal } = panel;
  const sentido = tendencia ? sentidoCambio(tendencia.porcentaje) : 'igual';
  return (
    <div className={styles.panel}>
      <button type="button" className={styles.resumen} onClick={onAlternar} aria-expanded={abierto} aria-label={textoAccesiblePanel(panel)}>
        <span className={`${styles.texto} ${recordHoy ? styles.verde : ''}`}>{textoResumenPanel(panel)}</span>
        <IconChevron />
      </button>
      {abierto && (
        <div className={`${styles.rejilla} ${lite ? styles.dos : ''}`}>
          <div className={styles.dato}>
            <span className={styles.clave}>Récord · 1RM</span>
            {record === null ? (
              <>
                <span className={styles.valor}><small>—</small></span>
                <span className={styles.pie}>Hoy marcas la referencia</span>
              </>
            ) : (
              <>
                <span className={styles.valor}>{formatKg(record)} <small>kg</small></span>
                {mejorHoy !== null && reps && <span className={styles.pie}>Mejor a {reps}: {formatKg(mejorHoy)} × {reps}</span>}
              </>
            )}
          </div>

          {recordHoy ? (
            <div className={`${styles.dato} ${styles.batido}`}>
              <span className={styles.clave}>Récord hoy</span>
              <span className={styles.valor}>{formatKg(recordHoy.unaRM)} <small>kg</small></span>
              <span className={styles.pie}>{textoPesoPanel(recordHoy.peso, sumaPesoCorporal)} × {recordHoy.reps} · se confirma al guardar</span>
            </div>
          ) : (
            <div className={styles.dato}>
              <span className={styles.clave}>Para batirlo</span>
              {paraBatir ? (
                <>
                  <span className={styles.valor}>{textoPesoPanel(paraBatir.peso, sumaPesoCorporal)} <small>× {reps}</small></span>
                  <span className={styles.pie}>1RM {formatKg(paraBatir.unaRM)} kg</span>
                </>
              ) : (
                <>
                  <span className={styles.valor}><small>—</small></span>
                  <span className={styles.pie}>{record === null ? 'Desde la próxima vez' : 'Apunta una serie'}</span>
                </>
              )}
            </div>
          )}

          {!lite && (
            <div className={styles.dato}>
              <span className={styles.clave}>Tendencia</span>
              {tendencia ? (
                <>
                  <span className={`${styles.valor} ${sentido === 'sube' ? styles.sube : sentido === 'baja' ? styles.baja : ''}`}>{textoCambio(tendencia.porcentaje)}</span>
                  <Chispa puntos={tendencia.puntos} />
                </>
              ) : (
                <>
                  <span className={styles.valor}><small>—</small></span>
                  <span className={styles.pie}>Hace falta otra sesión</span>
                </>
              )}
            </div>
          )}

          {!lite && volumen.length > 0 && (
            <div className={styles.dato}>
              <span className={styles.clave}>Volumen semanal</span>
              {volumen.map(({ musculo, previas, hoy }) => (
                <span key={musculo} className={styles.musculo} aria-label={`${etiquetaMusculo(musculo)}: ${formatSeries(previas + hoy)} series esta semana`}>
                  <span className={styles.filaMusculo}>
                    <span className={styles.nombreMusculo}>{etiquetaMusculo(musculo)}</span>
                    <span className={styles.series}>{formatSeries(previas + hoy)}</span>
                  </span>
                  <Barra previas={previas} hoy={hoy} />
                </span>
              ))}
              <span className={styles.pie}>
                Series esta semana · <span className={styles.sinCortar}>{BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max}</span>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
