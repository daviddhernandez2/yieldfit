import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { ICONO_MARCA as m, INTRO } from '@compartido/marca.js';

// Intro (bloque 12c): la de la web (client/src/components/Intro) en la app. Fondo negro puro con el
// icono de la marca en el centro: entra en 600 ms (de 0,92 a su tamaño), a los 1,5 s se desvanece
// todo y a los 2 s da paso al inicio de sesión. Datos y tiempos, los de compartido/marca.js.
//
// Como en la web, solo cuando no hay sesión guardada (app/index.jsx). Negro puro y no color-bg a
// propósito (DECISIONS 0048: la intro y la portada sin sesión mantienen el negro de siempre).
// Con "Reducir movimiento" activado, el símbolo entra en 150 ms y sin cambiar de tamaño.
const NEGRO = '#000';

export default function Intro({ onFin }) {
  const entrada = useRef(new Animated.Value(0)).current;
  const salida = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let vivo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (!vivo) return;
      Animated.timing(entrada, { toValue: 1, duration: reducir ? 150 : INTRO.entrada, easing: Easing.out(Easing.ease), useNativeDriver: true }).start();
    });
    const tSalir = setTimeout(() => Animated.timing(salida, { toValue: 0, duration: INTRO.fin - INTRO.salida, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(), INTRO.salida);
    const tFin = setTimeout(() => onFin(), INTRO.fin);
    return () => {
      vivo = false;
      clearTimeout(tSalir);
      clearTimeout(tFin);
    };
  }, [entrada, salida, onFin]);

  const escala = entrada.interpolate({ inputRange: [0, 1], outputRange: [INTRO.escalaInicial, 1] });
  return (
    <Animated.View style={[estilos.intro, { opacity: salida }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ opacity: entrada, transform: [{ scale: escala }] }}>
        <Svg viewBox={m.viewBox} width={INTRO.lado} height={INTRO.lado}>
          <Defs>
            <LinearGradient id="introGrad" x1={m.degradado.x1} y1={m.degradado.y1} x2={m.degradado.x2} y2={m.degradado.y2} gradientUnits="userSpaceOnUse">
              {m.degradado.paradas.map((p) => (
                <Stop key={p.offset} offset={p.offset} stopColor={p.color} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect fill={m.fondo.color} width={m.lado} height={m.lado} rx={m.fondo.radio} ry={m.fondo.radio} />
          <G>
            <Path fill={m.trazo.color} d={m.trazo.d} />
            <Polygon fill="url(#introGrad)" points={m.pata.puntos} />
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: NEGRO },
});
