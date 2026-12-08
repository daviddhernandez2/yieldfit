import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// RadioGroup del design system (bloque 12c, sacado del registro): píldoras táctiles del mismo ancho,
// de 48 de alto; la elegida, en verde. Lo usan el género del registro y el esfuerzo en Perfil.
// Props: etiqueta, opcional (añade "(opcional)"), opciones [{ value, label }], valor, onCambiar(valor),
// desmarcable (tocar la elegida la quita: el género es opcional), error.
export default function RadioGrupo({ etiqueta, opcional = false, opciones, valor, onCambiar, desmarcable = false, error }) {
  return (
    <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      <Text style={estilos.etiqueta}>
        {etiqueta}
        {opcional ? <Text style={estilos.opcional}> (opcional)</Text> : null}
      </Text>
      <View style={estilos.opciones}>
        {opciones.map((o) => {
          const elegida = valor === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onCambiar(elegida && desmarcable ? '' : o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida }}
              style={[estilos.opcion, elegida && estilos.opcionElegida]}
            >
              <Text style={[estilos.opcionTexto, elegida && estilos.opcionTextoElegida]} numberOfLines={1}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // 8 entre la etiqueta y los botones (en la web, 4): en el iPhone quedaba pegada (David, 2026-12-08).
  grupo: { gap: tokens.espacio.sm },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcional: { color: tokens.color.textMuted },
  opciones: { flexDirection: 'row', gap: tokens.espacio.sm },
  opcion: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border },
  opcionElegida: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  opcionTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcionTextoElegida: { color: tokens.color.accent },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
