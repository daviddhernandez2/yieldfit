import { createElement } from 'react';
import { ICONOS } from '@compartido/iconos.js';

// Iconos de trazo propios del design system (grupo Icons y BotonIcono): 24×24, trazo 1.5,
// extremos y uniones redondeados, sin relleno y del color del texto (currentColor). No hay
// librería de iconos.
//
// Es la familia de los "iconos de interfaz" (regla de dos familias, tarjeta Miniatura del design
// system): navegan y actúan. Los pictogramas (ejercicios y rutinas) son la otra familia y van
// siempre dentro de una Miniatura. Un concepto, un icono: la mancuerna es "entrenar" y no hay otra.
//
// Los trazos viven en compartido/iconos.js (bloque 12a), porque la app móvil pinta los mismos: un
// icono nuevo se añade allí. Aquí solo se dibujan. Los usan BotonIcono, el menú (NavItems), las
// acciones de fila y el estado vacío de Miniatura.

// Siempre decorativo (aria-hidden): el texto accesible lo da quien lo usa (el aria-label de un
// botón, el nombre escrito al lado). El tamaño lo pone el CSS de quien lo usa o `tam`.
export default function Icono({ nombre, tam = 24, className = '' }) {
  return (
    <svg
      className={className}
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {(ICONOS[nombre] ?? []).map(([tipo, atributos], i) => createElement(tipo, { key: i, ...atributos }))}
    </svg>
  );
}
