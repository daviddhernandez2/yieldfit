import { Platform } from 'react-native';
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, font, foregroundStyle, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';

// Live Activity del descanso (bloque 12a, paso 4): la cuenta atrás en la pantalla bloqueada y en la
// Dynamic Island. Diseño mínimo para la prueba de viabilidad; el definitivo se diseña en el design
// system en el bloque 12.
//
// OJO, esto NO es un componente normal de la app. La directiva 'widget' hace que, al compilar, la
// función se convierta en TEXTO y se ejecute aparte, dentro de la extensión de iOS que pinta la
// actividad (Expo la traduce a SwiftUI). Por eso:
//   - no puede usar nada de fuera de la función: ni los tokens ni otras variables de la app. Los
//     colores le llegan en las props (src/descanso/index.js los saca de los tokens);
//   - las props viajan como JSON: las fechas llegan como números (milisegundos) y se convierten aquí.
//
// La cuenta atrás es un Text con timerInterval: la pinta el sistema, segundo a segundo, sin que la
// app esté abierta. Al llegar a 0 se queda en 0:00 (cambiarla con la app cerrada necesitaría push).
//
// Props: { inicio, fin (ms), rutina, siguiente, colores: { fondo, texto, secundario, acento } }.
const ActividadDescanso = (props) => {
  'widget';
  const intervalo = { lower: new Date(props.inicio), upper: new Date(props.fin) };
  const cuenta = (tamano) => (
    <Text
      timerInterval={intervalo}
      countsDown
      modifiers={[font({ size: tamano, weight: 'semibold', design: 'monospaced' }), monospacedDigit(), foregroundStyle(props.colores.acento)]}
    />
  );
  const icono = <Image systemName="timer" modifiers={[foregroundStyle(props.colores.acento)]} />;

  return {
    banner: (
      <HStack spacing={12} modifiers={[padding({ all: 16 }), activityBackgroundTint(props.colores.fondo)]}>
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(props.colores.secundario)]}>{`Descanso · ${props.rutina}`}</Text>
          <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(props.colores.texto)]}>{props.siguiente}</Text>
        </VStack>
        <Spacer />
        {cuenta(34)}
      </HStack>
    ),
    compactLeading: icono,
    compactTrailing: cuenta(14),
    minimal: icono,
    expandedLeading: icono,
    expandedTrailing: cuenta(28),
    expandedBottom: (
      <Text modifiers={[font({ size: 13 }), foregroundStyle(props.colores.secundario)]}>{`Siguiente: ${props.siguiente}`}</Text>
    ),
  };
};

// Solo iOS: en Android no hay Live Activities (allí será la notificación fija con cuenta atrás).
export default Platform.OS === 'ios' ? createLiveActivity('ActividadDescanso', ActividadDescanso) : null;
