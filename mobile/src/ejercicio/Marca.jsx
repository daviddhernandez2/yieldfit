import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LARGO_MARCA, sugerenciasMarca } from '@compartido/ejercicios.js';
import { e } from './estilos.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Marca de la máquina (bloque 13b, D6) con autocompletado, como CampoMarca en la web: al escribir,
// una lista bajo el campo con las marcas que ya has escrito y "Usar «…» tal cual". Qué se sugiere lo
// decide compartido/ejercicios.js (sugerenciasMarca); aquí, el toque y la pintura. Opciones de 44 px.
export default function Marca({ value, onChange, marcas }) {
  const [abierta, setAbierta] = useState(false);
  const [enFoco, setEnFoco] = useState(false);
  const { opciones, talCual } = sugerenciasMarca(marcas, value);
  // Solo con alguna marca que sugerir: "tal cual" a solas no aporta nada.
  const items = opciones.length ? [...opciones, ...(talCual ? [{ talCual: true }] : [])] : [];
  const visible = abierta && items.length > 0;

  const elegir = (item) => {
    if (!item.talCual) onChange(item.marca);
    setAbierta(false);
  };

  return (
    <View style={estilos.envoltorio}>
      <Text style={estilos.etiqueta}>Marca de la máquina (opcional)</Text>
      <TextInput
        value={value}
        maxLength={LARGO_MARCA}
        autoCorrect={false}
        onChangeText={(t) => { onChange(t); setAbierta(true); }}
        onFocus={() => setEnFoco(true)}
        onBlur={() => { setEnFoco(false); setAbierta(false); }}
        placeholder="p. ej. Technogym"
        placeholderTextColor={tokens.color.textMuted}
        selectionColor={tokens.color.accent}
        accessibilityLabel="Marca de la máquina"
        style={[estilos.campo, enFoco && estilos.enFoco]}
      />
      {visible ? (
        <View style={estilos.sugerencias} accessibilityLabel="Marcas que ya has escrito">
          {items.map((item, i) => (
            <Pressable
              key={item.talCual ? 'tal-cual' : item.marca}
              onPress={() => elegir(item)}
              accessibilityRole="button"
              style={({ pressed }) => [estilos.sugerencia, i > 0 && estilos.conLinea, pressed && estilos.pulsada]}
            >
              {item.talCual ? (
                <Text style={[estilos.sugerenciaTexto, estilos.apagado]}>Usar «{value.trim()}» tal cual</Text>
              ) : (
                <Text style={estilos.sugerenciaTexto}>
                  {item.marca.slice(0, item.inicio)}
                  <Text style={estilos.coincide}>{item.marca.slice(item.inicio, item.fin)}</Text>
                  {item.marca.slice(item.fin)}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={estilos.contador}>{value.length}/{LARGO_MARCA}</Text>
      <Text style={e.ayuda}>Solo en Máquinas, Máquinas de discos y Poleas. Te propone las que ya has escrito.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  envoltorio: { gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  campo: { ...fuente(), minHeight: 48, paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1, color: tokens.color.text, fontSize: tokens.letra.base },
  enFoco: { borderColor: tokens.color.fieldFocus },
  sugerencias: { overflow: 'hidden', borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.borderStrong, backgroundColor: tokens.color.surface2 },
  sugerencia: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.espacio.md },
  conLinea: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  pulsada: { backgroundColor: tokens.color.hover },
  sugerenciaTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  apagado: { color: tokens.color.textMuted },
  coincide: { color: tokens.color.accent },
  contador: { ...fuenteMono, alignSelf: 'flex-end', fontSize: tokens.letra.xs, color: tokens.color.textMuted },
});
