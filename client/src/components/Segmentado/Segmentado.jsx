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
//   - idPanel (opcional): con él, son PESTAÑAS que cambian lo que se ve debajo (las del
//     ejercicio, 13b), no un valor que se guarda. Mismo aspecto y mismas teclas, pero con los roles
//     de pestañas (tablist / tab, aria-selected y aria-controls → idPanel(value)), que es lo que
//     espera un lector de pantalla. El panel lleva role="tabpanel" y ese id; lo pone quien lo usa.
//   - anchoCompleto: ocupa toda la fila (las pestañas en el móvil).
export default function Segmentado({ etiqueta, opciones, valor, onCambiar, disabled = false, idPanel, anchoCompleto = false }) {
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
    <div
      className={`${styles.segmentado} ${anchoCompleto ? styles.anchoCompleto : ''}`}
      role={idPanel ? 'tablist' : 'radiogroup'}
      aria-label={etiqueta}
    >
      {opciones.map((o, i) => {
        const elegida = o.value === valor;
        const roles = idPanel
          ? { role: 'tab', 'aria-selected': elegida, 'aria-controls': idPanel(o.value) }
          : { role: 'radio', 'aria-checked': elegida };
        return (
          <button
            key={o.value}
            ref={(el) => { botones.current[i] = el; }}
            type="button"
            {...roles}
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
