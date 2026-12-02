import { LOGOTIPO } from '@compartido/marca.js';

// Logo de Yield Fit como componente reutilizable.
// El SVG va inline en lugar de importarse como imagen para poder controlar
// el tamaño con props y garantizar que la marca se sirva sin peticiones extra.
// Al hacer click, dispara la reproducción de la intro si está expuesta a nivel
// global (definida en App.jsx). Sirve como Easter egg y como demo rápida
// del intro sin necesidad de cerrar sesión.
export default function Logo({ width = 200, className }) {
  const handleClick = () => {
    if (typeof window !== 'undefined' && window.__yieldfitReplayIntro) {
      window.__yieldfitReplayIntro();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      aria-label="Yield Fit"
      style={{
        background: 'transparent',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        display: 'inline-block',
      }}
    >
      {/* Los trazos, en compartido/marca.js (los pinta también la portada de la app). */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={LOGOTIPO.viewBox}
        width={width}
        height={width / 5.9}
        role="img"
        aria-label="Yield Fit"
      >
        <defs>
          <linearGradient id="logoGradient" x1={LOGOTIPO.degradado.x1} y1={LOGOTIPO.degradado.y1} x2={LOGOTIPO.degradado.x2} y2={LOGOTIPO.degradado.y2} gradientUnits="userSpaceOnUse">
            {LOGOTIPO.degradado.paradas.map((p) => (
              <stop key={p.offset} offset={p.offset} stopColor={p.color} />
            ))}
          </linearGradient>
        </defs>
        {/* Símbolo (triángulo compuesto): el polígono interior, con el degradado, le da profundidad. */}
        <g>
          <path fill={LOGOTIPO.isotipo.color} d={LOGOTIPO.isotipo.d} />
          <polygon fill="url(#logoGradient)" points={LOGOTIPO.isotipo.pata} />
        </g>
        {/* "Yield" y, más pequeño, "FIT", en blanco. */}
        <g fill={LOGOTIPO.letras.color}>
          {[...LOGOTIPO.letras.yield, ...LOGOTIPO.letras.fit].map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    </button>
  );
}