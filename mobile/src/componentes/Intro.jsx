import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { ICONO_MARCA as m, INTRO } from '@compartido/marca.js';

// Intro (bloque 12c; desde el paso 10, también al abrir con la sesión iniciada): la de la web
// (client/src/components/Intro), fondo negro puro con el icono de la marca en el centro.
//
// En la app empieza ya visible: la pantalla de arranque nativa (assets/arranque.png, app.config.js)
// es este mismo icono, del mismo tamaño y sobre el mismo negro, así que al cargar JavaScript no hay
// salto. En la web, en cambio, entra desde transparente porque la página se carga en blanco.
//   - Mientras la entrada decide adónde ir (restaurar la sesión), se queda quieta: sustituye al
//     indicador de carga (decisión de David, 12c.10: sin añadir espera).
//   - Cuando está `lista`, espera a que pasen `espera` ms desde que se montó y se desvanece en
//     500 ms (los de la web). Sin sesión, espera 1,5 s, como la web; con sesión, 0.
// Negro puro y no color-bg a propósito (DECISIONS 0048: la intro y la portada sin sesión mantienen el
// negro de siempre). El desvanecimiento es solo opacidad, así que no cambia con "Reducir movimiento".
// Props: lista (bool), espera (ms), onFin.
const NEGRO = '#000';

export default function Intro({ lista, espera = 0, onFin }) {
  const opacidad = useRef(new Animated.Value(1)).current;
  const montada = useRef(Date.now());
  // onFin, en una ref: si la entrada se repinta con otra función, el temporizador no vuelve a empezar.
  const alFin = useRef(onFin);
  alFin.current = onFin;

  useEffect(() => {
    if (!lista) return undefined;
    const falta = Math.max(0, espera - (Date.now() - montada.current));
    const t = setTimeout(() => {
      Animated.timing(opacidad, { toValue: 0, duration: INTRO.fin - INTRO.salida, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(({ finished }) => finished && alFin.current());
    }, falta);
    return () => clearTimeout(t);
  }, [lista, espera, opacidad]);

  return (
    <Animated.View style={[estilos.intro, { opacity: opacidad }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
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
  );
}

const estilos = StyleSheet.create({
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: NEGRO },
});
