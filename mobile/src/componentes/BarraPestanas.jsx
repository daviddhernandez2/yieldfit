import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { requireOptionalNativeModule } from 'expo';
import { NAV_ITEMS } from '@compartido/navegacion.js';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente, curvaEstandar } from '@/tema/index.js';
import { CristalNavegacion, sombraCristal } from '@/componentes/Cristal.jsx';
import { HUECO_MINI_SESION, useMiniSesionVisible } from '@/sesion/MiniSesion.jsx';

// Barra de pestañas (bloque 12c): el TabBar de la web (client/src/components/TabBar) en React
// Native, con las mismas secciones, nombres e iconos (compartido/navegacion.js). Una píldora flotante
// abajo, en el cristal de la navegación (tarjeta Cristal, "sobre negro", 2026-12-08: relleno casi opaco
// y contorno de luz, como iOS); cada pestaña apila icono y nombre, y la activa se marca en verde sobre
// un hueco oscuro hundido.
//
// Diferencias con la web, a propósito:
//   - El desenfoque de detrás (backdrop-filter: blur(20px) en la web) lo pone expo-blur (decisión de
//     David, 12c): sin él, el contenido se leía a través de la barra. Encima, el cristal de la
//     navegación (color-glass-nav), que en la web no existe.
//   - Abajo deja libre la zona del indicador de inicio del iPhone (safe area), no 16 px fijos.
//   - Ocupa el ancho menos 16 px por lado, con las 5 pestañas iguales. En la web, a 375 y 390 px la
//     barra ya llega a ese ancho máximo y las pestañas quedan casi iguales (60-76 px, medido); en un
//     iPhone más ancho, la de la web se quedaría algo más estrecha.
//
// Al cambiar de pestaña, el hueco se desliza de la anterior a la nueva (duration-overlay con
// la curva del sistema; tarjeta TabBar, aprobada en el 12c). Con "Reducir movimiento", salta.
//
// Expo Router (58) le pasa el estado de las pestañas (state), el emisor de eventos (emitter) y cómo
// ir a una pestaña (navigateToTab): esto solo pinta. Ojo: no recibe `navigation`, como en las
// versiones anteriores de React Navigation (fallaba al tocar una pestaña).

// ¿Lleva esta compilación el desenfoque? Una app de desarrollo instalada antes de añadir expo-blur
// no lo trae (es código nativo) y pintarlo daría error: entonces la barra va solo con el cristal,
// hasta que se reinstale. En las compilaciones nuevas (y en TestFlight) siempre está.
const CON_DESENFOQUE = requireOptionalNativeModule('ExpoBlur') !== null;

// Alto de la barra: relleno 6 + pestaña (10 + icono 20 + 2 + nombre ~13 + 10) + relleno 6 + bordes.
export const ALTO_BARRA = 6 + 55 + 6 + 2;
const ALTO = ALTO_BARRA;

// Lo que tiene que dejar libre abajo una lista para que su último elemento no quede debajo de la barra
// (y de MiniSesion, cuando hay una sesión en curso).
export const useHuecoBarra = () => {
  const { bottom } = useSafeAreaInsets();
  const conMini = useMiniSesionVisible();
  return ALTO + Math.max(bottom, tokens.espacio.md) + tokens.espacio.md + (conMini ? HUECO_MINI_SESION : 0);
};

const HUECO_PESTANAS = 2;

export default function BarraPestanas({ state, emitter, navigateToTab }) {
  const { bottom } = useSafeAreaInsets();
  const activa = state.routes[state.index]?.name;
  const posicion = Math.max(0, NAV_ITEMS.findIndex((s) => s.pantalla === activa));
  const [ancho, setAncho] = useState(0); // ancho de una pestaña
  const x = useRef(new Animated.Value(0)).current;
  const primera = useRef(true);

  useEffect(() => {
    if (!ancho) return;
    const destino = posicion * (ancho + HUECO_PESTANAS);
    if (primera.current) {
      primera.current = false;
      x.setValue(destino);
      return;
    }
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) return x.setValue(destino);
      Animated.timing(x, { toValue: destino, duration: tokens.movimiento.overlay, easing: curvaEstandar(Easing), useNativeDriver: true }).start();
    });
  }, [posicion, ancho, x]);

  return (
    <View
      style={[estilos.barra, { bottom: Math.max(bottom, tokens.espacio.md) }]}
      accessibilityRole="tablist"
      onLayout={(e) => setAncho((e.nativeEvent.layout.width - 2 * 6 - 2 - (NAV_ITEMS.length - 1) * HUECO_PESTANAS) / NAV_ITEMS.length)}
    >
      {CON_DESENFOQUE ? <BlurView intensity={40} style={[StyleSheet.absoluteFill, estilos.recorte]} /> : null}
      {/* Relleno y contorno de luz. Va dentro del borde transparente, que se queda para no mover las
          medidas de la píldora. */}
      <CristalNavegacion radio={tokens.radio.pill} />
      {ancho ? <Animated.View style={[estilos.pildora, { width: ancho, transform: [{ translateX: x }] }]} /> : null}
      {NAV_ITEMS.map(({ pantalla, label, icono }) => {
        const ruta = state.routes.find((r) => r.name === pantalla);
        if (!ruta) return null;
        const seleccionada = activa === pantalla;
        const color = seleccionada ? tokens.color.accent : tokens.color.textMuted;
        const ir = () => {
          // Como en la web: tocar la pestaña en la que ya estás no hace nada (salvo lo que la propia
          // pantalla quiera hacer con el evento, p. ej. volver arriba).
          const evento = emitter.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
          if (!seleccionada && !evento.defaultPrevented) navigateToTab(ruta.key);
        };
        return (
          <Pressable
            key={pantalla}
            onPress={ir}
            accessibilityRole="tab"
            accessibilityState={{ selected: seleccionada }}
            accessibilityLabel={label}
            style={estilos.pestana}
          >
            <Icono nombre={icono} tam={20} color={color} />
            <Text style={[estilos.nombre, { color }]} numberOfLines={1}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: tokens.espacio.md,
    right: tokens.espacio.md,
    flexDirection: 'row',
    gap: HUECO_PESTANAS,
    padding: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: tokens.radio.pill,
    // Sin overflow: 'hidden' en la barra, que recortaría la sombra; se recorta solo el desenfoque.
    ...sombraCristal,
  },
  recorte: { borderRadius: tokens.radio.pill, overflow: 'hidden' },
  pestana: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: tokens.espacio.xs,
    borderRadius: tokens.radio.pill,
  },
  // El hueco de la activa: uno solo, que se desliza por debajo de las pestañas. Hundido: negro al 60 %
  // (color-glass-nav-selected) con una sombra interior arriba y un filo de luz abajo.
  pildora: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    left: 6,
    borderRadius: tokens.radio.pill,
    backgroundColor: tokens.color.glassNavSelected,
    boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.7), inset 0 -1px 0 rgba(255, 255, 255, 0.06)',
  },
  nombre: { ...fuente(tokens.peso.medium), fontSize: 11, lineHeight: 13 },
});
