import { useLayoutEffect, useState } from 'react';

// Mide el ancho de un elemento y lo actualiza al cambiar (girar la tableta, redimensionar).
// Con ResizeObserver, no con el ancho de la pantalla: lo que importa es el sitio que le deja la
// página (en escritorio, la barra lateral se come 260 px). Venía del Calendario (bloque 8b); desde
// el 8c (propuesta C) lo usa la página Calendario para decidir si va en dos columnas.
// Se mide la caja exterior (borderBoxSize), que la decide quien la contiene, no su contenido.
// La primera medida se toma antes de pintar, para que en escritorio no se vea un instante la forma
// del móvil.
export function useAncho(ref) {
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    setAncho(ref.current.getBoundingClientRect().width);
    const observador = new ResizeObserver(([entrada]) =>
      setAncho(entrada.borderBoxSize?.[0]?.inlineSize ?? entrada.target.getBoundingClientRect().width),
    );
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [ref]);
  return ancho;
}
