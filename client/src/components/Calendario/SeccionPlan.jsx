import { useState } from 'react';
import DetalleDia from '@/components/Calendario/DetalleDia.jsx';
import FormPlanificar from '@/components/Calendario/FormPlanificar.jsx';
import styles from '@/components/Calendario/Planificador.module.css';

// Lo planificado de un día en el panel de escritorio y en la hoja del móvil (bloque 8c). Junta las
// dos piezas según el caso:
//   - con planes: sus filas (DetalleDia) y, si el día no ha pasado, "Planificar otra rutina", que
//     despliega el formulario;
//   - sin planes y de hoy en adelante: directamente el formulario;
//   - sin planes y ya pasado: nada (los días pasados no se planifican).
// Quien lo usa le pone key={dia}: al cambiar de día, el formulario vuelve a estar plegado.
//
// Props: dia, hoy, planes, sesiones, compacto (Select en vez de lista de rutinas), ocupado y las
// acciones onEmpezar, onMover, onQuitar y onPlanificado (las de DetalleDia y FormPlanificar).
export default function SeccionPlan({
  dia,
  hoy,
  planes,
  sesiones,
  compacto = false,
  ocupado = false,
  onEmpezar,
  onMover,
  onQuitar,
  onPlanificado,
}) {
  const [conFormulario, setConFormulario] = useState(false);
  const sePuedePlanificar = dia >= hoy;

  if (planes.length === 0) {
    return sePuedePlanificar ? <FormPlanificar dia={dia} compacto={compacto} onPlanificado={onPlanificado} /> : null;
  }

  return (
    <section className={styles.seccion} aria-label="Planificado">
      {compacto && <h3 className={styles.etiqueta}>Planificado</h3>}
      <DetalleDia
        dia={dia}
        hoy={hoy}
        planes={planes}
        sesiones={sesiones}
        ocupado={ocupado}
        onEmpezar={onEmpezar}
        onMover={onMover}
        onQuitar={onQuitar}
      />
      {sePuedePlanificar &&
        (conFormulario ? (
          <FormPlanificar
            dia={dia}
            compacto={compacto}
            onPlanificado={() => {
              setConFormulario(false);
              onPlanificado();
            }}
          />
        ) : (
          <button type="button" className={styles.enlace} onClick={() => setConFormulario(true)}>
            + Planificar otra rutina
          </button>
        ))}
    </section>
  );
}
