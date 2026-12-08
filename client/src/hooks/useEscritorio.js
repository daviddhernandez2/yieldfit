import { useEffect, useState } from 'react';

// ¿Escritorio (≥ 1024 px)? Cambia al girar o estrechar la ventana. Lo usan las secciones de Inicio
// (Volumen y Fuerza, bloque 13), que colocan el detalle a la derecha en escritorio y debajo (o en
// su propia vista) en el móvil: con CSS solo no se puede, porque cambia lo que se pinta.
const ANCHO_ESCRITORIO = '(min-width: 1024px)';

export default function useEscritorio() {
  const [es, setEs] = useState(() => window.matchMedia(ANCHO_ESCRITORIO).matches);
  useEffect(() => {
    const consulta = window.matchMedia(ANCHO_ESCRITORIO);
    const alCambiar = (e) => setEs(e.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return es;
}
