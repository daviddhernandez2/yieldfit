import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';

// Silueta de un widget mientras llegan sus datos (bloque 12c): ocupa el sitio bajo la etiqueta, así
// la retícula no salta. Como Cargando en la web.
export default function Cargando({ que, alto = 88 }) {
  return (
    <ZonaCarga etiqueta={`Cargando ${que}`}>
      <Esqueleto forma="bloque" alto={alto} />
    </ZonaCarga>
  );
}
