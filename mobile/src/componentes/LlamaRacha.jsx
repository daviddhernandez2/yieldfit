import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { tokens, curvaEstandar } from '@/tema/index.js';

// Llama de la racha (bloque 12c): la LlamaRacha de la web (tarjeta Racha del design system), con el
// mismo trazo. Tres estados, que decide el servidor:
//   - "activa": encendida (relleno verde en degradado, contorno chart-gain y halo accent-medium).
//     Al aparecer se enciende una vez (de 0,85 a 1, 600 ms con ease-standard); sin movimiento si el
//     sistema lo pide.
//   - "enRiesgo": a medio encender (contorno accent, mitad de abajo rellena al 55 %).
//   - "rota": apagada (contorno gris, al 60 %).
// Es un dibujo: quien la usa dice el estado con texto. Props: estado, tamano (px).
const LLAMA = 'M12 2.5c.6 3.2-1.6 4.9-3.1 6.7C7.4 11 6 12.9 6 15.4a6 6 0 0 0 12 0c0-2.5-1.2-4.3-2.6-5.8-.3 1.5-1.1 2.5-2.3 2.9.4-3.4-.4-6.7-1.1-10Z';
let contador = 0;

export default function LlamaRacha({ estado, tamano = 24, estilo }) {
  const [id] = useState(() => (contador += 1));
  const escala = useRef(new Animated.Value(estado === 'activa' ? 0.85 : 1)).current;
  useEffect(() => {
    if (estado !== 'activa') return;
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) return escala.setValue(1);
      Animated.sequence([
        Animated.timing(escala, { toValue: 1.06, duration: 360, easing: curvaEstandar(Easing), useNativeDriver: true }),
        Animated.timing(escala, { toValue: 1, duration: 240, easing: curvaEstandar(Easing), useNativeDriver: true }),
      ]).start();
    });
  }, [estado, escala]);

  const relleno = estado === 'activa' ? `url(#lleno${id})` : estado === 'enRiesgo' ? `url(#mitad${id})` : 'none';
  const contorno = estado === 'activa' ? tokens.color.chartGain : estado === 'enRiesgo' ? tokens.color.accent : tokens.color.textMuted;
  return (
    <Animated.View
      style={[
        { width: tamano, height: tamano, transform: [{ scale: escala }], opacity: estado === 'rota' ? 0.6 : 1 },
        // El halo de la web (drop-shadow verde): en iOS, una sombra del mismo color.
        estado === 'activa' && { shadowColor: tokens.color.accent, shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
        estilo,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View>
        <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
          <Defs>
            <LinearGradient id={`lleno${id}`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={tokens.color.chartGain} />
              <Stop offset="1" stopColor={tokens.color.accent} />
            </LinearGradient>
            <LinearGradient id={`mitad${id}`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={tokens.color.chartGain} stopOpacity={0.55} />
              <Stop offset="0.5" stopColor={tokens.color.chartGain} stopOpacity={0.55} />
              <Stop offset="0.5" stopColor={tokens.color.chartGain} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={LLAMA} fill={relleno} stroke={contorno} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </Animated.View>
  );
}
