import { useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { tokens, MAQUETA } from '@/tema/index.js';

// Lista que se reordena arrastrando (bloque 12c): la ListaOrdenable de la web (dnd-kit) hecha con
// PanResponder, que trae React Native. La usan los ejercicios de una rutina.
//
// Uso: <ListaOrdenable ids={['a','b']} onMover={(desde, hasta) => …} onArrastrando={(si) => …}>
//        {(id, asa) => <Fila … asa={<Asa {...asa} />} />}
//      </ListaOrdenable>
// Solo el asa (⋮⋮) arrastra: deslizar el resto de la fila sigue haciendo scroll. Mientras se
// arrastra, la fila sigue al dedo (por encima, con el borde verde) y las demás se apartan para
// dejarle hueco donde caería; al soltar, onMover(desde, hasta). onArrastrando avisa para que la
// pantalla pare su scroll mientras tanto. `hueco`: el espacio entre filas; 0 en las listas de filas
// separadas por una línea ("Gestionar carpetas", bloque 16).
// Entre filas, el de las listas de tarjetas de la web (la sesión y el editor de rutinas: 16).
const HUECO = MAQUETA.tarjetas;

export function Asa(props) {
  return (
    <View {...props} style={estilos.asa} accessible accessibilityRole="adjustable" hitSlop={4}>
      <Svg width={16} height={16} viewBox="0 0 24 24">
        {[6, 12, 18].map((y) => [9, 15].map((x) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={tokens.color.textMuted} />))}
      </Svg>
    </View>
  );
}

export default function ListaOrdenable({ ids, onMover, onArrastrando, hueco = HUECO, children }) {
  const [arrastre, setArrastre] = useState(null); // { desde, hasta }
  const dy = useRef(new Animated.Value(0)).current;
  const medidas = useRef({}); // id → { y, alto }
  const vivo = useRef({});
  vivo.current = { ids, onMover, onArrastrando };

  // Dónde caería: la posición cuyo centro ha pasado el centro de la fila arrastrada.
  const destino = (desde, desplazado) => {
    const { ids: lista } = vivo.current;
    const m = medidas.current[lista[desde]];
    if (!m) return desde;
    const centro = m.y + m.alto / 2 + desplazado;
    let hasta = desde;
    lista.forEach((id, i) => {
      const o = medidas.current[id];
      if (!o || i === desde) return;
      const centroOtro = o.y + o.alto / 2;
      if (i > desde && centro > centroOtro) hasta = Math.max(hasta, i);
      if (i < desde && centro < centroOtro) hasta = Math.min(hasta, i);
    });
    return hasta;
  };

  const asas = useRef(new Map());
  const asaDe = (id) => {
    if (!asas.current.has(id)) {
      asas.current.set(
        id,
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: () => {
            const desde = vivo.current.ids.indexOf(id);
            dy.setValue(0);
            setArrastre({ desde, hasta: desde });
            vivo.current.onArrastrando?.(true);
          },
          onPanResponderMove: (_, g) => {
            dy.setValue(g.dy);
            const desde = vivo.current.ids.indexOf(id);
            const hasta = destino(desde, g.dy);
            setArrastre((a) => (a && a.hasta !== hasta ? { ...a, hasta } : a));
          },
          onPanResponderRelease: (_, g) => {
            const desde = vivo.current.ids.indexOf(id);
            const hasta = destino(desde, g.dy);
            setArrastre(null);
            dy.setValue(0);
            vivo.current.onArrastrando?.(false);
            if (hasta !== desde) vivo.current.onMover(desde, hasta);
          },
          onPanResponderTerminate: () => {
            setArrastre(null);
            dy.setValue(0);
            vivo.current.onArrastrando?.(false);
          },
        })
      );
    }
    return asas.current.get(id).panHandlers;
  };

  // Cuánto se aparta cada fila para dejar el hueco: las que quedan entre el origen y el destino se
  // mueven lo que mide la fila arrastrada (más el hueco entre filas), hacia donde estaba ella.
  const apartar = (i) => {
    if (!arrastre || i === arrastre.desde) return 0;
    const alto = (medidas.current[ids[arrastre.desde]]?.alto ?? 0) + hueco;
    if (arrastre.desde < arrastre.hasta && i > arrastre.desde && i <= arrastre.hasta) return -alto;
    if (arrastre.desde > arrastre.hasta && i < arrastre.desde && i >= arrastre.hasta) return alto;
    return 0;
  };

  return (
    <View style={{ gap: hueco }}>
      {ids.map((id, i) => {
        const esta = arrastre?.desde === i;
        return (
          <Animated.View
            key={id}
            onLayout={(e) => {
              medidas.current[id] = { y: e.nativeEvent.layout.y, alto: e.nativeEvent.layout.height };
            }}
            style={[esta ? [estilos.arrastrando, { transform: [{ translateY: dy }] }] : { transform: [{ translateY: apartar(i) }] }]}
          >
            {children(id, asaDe(id))}
          </Animated.View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  asa: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.sm },
  // La que se mueve: por encima, algo transparente y con el borde verde, como en la web.
  arrastrando: { zIndex: 5, opacity: 0.9, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.borderAccent },
});
