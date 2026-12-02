import { useState } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { LOGOTIPO as l } from '@compartido/marca.js';

// El logotipo completo (bloque 12c): el Logo de la web, con los mismos trazos (compartido/marca.js):
// el isotipo verde con su degradado y "Yield FIT" en blanco. Props: ancho (px).
let contador = 0;

export default function Logotipo({ ancho = 140 }) {
  const [id] = useState(() => `logotipo-${(contador += 1)}`);
  return (
    <Svg viewBox={l.viewBox} width={ancho} height={ancho / l.proporcion} accessible accessibilityRole="image" accessibilityLabel="Yield Fit">
      <Defs>
        <LinearGradient id={id} x1={l.degradado.x1} y1={l.degradado.y1} x2={l.degradado.x2} y2={l.degradado.y2} gradientUnits="userSpaceOnUse">
          {l.degradado.paradas.map((p) => (
            <Stop key={p.offset} offset={p.offset} stopColor={p.color} />
          ))}
        </LinearGradient>
      </Defs>
      <G>
        <Path fill={l.isotipo.color} d={l.isotipo.d} />
        <Polygon fill={`url(#${id})`} points={l.isotipo.pata} />
      </G>
      <G fill={l.letras.color}>
        {[...l.letras.yield, ...l.letras.fit].map((d) => (
          <Path key={d} d={d} />
        ))}
      </G>
    </Svg>
  );
}
