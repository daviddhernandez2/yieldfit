import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import { formatHace, formatKg } from '@compartido/formato.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Cabecera del ejercicio (13b; design system, tarjeta Ejercicio, v3.1): la Miniatura de 48 con el
// título de la página y UNA línea gris con grupo, tipo y marca. Debajo, una tarjeta con sus dos
// cifras, cada una con su etiqueta en mayúsculas (metric-label) y la cifra en Geist de 32:
//   - Récord 1RM ("estimado"): solo en los de 1RM (el cardio no tiene). "—" hasta la primera
//     sesión con 1RM: `record1RM` no existe hasta entonces (models/Exercise.js).
//   - Sesiones, con "la última, hace 3 días" (el detalle manda `ultimaSesion`).
// El perfil de resistencia no va aquí: ya está en Ajustes (la v2 lo repetía).
// Las cifras son las guardadas, no las del formulario: cambiar "Suma tu peso corporal" no mueve el
// récord hasta que se guarda y el servidor recalcula.
export default function CabeceraEjercicio({ pictograma, nombre, subtitulo, tracking, record1RM, numSesiones, ultimaSesion }) {
  return (
    <>
      <div className={styles.hero}>
        <Miniatura id={pictograma} tam={48} />
        <div className={styles.heroTexto}>
          <h1 className={styles.heroNombre}>{nombre || 'Sin nombre'}</h1>
          <p className={styles.heroSubtitulo}>{subtitulo}</p>
        </div>
      </div>
      <section className={`${styles.seccion} glassCard`} aria-label="Cifras del ejercicio">
        <div className={styles.cifras}>
          {tracking === '1RM' && (
            <div className={styles.cifra}>
              <span className={styles.metrica}>Récord 1RM</span>
              <span className={styles.cifraValor}>
                {record1RM ? <>{formatKg(record1RM)}<small>kg</small></> : '—'}
              </span>
              <span className={styles.cifraPie}>{record1RM ? 'estimado' : 'sin récord todavía'}</span>
            </div>
          )}
          <div className={styles.cifra}>
            <span className={styles.metrica}>Sesiones</span>
            <span className={styles.cifraValor}>{numSesiones.toLocaleString('es-ES')}</span>
            <span className={styles.cifraPie}>{ultimaSesion ? `la última, ${formatHace(ultimaSesion)}` : 'ninguna todavía'}</span>
          </div>
        </div>
      </section>
    </>
  );
}
