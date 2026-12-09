import { useEffect } from 'react';
import Button from '@/components/Button/Button.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import styles from '@/components/WorkoutActionsModal/WorkoutActionsModal.module.css';

// Modal de acciones sobre una rutina. Aparece al pulsar sobre una rutina
// desde la lista y presenta dos acciones: Editar (va al formulario) e
// Iniciar (arranca la sesión de entrenamiento). Cierra con Escape o
// clic fuera del contenedor.
// Debajo, dos acciones de texto (bloque 16, tarjeta Carpetas): Duplicar y "Mover a…". Si no llegan
// onDuplicar u onMover, no salen. `ocupado` las desactiva mientras se duplica.
export default function WorkoutActionsModal({
  open,
  workout,
  onEdit,
  onStart,
  onDuplicar,
  onMover,
  ocupado = false,
  onClose,
}) {
  // Cierre con tecla Escape para respetar el patrón del ConfirmDialog.
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !workout) return null;

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Acciones sobre ${workout.nombre}`}
    >
      <div
        className={`${styles.panel} glassCard`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.title}>{workout.nombre}</h2>
        <p className={styles.subtitle}>¿Qué quieres hacer?</p>

        <GrupoBotones>
          <Button variant="outline" onClick={onEdit}>
            Editar
          </Button>
          <Button variant="primary" onClick={onStart}>
            Iniciar
          </Button>
        </GrupoBotones>

        {(onDuplicar || onMover) && (
          <div className={styles.secundarias}>
            {onDuplicar && (
              <button type="button" className={styles.secundaria} onClick={onDuplicar} disabled={ocupado}>
                {ocupado ? 'Duplicando…' : 'Duplicar'}
              </button>
            )}
            {onMover && (
              <button type="button" className={styles.secundaria} onClick={onMover} disabled={ocupado}>
                Mover a…
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}