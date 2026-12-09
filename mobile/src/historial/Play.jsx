import Svg, { Path } from 'react-native-svg';

// El ▶ de los botones Empezar, relleno (el IconPlay de la web). Lo usan el widget de Inicio y el
// planificador.
export default function Play({ color }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Path d="M7 4.5v15l12.5-7.5z" fill={color} />
    </Svg>
  );
}
