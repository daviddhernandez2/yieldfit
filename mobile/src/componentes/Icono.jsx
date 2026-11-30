import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { ICONOS } from '@compartido/iconos.js';
import { tokens } from '@/tema/index.js';

// Icono de interfaz (bloque 12a): el de la web (client/src/components/Icono) en React Native, con
// los MISMOS trazos de compartido/iconos.js. Trazo 1,5, extremos redondeados, sin relleno. En
// React Native no hay currentColor: el color se pasa (por defecto, el gris de texto secundario).
// Decorativo: el texto accesible lo da quien lo usa.
const ELEMENTOS = { path: Path, rect: Rect, line: Line, polyline: Polyline, circle: Circle };

export default function Icono({ nombre, tam = 24, color = tokens.color.textMuted }) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5}
      strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {(ICONOS[nombre] ?? []).map(([tipo, atributos], i) => {
        const Elemento = ELEMENTOS[tipo];
        return <Elemento key={i} {...atributos} />;
      })}
    </Svg>
  );
}
