import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { leerDegradado, lineaEnPixeles, propsParada } from '@/tema/degradado.js';
import { tokens } from '@/tema/index.js';

// Cristal "sobre negro" (tarjeta Cristal del design system, aprobada por David el 2026-12-08).
// Sustituye a la versión B del 12c, que pintaba dos halos de color detrás de cada pantalla para que
// el cristal se notara. Ahora el fondo es negro liso y hay dos familias que no se mezclan:
//   - Tarjeta (como .glassCard de la web): relleno color-glass y borde liso de 1 px, color-border; lo
//     que está en marcha o completo, el verde tenue de la web (color-border-accent-soft). Tarjetas,
//     widgets, crono, MiniSesion y descanso.
//   - Navegación (como el cristal de iOS sobre negro): relleno casi opaco que se aclara arriba
//     (color-glass-nav) y un contorno de luz con la luz arriba y un reflejo abajo (color-glass-border).
//     Solo la barra de pestañas, BotonIcono círculo y el selector de modo del Perfil (Lite/Pro).
// Las tarjetas no llevan desenfoque de verdad (expo-blur): dentro de una lista que se desplaza va a
// tirones. Solo lo llevan las barras flotantes.

// El borde de la tarjeta, encima de la superficie que lo lleva (que tiene que tener su borderRadius en
// `radio`). Es un View aparte, y no un borderWidth en la propia superficie, para no mover sus medidas.
export function ContornoCristal({ radio, activo = false }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radio, borderWidth: 1, borderColor: activo ? tokens.color.borderAccentSoft : tokens.color.border }]}
    />
  );
}

// El relleno de la tarjeta. El verde de lo activo va solo en el borde: el relleno sigue gris.
export const estiloCristal = () => ({ backgroundColor: tokens.color.glass });

// El cristal de la navegación: relleno y contorno de luz, los dos degradados verticales. React Native
// no pinta degradados en un fondo ni en un borde: se dibujan con react-native-svg, como el del botón
// primario. Ocupa toda la caja del padre (que tiene que tener su borderRadius en `radio`) y va debajo
// del contenido: el padre lo pinta como primer hijo. Con relleno={false}, solo el contorno de luz: la
// opción elegida del selector de modo, una "lente" oscura dentro de la barra (como la cámara de iOS).
let siguienteId = 0;
export function CristalNavegacion({ radio, relleno: conRelleno = true }) {
  const [id] = useState(() => `nav-${siguienteId++}`);
  const [caja, setCaja] = useState(null);
  const relleno = leerDegradado(tokens.color.glassNav);
  const contorno = leerDegradado(tokens.color.glassBorder);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setCaja(e.nativeEvent.layout)}>
      {caja && (relleno || !conRelleno) && contorno ? (
        <Svg width={caja.width} height={caja.height}>
          <Defs>
            {/* En píxeles de la caja (userSpaceOnUse), con el ángulo de verdad, como en la web. */}
            {conRelleno ? (
              <LinearGradient id={`${id}-relleno`} gradientUnits="userSpaceOnUse" {...lineaEnPixeles(relleno.grados, caja.width, caja.height)}>
                {relleno.paradas.map((p) => (
                  <Stop key={p.offset} offset={p.offset} {...propsParada(p.color)} />
                ))}
              </LinearGradient>
            ) : null}
            <LinearGradient id={`${id}-contorno`} gradientUnits="userSpaceOnUse" {...lineaEnPixeles(contorno.grados, caja.width, caja.height)}>
              {contorno.paradas.map((p) => (
                <Stop key={p.offset} offset={p.offset} {...propsParada(p.color)} />
              ))}
            </LinearGradient>
          </Defs>
          {/* El relleno y, encima, el trazo de 1 px, medio píxel hacia dentro para que no se corte. */}
          {conRelleno ? <Rect width={caja.width} height={caja.height} rx={Math.min(radio, caja.height / 2)} fill={`url(#${id}-relleno)`} /> : null}
          <Rect
            x={0.5}
            y={0.5}
            width={caja.width - 1}
            height={caja.height - 1}
            rx={Math.max(0, Math.min(radio, caja.height / 2) - 0.5)}
            fill="none"
            stroke={`url(#${id}-contorno)`}
            strokeWidth={1}
          />
        </Svg>
      ) : null}
    </View>
  );
}

// La sombra (shadow-glass: 0 8px 24px -8px, negro al 60 %), solo para lo que flota (barras,
// MiniSesion, descanso). En las tarjetas de una lista larga, el iPhone la recalcula al desplazar y
// sobre el fondo oscuro casi no se ve.
export const sombraCristal = { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } };
