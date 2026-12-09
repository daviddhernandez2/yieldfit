import Button from '@/components/Button/Button.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import { estadoPlan } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import styles from '@/components/Calendario/Planificador.module.css';

// El triángulo de los botones Empezar (el mismo que Rutinas y el widget de Inicio).
const IconPlay = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l12.5-7.5z" />
  </svg>
);

const ESTADO = { planificado: 'Planificado', nohecho: 'No hecho', hecho: 'Hecho' };

// Lo planificado de un día (bloque 8c, tarjeta Calendario), con lo que se puede hacer con cada plan:
// empezar (solo hoy), mover o quitar. Un plan ya hecho solo se ve. Va en el panel de escritorio y en
// la hoja del móvil; solo presenta, las acciones las hace quien lo usa.
//
// Props: dia, hoy ('AAAA-MM-DD'), planes (los de ese día), sesiones (las de ese día, para saber si
// un plan está hecho), ocupado (una acción en marcha: los botones se desactivan),
// onEmpezar(plan), onMover(plan), onQuitar(plan).
export default function DetalleDia({ dia, hoy, planes, sesiones, ocupado = false, onEmpezar, onMover, onQuitar }) {
  return (
    <ul className={styles.planes}>
      {planes.map((plan) => {
        const estado = estadoPlan(plan, sesiones, hoy);
        return (
          <li key={plan._id} className={styles.plan}>
            <div className={styles.planFila}>
              <Miniatura id={null} tam={40} />
              <span className={styles.opcionTexto}>
                <span className={`${styles.nombre} ${estado === 'nohecho' ? styles.atenuado : ''}`}>{plan.nombre}</span>
                <span className={styles.dato}>{contar(plan.numEjercicios, 'ejercicio', 'ejercicios')}</span>
              </span>
              <span className={`${styles.estado} ${styles[`estado_${estado}`]}`}>{ESTADO[estado]}</span>
            </div>
            {plan.nota && <p className={styles.notaPlan}>{plan.nota}</p>}
            {estado !== 'hecho' && (
              <div className={styles.acciones}>
                {dia === hoy && (
                  <Button onClick={() => onEmpezar(plan)} disabled={ocupado} aria-label={`Empezar ${plan.nombre}`}>
                    <IconPlay />
                    Empezar
                  </Button>
                )}
                <GrupoBotones>
                  <Button variant="outline" onClick={() => onMover(plan)} disabled={ocupado}>
                    Mover
                  </Button>
                  <Button variant="danger" onClick={() => onQuitar(plan)} disabled={ocupado}>
                    Quitar
                  </Button>
                </GrupoBotones>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
