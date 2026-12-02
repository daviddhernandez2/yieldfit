import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet } from 'react-native';

// El relleno que "se carga" durante el descanso (bloque 12c, paso 10; tarjeta SesionActiva, como el
// bloque "Trackea tu entrenamiento" de la portada de la web). Lo usan la pastilla de la serie y la
// píldora flotante del descanso.
//
// Una capa verde del ancho de su caja que entra desde la izquierda: desplazada -ancho al empezar y
// 0 al terminar. Se anima con translateX (y no con el ancho) para que la mueva el sistema
// (useNativeDriver) y no se trabe aunque JavaScript esté ocupado.
//   - Al empezar (o al cambiar la hora de fin con ±15 s) se coloca donde toca según lo que ya ha
//     pasado y se anima hasta el final, lineal, en el tiempo que queda.
//   - Con "reducir movimiento", sin animación: salta a su sitio cada vez que se repinta (la cuenta de
//     la pastilla se repinta cada medio segundo).
// Props: inicio y fin (hora en ms), ancho (de la caja), color, ahora (para reducir movimiento).
export default function RellenoDescanso({ inicio, fin, ancho, color, ahora }) {
  const x = useRef(new Animated.Value(-ancho)).current;
  const reducir = useRef(false);

  useEffect(() => {
    let vivo = true;
    const total = Math.max(1, fin - inicio);
    const hecho = Math.min(1, Math.max(0, (Date.now() - inicio) / total));
    x.setValue(-ancho * (1 - hecho));
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      reducir.current = r;
      if (!vivo || r) return;
      Animated.timing(x, { toValue: 0, duration: Math.max(0, fin - Date.now()), easing: Easing.linear, useNativeDriver: true }).start();
    });
    return () => {
      vivo = false;
      x.stopAnimation();
    };
  }, [inicio, fin, ancho, x]);

  // Reducir movimiento: a su sitio en cada repintado.
  useEffect(() => {
    if (!reducir.current || !ahora) return;
    const total = Math.max(1, fin - inicio);
    x.setValue(-ancho * (1 - Math.min(1, Math.max(0, (ahora - inicio) / total))));
  }, [ahora, inicio, fin, ancho, x]);

  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, transform: [{ translateX: x }] }]} />;
}
