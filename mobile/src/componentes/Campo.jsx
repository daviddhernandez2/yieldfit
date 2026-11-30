import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { tokens, fuente } from '@/tema/index.js';

// Campo de texto con su etiqueta (bloque 12a): el Input de la web traducido. 48 de alto como
// mínimo (zona táctil del design system), radius-md, y en foco el borde verde suave
// (color-field-focus), como el "foco suave en campos" del tema Premium.
export default function Campo({ etiqueta, ...props }) {
  const [enFoco, setEnFoco] = useState(false);
  return (
    <View style={estilos.envoltorio}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        style={[estilos.campo, enFoco && estilos.campoEnFoco]}
        placeholderTextColor={tokens.color.textMuted}
        selectionColor={tokens.color.accent}
        onFocus={() => setEnFoco(true)}
        onBlur={() => setEnFoco(false)}
        accessibilityLabel={etiqueta}
        {...props}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  envoltorio: { gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  campo: {
    ...fuente(),
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  campoEnFoco: { borderColor: tokens.color.fieldFocus },
});
