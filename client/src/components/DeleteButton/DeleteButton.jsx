import Icono from '@/components/Icono/Icono.jsx';
import styles from '@/components/DeleteButton/DeleteButton.module.css';

// Botón de eliminación estándar de la app.
// Diseñado como texto rojo con icono, discreto pero identificable.
// Se usa en todos los flujos destructivos: borrar sesión, borrar rutina,
// borrar ejercicio, etc.
export default function DeleteButton({ children = 'Eliminar', onClick, disabled }) {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onClick}
      disabled={disabled}
    >
      <Icono nombre="eliminar" tam={16} />
      <span>{children}</span>
    </button>
  );
}