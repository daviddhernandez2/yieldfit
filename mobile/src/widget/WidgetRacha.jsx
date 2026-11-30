import { Platform } from 'react-native';
import { Circle, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, monospacedDigit, strokeBorder } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import { COLORES_WIDGET } from './colores.js';

// Widget Racha de la pantalla de inicio (bloque 12a, paso 5): las semanas seguidas entrenando, como
// el widget Racha del Dashboard de la web y con sus mismos textos (compartido/actividad.js).
//
// Igual que la Live Activity del descanso, esto NO es un componente normal: la directiva 'widget'
// lo convierte en texto que se ejecuta dentro de la extensión de iOS (Expo lo traduce a SwiftUI).
// No puede importar nada de la app: los textos y los colores le llegan en las props, ya preparados
// (src/widget/datosWidget.js y src/widget/index.js). Tampoco tiene la fuente Geist (la extensión
// no la incluye): usa la del sistema, con cifras monoespaciadas como Geist Mono.
//
// Dos tamaños, como P y M en la web:
//   - pequeño: etiqueta, llama con la cifra y el pie ("semanas seguidas", "Entrena esta semana"…);
//   - mediano: etiqueta y aviso arriba, la cifra con su unidad y una fila con las últimas semanas
//     (círculo verde si entrenaste esa semana; la última es la actual).
// La llama es la LlamaRacha de la web (tarjeta Racha): encendida, a medio encender o apagada, como
// imagen que la app deja en la carpeta compartida (src/widget/llamas.js). Si aún no está, el símbolo
// del sistema, para no dejar el hueco.
// Semanas (tamaño M): círculos de 12 con 8 de hueco, llenos si entrenaste; la actual (la última),
// con un anillo verde, gris si la racha está rota.
//
// Props: { conSesion, estado, pequeno, mediano, semanas: [boolean], llama (URL), colores }.
const WidgetRacha = (props, entorno) => {
  'widget';
  const c = props.colores;
  const fondo = containerBackground(c.fondo, 'widget');
  const etiqueta = (texto) => (
    <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(c.secundario), lineLimit(1)]}>{texto}</Text>
  );

  if (!props.conSesion) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={[fondo]}>
        {etiqueta('Racha')}
        <Spacer />
        <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(c.texto)]}>Inicia sesión en Yield Fit</Text>
      </VStack>
    );
  }

  const llama = props.llama ? (
    <Image uiImage={props.llama} modifiers={[frame({ width: 32, height: 32 })]} />
  ) : (
    <Image systemName="flame" modifiers={[font({ size: 26 }), foregroundStyle(props.estado === 'rota' ? c.secundario : c.acento)]} />
  );
  const cifra = (t) =>
    t.cifra ? (
      <Text modifiers={[font({ size: 32, weight: 'semibold', design: 'monospaced' }), monospacedDigit(), foregroundStyle(c.texto)]}>{t.cifra}</Text>
    ) : (
      <Text modifiers={[font({ size: 17, weight: 'medium' }), foregroundStyle(c.secundario)]}>Sin racha</Text>
    );

  if (entorno.widgetFamily === 'systemMedium') {
    const t = props.mediano;
    return (
      <VStack alignment="leading" spacing={12} modifiers={[fondo]}>
        <HStack>
          {etiqueta(t.etiqueta)}
          <Spacer />
          {t.dato ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.secundario), lineLimit(1)]}>{t.dato}</Text> : null}
        </HStack>
        <HStack spacing={8}>
          {llama}
          {cifra(t)}
          {t.cifra && t.unidad ? <Text modifiers={[font({ size: 15 }), foregroundStyle(c.secundario)]}>{t.unidad}</Text> : null}
          <Spacer />
        </HStack>
        <Spacer />
        <HStack spacing={8}>
          {props.semanas.map((lleno, i) =>
            i === props.semanas.length - 1 && !lleno ? (
              <Circle
                key={i}
                modifiers={[frame({ width: 12, height: 12 }), strokeBorder({ content: props.estado === 'rota' ? c.secundario : c.acento, style: { lineWidth: 1.5 } })]}
              />
            ) : (
              <Circle key={i} modifiers={[frame({ width: 12, height: 12 }), foregroundStyle(lleno ? c.acento : c.vacio)]} />
            )
          )}
          <Spacer />
        </HStack>
      </VStack>
    );
  }

  const t = props.pequeno;
  return (
    <VStack alignment="leading" spacing={8} modifiers={[fondo]}>
      {etiqueta(t.etiqueta)}
      <HStack spacing={6}>
        {llama}
        {cifra(t)}
      </HStack>
      <Spacer />
      {t.pie ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.secundario), lineLimit(2)]}>{t.pie}</Text> : null}
    </VStack>
  );
};

// Solo iOS de momento (Android, en el 12b). El nombre tiene que coincidir con el de app.config.js.
// Lo que muestra antes de que la app escriba nada: "Inicia sesión".
export default Platform.OS === 'ios' ? createWidget('Racha', WidgetRacha, { conSesion: false, colores: COLORES_WIDGET }) : null;
