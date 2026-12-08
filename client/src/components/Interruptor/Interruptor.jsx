import { useId } from 'react';
import styles from '@/components/Interruptor/Interruptor.module.css';

// Interruptor de encendido y apagado (bloque 13b; design system, tarjeta Ejercicio). Es el de la
// vista previa de Importar llevado a components/: pista de 44 × 26 con el círculo verde al
// encenderse, y 48 px de zona táctil.
//
// Dos formas:
//   - Con `titulo` (y `ayuda` opcional): una fila con el texto a la izquierda y el interruptor a la
//     derecha. Toda la fila es la etiqueta: el lector de pantalla lee el título y la ayuda.
//   - Sin `titulo`: solo el interruptor, con `etiqueta` como su nombre (aria-label). Para cuando el
//     texto lo pinta quien lo usa (Importar).
//
// role="switch" con aria-checked: el lector dice "activado"/"desactivado", no "marcado".
export default function Interruptor({ activo, onCambiar, titulo, ayuda, etiqueta, disabled = false }) {
  const id = useId();
  const boton = (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      {...(titulo ? { 'aria-labelledby': `${id}-t`, ...(ayuda && { 'aria-describedby': `${id}-a` }) } : { 'aria-label': etiqueta })}
      className={`${styles.interruptor} ${activo ? styles.activo : ''}`}
      onClick={() => onCambiar(!activo)}
      disabled={disabled}
    />
  );
  if (!titulo) return boton;
  return (
    <div className={styles.fila}>
      <div className={styles.texto}>
        <span id={`${id}-t`} className={styles.titulo}>{titulo}</span>
        {ayuda && <p id={`${id}-a`} className={styles.ayuda}>{ayuda}</p>}
      </div>
      {boton}
    </div>
  );
}
