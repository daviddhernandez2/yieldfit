import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { leerDegradado, lineaEnPixeles, propsParada } from '@/tema/degradado.js';
import { tokens } from '@/tema/index.js';

// Cristal (bloque 12c, paso 10; tarjeta Cristal del design system, opción B elegida por David).
// Tres piezas que van juntas:
//   - FondoLuz: dos halos quietos detrás de la pantalla (verde arriba a la izquierda, gris azulado
//     abajo a la derecha). Sin algo detrás, el cristal se ve igual que un gris sólido.
//   - ContornoCristal: el borde de luz de 1 px en diagonal (color-glass-border; en verde,
//     color-glass-border-active, para lo activo). React Native no pinta degradados en un borde: se
//     dibuja con react-native-svg, como el del botón primario.
//   - estiloCristal: el relleno translúcido (color-glass); sombraCristal (shadow-glass), para lo que flota.
// Las tarjetas no llevan desenfoque de verdad (expo-blur): dentro de una lista que se desplaza va a
// tirones. Solo lo llevan las barras flotantes.

// Una pantalla con cristal lo pinta como primer hijo de su vista raíz (que sigue con color-bg):
// así, al apilar una pantalla encima, la de debajo no se transparenta.
export function FondoLuz() {
  const [caja, setCaja] = useState(null);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setCaja(e.nativeEvent.layout)}>
      {caja ? (
        <Svg width={caja.width} height={caja.height}>
          <Defs>
            {/* Los mismos halos que el radial-gradient de la tarjeta: centro, radios y se apagan al 70 %. */}
            <RadialGradient id="halo-verde" cx="0.08" cy="0.04" rx="0.6" ry="0.4" fx="0.08" fy="0.04">
              <Stop offset="0" {...propsParada(tokens.color.glowAccent)} />
              <Stop offset="0.7" stopColor={propsParada(tokens.color.glowAccent).stopColor} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="halo-frio" cx="1" cy="0.92" rx="0.7" ry="0.45" fx="1" fy="0.92">
              <Stop offset="0" {...propsParada(tokens.color.glowCool)} />
              <Stop offset="0.7" stopColor={propsParada(tokens.color.glowCool).stopColor} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={caja.width} height={caja.height} fill="url(#halo-verde)" />
          <Rect width={caja.width} height={caja.height} fill="url(#halo-frio)" />
        </Svg>
      ) : null}
    </View>
  );
}

// El borde de luz, encima de la superficie que lo lleva (que tiene que tener su borderRadius en
// `radio`). Se mide a sí mismo: ocupa toda la caja del padre.
let siguienteId = 0;
export function ContornoCristal({ radio, activo = false }) {
  const [id] = useState(() => `contorno-${siguienteId++}`);
  const [caja, setCaja] = useState(null);
  const degradado = leerDegradado(activo ? tokens.color.glassBorderActive : tokens.color.glassBorder);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setCaja(e.nativeEvent.layout)}>
      {caja && degradado ? (
        <Svg width={caja.width} height={caja.height}>
          <Defs>
            {/* En píxeles de la caja (userSpaceOnUse), con el ángulo de verdad, como en la web. */}
            <LinearGradient id={id} gradientUnits="userSpaceOnUse" {...lineaEnPixeles(degradado.grados, caja.width, caja.height)}>
              {degradado.paradas.map((p) => (
                <Stop key={p.offset} offset={p.offset} {...propsParada(p.color)} />
              ))}
            </LinearGradient>
          </Defs>
          {/* El trazo de 1 px, medio píxel hacia dentro para que no se corte en el borde. */}
          <Rect
            x={0.5}
            y={0.5}
            width={caja.width - 1}
            height={caja.height - 1}
            rx={Math.max(0, Math.min(radio, caja.height / 2) - 0.5)}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={1}
          />
        </Svg>
      ) : null}
    </View>
  );
}

// El relleno translúcido. `activo`: el verde tonal de lo que está en marcha.
export const estiloCristal = (activo = false) => ({ backgroundColor: activo ? tokens.color.glassActive : tokens.color.glass });

// La sombra (shadow-glass: 0 8px 24px -8px, negro al 60 %), solo para lo que flota (barras,
// MiniSesion, descanso). En las tarjetas de una lista larga, el iPhone la recalcula al desplazar y
// sobre el fondo oscuro casi no se ve.
export const sombraCristal = { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } };
