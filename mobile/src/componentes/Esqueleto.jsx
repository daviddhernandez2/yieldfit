import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { tokens } from '@/tema/index.js';

// Esqueletos de carga (bloque 12c): la tarjeta Esqueleto del design system, como
// client/src/components/Esqueleto en la web. Mientras llegan los datos, la pantalla enseña la FORMA
// de lo que va a aparecer, con un brillo suave, en vez de una rueda de carga.
//
//   - <Esqueleto forma ancho alto />: un hueso. Formas: "linea" (texto), "bloque" (gráfico, imagen),
//     "circulo" (insignia) y "pildora" (chip). Gris color-border.
//   - <ZonaCarga etiqueta="…" estilo={…}>…</ZonaCarga>: envuelve los huesos de una pantalla. Para
//     VoiceOver los huesos no existen y solo se anuncia la etiqueta.
//
// El brillo: en la web, un degradado el doble de ancho que el hueso que lo cruza de derecha a
// izquierda en 1,6 s. Aquí, una banda con el mismo degradado (blanco al 6 % en el centro) que se
// desplaza por encima. Con "Reducir movimiento", quieto.
const ALTO_POR_DEFECTO = { linea: 14, bloque: 120, pildora: 34 };
const RADIO = { linea: tokens.radio.sm, bloque: tokens.radio.md, circulo: tokens.radio.pill, pildora: tokens.radio.pill };
const CICLO_MS = 1600;

export default function Esqueleto({ forma = 'linea', ancho = '100%', alto }) {
  const [medida, setMedida] = useState(0);
  const avance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let bucle;
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) return;
      bucle = Animated.loop(Animated.timing(avance, { toValue: 1, duration: CICLO_MS, easing: Easing.inOut(Easing.ease), useNativeDriver: true }));
      bucle.start();
    });
    return () => bucle?.stop();
  }, [avance]);

  const altoFinal = alto ?? (forma === 'circulo' ? ancho : ALTO_POR_DEFECTO[forma]);
  // La banda mide el doble que el hueso y va de "150 %" a "-50 %", como background-position en la web.
  const banda = medida * 2;
  const x = avance.interpolate({ inputRange: [0, 1], outputRange: [medida * 0.5, -medida * 1.5] });

  return (
    <View
      onLayout={(e) => setMedida(e.nativeEvent.layout.width)}
      style={[estilos.hueso, { width: ancho, height: altoFinal, borderRadius: RADIO[forma] }]}
    >
      {medida ? (
        <Animated.View style={[estilos.banda, { width: banda, transform: [{ translateX: x }] }]}>
          <Svg width={banda} height="100%">
            <Defs>
              <LinearGradient id="brillo" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#fff" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#fff" stopOpacity={0.06} />
                <Stop offset="1" stopColor="#fff" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#brillo)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

export function ZonaCarga({ etiqueta = 'Cargando…', estilo, children }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={etiqueta} accessibilityLiveRegion="polite">
      <View style={estilo} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {children}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  hueso: { flexShrink: 0, overflow: 'hidden', backgroundColor: tokens.color.border },
  banda: { position: 'absolute', top: 0, bottom: 0, left: 0 },
});
