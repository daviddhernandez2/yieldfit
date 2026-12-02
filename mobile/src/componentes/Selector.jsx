import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Desplegable (bloque 12c): la tarjeta Select del design system. Con el mismo aspecto que el campo
// de texto (Campo: 48 de alto, color-bg-elevated, borde, radius-md) y la flecha verde propia. En la
// web es un <select> nativo, que en el iPhone abre la rueda del sistema; aquí, al tocarlo, sube una
// hoja con las opciones (como el catálogo de widgets) y la elegida lleva la marca. Las opciones con
// `disabled` se ven pero no se eligen (p. ej. "Cardio (próximamente)").
// Props: etiqueta, valor, opciones [{ value, label, disabled? }], onCambiar(valor).
export default function Selector({ etiqueta, valor, opciones, onCambiar }) {
  const [abierto, setAbierto] = useState(false);
  const actual = opciones.find((o) => o.value === valor);
  const elegir = (o) => {
    setAbierto(false);
    if (o.value !== valor) onCambiar(o.value);
  };
  return (
    <View style={estilos.caja}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Pressable
        onPress={() => setAbierto(true)}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${actual?.label ?? 'sin elegir'}`}
        accessibilityHint="Abre la lista de opciones"
        style={({ pressed }) => [estilos.campo, pressed && estilos.campoPulsado]}
      >
        <Text style={estilos.valor} numberOfLines={1}>{actual?.label ?? ''}</Text>
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Polyline points="6 9 12 15 18 9" fill="none" stroke={tokens.color.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      <Modal visible={abierto} transparent animationType="slide" onRequestClose={() => setAbierto(false)}>
        <View style={estilos.velo}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar" />
          <SafeAreaView edges={['bottom']} style={estilos.hoja}>
            <Text style={estilos.titulo} accessibilityRole="header">{etiqueta}</Text>
            <ScrollView contentContainerStyle={estilos.lista}>
              {opciones.map((o) => {
                const elegida = o.value === valor;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => elegir(o)}
                    disabled={o.disabled}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: elegida, disabled: Boolean(o.disabled) }}
                    style={({ pressed }) => [estilos.opcion, pressed && estilos.opcionPulsada, o.disabled && estilos.desactivada]}
                  >
                    <Text style={[estilos.textoOpcion, elegida && estilos.textoElegido]}>{o.label}</Text>
                    {elegida ? <Icono nombre="hecho" tam={18} color={tokens.color.accent} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1, minWidth: 0, gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.bgElevated,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
  },
  campoPulsado: { borderColor: tokens.color.borderStrong },
  valor: { ...fuente(), flex: 1, fontSize: tokens.letra.base, color: tokens.color.text },
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: tokens.color.overlay },
  hoja: {
    maxHeight: '70%',
    paddingTop: tokens.espacio.lg,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: tokens.color.border,
    borderTopLeftRadius: tokens.radio.lg,
    borderTopRightRadius: tokens.radio.lg,
  },
  titulo: { ...fuente(tokens.peso.bold), marginBottom: tokens.espacio.sm, fontSize: tokens.letra.lg, color: tokens.color.text },
  lista: { paddingBottom: tokens.espacio.lg },
  opcion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm },
  opcionPulsada: { backgroundColor: tokens.color.hover },
  desactivada: { opacity: 0.45 },
  textoOpcion: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text },
  textoElegido: { ...fuente(tokens.peso.medium), color: tokens.color.accent },
});
