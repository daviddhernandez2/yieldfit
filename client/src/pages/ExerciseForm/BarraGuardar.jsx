import { useLocation } from 'react-router-dom';
import Button from '@/components/Button/Button.jsx';
import { useActiveSession } from '@/hooks/useActiveSession.js';
import { hayMiniSession } from '@/utils/barrasInferiores.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Guardar (13b, revisión del 2026-12-07): una barra de cristal pegada abajo (sticky), para guardar
// desde cualquier pestaña. Al editar solo sale con cambios ("2 cambios", Descartar y Guardar); al
// crear está siempre, con "Crear ejercicio".
//
// En el móvil va por encima de la TabBar y del círculo de "Reportar", como «Reemplazar»
// (ReplaceExercise); si además está la MiniSession, por encima de ella (utils/barrasInferiores.js,
// la misma regla que sube "Reportar"). En escritorio, a 24 px del borde.
export default function BarraGuardar({ editMode, numCambios, submitting, onDescartar }) {
  const { pathname } = useLocation();
  const session = useActiveSession();
  const elevada = hayMiniSession(session, pathname);
  if (editMode && numCambios === 0) return null;

  return (
    <div className={`${styles.barraGuardar} ${elevada ? styles.barraElevada : ''}`}>
      <span className={styles.barraTexto} role="status">
        {editMode
          ? <><b>{numCambios}</b> {numCambios === 1 ? 'cambio' : 'cambios'}</>
          : 'Nombre, grupo y tipo'}
      </span>
      {editMode && (
        <button type="button" className={styles.enlace} onClick={onDescartar} disabled={submitting}>
          Descartar
        </button>
      )}
      <Button variant="primary" type="submit" disabled={submitting}>
        {submitting ? 'Guardando...' : editMode ? 'Guardar' : 'Crear ejercicio'}
      </Button>
    </div>
  );
}
