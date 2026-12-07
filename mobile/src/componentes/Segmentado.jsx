import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Control segmentado (bloque 13b), como client/src/components/Segmentado en la web: una píldora
// sobre surface-2 con las opciones a partes iguales; la elegida, como un chip primario
// (color-accent-medium con borde verde). Opciones de 40 px dentro de 4 de relleno: 48 de zona táctil.
// Lo usan el modo del Perfil, el día del registro de peso y las pestañas del ejercicio.
// Props: etiqueta (para el lector), opciones [{ value, label }], valor, onCambiar(valor),
// anchoCompleto (toda la fila; si no, se ajusta al contenido con un mínimo de 240) y pestanas
// (se anuncian como pestañas en lugar de como un grupo de radios).
export default function Segmentado({ etiqueta, opciones, valor, onCambiar, anchoCompleto = false, pestanas = false }) {
  return (
    <View
      style={[estilos.segmentado, anchoCompleto ? estilos.anchoCompleto : estilos.ajustado]}
      accessibilityRole={pestanas ? 'tablist' : 'radiogroup'}
      accessibilityLabel={etiqueta}
    >
      {opciones.map((o) => {
        const elegida = o.value === valor;
        return (
          <Pressable
            key={o.value}
            onPress={() => !elegida && onCambiar(o.value)}
            accessibilityRole={pestanas ? 'tab' : 'radio'}
            accessibilityState={pestanas ? { selected: elegida } : { checked: elegida }}
            style={[estilos.opcion, elegida && estilos.elegida]}
          >
            <Text style={[estilos.texto, elegida && estilos.textoElegida]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  segmentado: { flexDirection: 'row', gap: tokens.espacio.xs, padding: tokens.espacio.xs, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface2 },
  anchoCompleto: { alignSelf: 'stretch' },
  ajustado: { alignSelf: 'center', minWidth: 240 },
  opcion: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: 'transparent' },
  elegida: { borderColor: tokens.color.borderAccent, backgroundColor: tokens.color.accentMedium },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  textoElegida: { color: tokens.color.text },
});
