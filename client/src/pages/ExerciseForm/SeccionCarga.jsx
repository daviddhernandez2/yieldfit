import { Link } from 'react-router-dom';
import Interruptor from '@/components/Interruptor/Interruptor.jsx';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

const AYUDA_POR_LADO = 'Apuntas una mancuerna o un lado de la máquina. El volumen cuenta el doble; el 1RM sigue siendo por lado.';
const AYUDA_SUMA = 'Apuntas solo el lastre; el 1RM usa tu peso + lastre. Para dominadas, fondos y similares.';

// "Cómo se apunta el peso" (bloque 13b, D3). Pro: dos interruptores. Lite: los valores en texto.
//
// Cambiar "Suma tu peso corporal" en un ejercicio con historial recalcula, al guardar, el 1RM y los
// récords de sus sesiones (el servidor, en utils/pesoCorporal.js): el aviso dice cuántas. Sin
// ningún registro de peso, el 1RM de esas sesiones queda vacío hasta que registres uno (D4; David,
// 2026-12-07): el aviso lo dice y lleva al perfil.
export default function SeccionCarga({ cargaPorLado, sumaPesoCorporal, sumaInicial, numSesiones, sinPeso, onChange, lite }) {
  if (lite) {
    return (
      <section className={`${styles.seccion} glassCard`} aria-labelledby="carga-titulo">
        <div className={styles.cabSeccion}><h2 id="carga-titulo" className={styles.tituloSeccion}>Cómo se apunta el peso</h2></div>
        <dl className={styles.fijos}>
          <div><dt>Peso por lado</dt><dd>{cargaPorLado ? 'Sí' : 'No'}</dd></div>
          <div><dt>Suma tu peso corporal</dt><dd>{sumaPesoCorporal ? 'Sí' : 'No'}</dd></div>
        </dl>
        <p className={styles.ayuda}>En Pro puedes cambiarlo.</p>
      </section>
    );
  }

  const cambiaSuma = sumaPesoCorporal !== sumaInicial;
  const sesiones = numSesiones === 1 ? 'su sesión' : `sus ${numSesiones.toLocaleString('es-ES')} sesiones`;
  return (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="carga-titulo">
      <div className={styles.cabSeccion}><h2 id="carga-titulo" className={styles.tituloSeccion}>Cómo se apunta el peso</h2></div>
      <div>
        <Interruptor titulo="Peso por lado" ayuda={AYUDA_POR_LADO} activo={cargaPorLado} onCambiar={(v) => onChange('cargaPorLado', v)} />
        <Interruptor titulo="Suma tu peso corporal" ayuda={AYUDA_SUMA} activo={sumaPesoCorporal} onCambiar={(v) => onChange('sumaPesoCorporal', v)} />
      </div>
      {(cambiaSuma && numSesiones > 0) || (sumaPesoCorporal && sinPeso) ? (
        <div className={styles.avisoCaja} role="note">
          {cambiaSuma && numSesiones > 0 && <p>Al guardar se recalculan el 1RM y los récords de {sesiones}.</p>}
          {sumaPesoCorporal && sinPeso && (
            <p>
              No tienes ningún registro de peso: hasta que registres uno, su 1RM queda vacío.{' '}
              <Link to="/profile" className={styles.enlaceVerde}>Registrar mi peso</Link>
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
