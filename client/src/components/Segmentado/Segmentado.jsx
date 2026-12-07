import { useRef } from 'react';
import styles from '@/components/Segmentado/Segmentado.module.css';

// Control segmentado (bloque 13b, modo Lite/Pro del Perfil; David, 2026-12-07): una sola pieza
// partida en opciones del mismo ancho, con la elegida resaltada. Para 2 o 3 opciones cortas que se
// quieren ver a la vez; con más, o con textos largos, RadioGroup.
//
// Accesibilidad: es un grupo de radios (role="radiogroup" / "radio"), así que se comporta como uno:
// el Tab entra solo en la opción elegida y las flechas cambian de opción (y la eligen).
//   - etiqueta: el nombre del grupo para el lector de pantalla (no se pinta).
//   - opciones: [{ value, label }]; valor y onCambiar(value), controlado.
export default function Segmentado({ etiqueta, opciones, valor, onCambiar, disabled = false }) {
  const botones = useRef([]);

  const teclas = (e, i) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const siguiente = (i + paso + opciones.length) % opciones.length;
    onCambiar(opciones[siguiente].value);
    botones.current[siguiente]?.focus();
  };

  return (
    <div className={styles.segmentado} role="radiogroup" aria-label={etiqueta}>
      {opciones.map((o, i) => {
        const elegida = o.value === valor;
        return (
          <button
            key={o.value}
            ref={(el) => { botones.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={elegida}
            tabIndex={elegida ? 0 : -1}
            className={`${styles.opcion} ${elegida ? styles.elegida : ''}`}
            onClick={() => onCambiar(o.value)}
            onKeyDown={(e) => teclas(e, i)}
            disabled={disabled}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
