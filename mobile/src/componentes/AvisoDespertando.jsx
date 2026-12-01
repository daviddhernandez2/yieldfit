import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { estaDespertando, suscribirse } from '@compartido/despertar.js';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Aviso "despertando el servidor" (bloque 12c): el ServerWakingUp de la web
// (client/src/components/ServerWakingUp) en la app, en su forma flotante. Sale cuando alguna petición
// tarda más de 4 s (arranque en frío de Render; compartido/despertar.js) y se va sola cuando
// terminan. Va en la raíz (app/_layout.jsx), encima de cualquier pantalla, sobre la barra de pestañas.
//
// El ticker es el de la web: una línea de cotización que se dibuja de izquierda a derecha con un
// punto en la punta, se rellena y vuelve a empezar (ciclo de 2,4 s). En la web el punto recorre la
// línea con offset-path; aquí se mueve de vértice en vértice con la misma curva de tiempo.
// Con "Reducir movimiento", quieto en su estado final.
const TRAYECTORIA = [[2, 36], [22, 30], [38, 33], [56, 22], [72, 26], [92, 14], [110, 18], [128, 8], [146, 4]];
const D = TRAYECTORIA.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
const AREA = `${D} L146 40 L2 40 Z`;
// La parte del recorrido hecha al llegar a cada vértice (0 a 1), para mover el punto a velocidad constante.
const LONGITUDES = TRAYECTORIA.slice(1).map(([x, y], i) => Math.hypot(x - TRAYECTORIA[i][0], y - TRAYECTORIA[i][1]));
const TOTAL = LONGITUDES.reduce((a, b) => a + b, 0);
const HITOS = LONGITUDES.reduce((acc, l) => [...acc, acc[acc.length - 1] + l / TOTAL], [0]);

const CICLO_MS = 2400;
const CURVA = Easing.bezier(0.45, 0.05, 0.35, 1);
const TRAZO = 200; // stroke-dasharray de la web

const PathAnimado = Animated.createAnimatedComponent(Path);
const CirculoAnimado = Animated.createAnimatedComponent(Circle);

function Ticker() {
  const t = useRef(new Animated.Value(0)).current;
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    let bucle;
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) return setQuieto(true);
      bucle = Animated.loop(Animated.timing(t, { toValue: 1, duration: CICLO_MS, easing: Easing.linear, useNativeDriver: false }));
      bucle.start();
    });
    return () => bucle?.stop();
  }, [t]);

  // Como los @keyframes de la web: dibujar y recorrer del 0 al 70 % con la curva; el área aparece
  // del 55 al 75 % y se va al final; el punto se apaga del 92 al 100 %.
  const avance = t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1, 1], easing: CURVA });
  const offset = quieto ? 0 : avance.interpolate({ inputRange: [0, 1], outputRange: [TRAZO, 0] });
  const area = quieto ? 1 : t.interpolate({ inputRange: [0, 0.55, 0.75, 0.92, 1], outputRange: [0, 0, 1, 1, 0] });
  const punta = quieto ? 1 : t.interpolate({ inputRange: [0, 0.92, 1], outputRange: [1, 1, 0] });
  const cx = quieto ? 146 : avance.interpolate({ inputRange: HITOS, outputRange: TRAYECTORIA.map((p) => p[0]) });
  const cy = quieto ? 4 : avance.interpolate({ inputRange: HITOS, outputRange: TRAYECTORIA.map((p) => p[1]) });

  return (
    <Svg width={56} height={20} viewBox="0 0 148 44" style={estilos.ticker}>
      <PathAnimado d={AREA} fill={tokens.color.accentSoft} opacity={area} />
      <PathAnimado
        d={D}
        fill="none"
        stroke={tokens.color.accent}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[TRAZO, TRAZO]}
        strokeDashoffset={offset}
      />
      <CirculoAnimado r={6} cx={cx} cy={cy} fill={tokens.color.accent} opacity={punta} />
    </Svg>
  );
}

export default function AvisoDespertando() {
  const despertando = useSyncExternalStore(suscribirse, estaDespertando);
  const hueco = useHuecoBarra();
  // Como en la web, la región accesible existe siempre y solo cambia su contenido: así el lector de
  // pantalla anuncia el cambio.
  return (
    <View style={[estilos.capa, { bottom: hueco }]} pointerEvents="none" accessibilityLiveRegion="polite" accessibilityRole="alert">
      {despertando ? (
        <View style={estilos.aviso}>
          <Ticker />
          <Text style={estilos.texto}>Despertando el servidor… La primera conexión puede tardar hasta un minuto.</Text>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  capa: { position: 'absolute', left: tokens.espacio.md, right: tokens.espacio.md, alignItems: 'center' },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    maxWidth: 480,
    paddingVertical: tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.bgElevated,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.lg,
  },
  ticker: { flexShrink: 0, overflow: 'visible' },
  texto: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
