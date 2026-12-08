import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Icono from '@/componentes/Icono.jsx';
import { useDeslizarParaQuitar, ANCHO_QUITAR_FILA } from '@/sesion/FilaSerie.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Una serie al editar una sesión del historial (bloque 13-4c, tarjeta EditarSesion): número, peso,
// reps y, solo en Pro, la píldora Tipo. Como FilaSerie, pero sin check ni pastilla del descanso (en
// el historial todo está hecho) y sin "la vez anterior". Quitar, deslizando a la izquierda.
//   - Tipo: "Serie" (gris) o "Calent."; un toque cambia el tipo y la serie pasa a su grupo.
// Props: numero, calentamiento, serie, conTipo, onCambiar(cambios), onCambiarTipo, onQuitar.
export const ANCHO_TIPO = 80;

export default function FilaEdicion({ numero, calentamiento = false, serie, conTipo, onCambiar, onCambiarTipo, onQuitar }) {
  const deLaSerie = calentamiento ? `del calentamiento ${numero}` : `de la serie ${numero}`;
  const quitarTexto = `Quitar ${calentamiento ? 'el calentamiento' : 'la serie'} ${numero}`;
  const [foco, setFoco] = useState(null); // 'peso' | 'reps' | null
  const deslizar = useDeslizarParaQuitar();

  const quitar = () => {
    deslizar.cerrar();
    onQuitar();
  };

  return (
    <View
      accessibilityActions={[{ name: 'quitar', label: quitarTexto }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'quitar') onQuitar();
      }}
    >
      <Animated.View style={[estilos.quitar, { opacity: deslizar.opacidadQuitar }]}>
        <Pressable onPress={quitar} accessibilityRole="button" accessibilityLabel={quitarTexto} style={estilos.quitarBoton}>
          <Text style={estilos.quitarTexto}>Quitar</Text>
        </Pressable>
      </Animated.View>

      <Animated.View {...deslizar.manejadores} style={[estilos.fila, { transform: [{ translateX: deslizar.x }] }]}>
        <Text style={estilos.numero}>{numero}</Text>
        <TextInput
          style={[estilos.campo, foco === 'peso' && estilos.campoFoco]}
          value={serie.peso}
          onChangeText={(peso) => onCambiar({ peso })}
          onFocus={() => setFoco('peso')}
          onBlur={() => setFoco(null)}
          keyboardType="decimal-pad"
          placeholder="—"
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel={`Peso ${deLaSerie}`}
          selectionColor={tokens.color.accent}
        />
        <TextInput
          style={[estilos.campo, foco === 'reps' && estilos.campoFoco]}
          value={serie.reps}
          onChangeText={(reps) => onCambiar({ reps: reps.replace(/\D/g, '') })}
          onFocus={() => setFoco('reps')}
          onBlur={() => setFoco(null)}
          keyboardType="number-pad"
          placeholder="—"
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel={`Repeticiones ${deLaSerie}`}
          selectionColor={tokens.color.accent}
        />
        {conTipo ? (
          <Pressable
            onPress={onCambiarTipo}
            accessibilityRole="button"
            accessibilityLabel={calentamiento ? 'Tipo: calentamiento. Toca para pasarla a serie' : 'Tipo: serie. Toca para pasarla a calentamiento'}
            hitSlop={6}
            style={({ pressed }) => [estilos.tipo, pressed && estilos.tipoPulsado]}
          >
            <Text style={[estilos.tipoTexto, calentamiento && estilos.tipoCalentamiento]} numberOfLines={1}>
              {calentamiento ? 'Calent.' : 'Serie'}
            </Text>
            <Icono nombre="abajo" tam={12} />
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  // Sin fondo, como FilaSerie: el "Quitar" de detrás solo aparece (opacidad) al deslizar.
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, height: 52, paddingHorizontal: 6, borderRadius: tokens.radio.sm },
  numero: { ...fuenteMono, width: 24, fontSize: tokens.letra.sm, color: tokens.color.textMuted, textAlign: 'center' },
  campo: {
    ...fuenteMono,
    flex: 1,
    minWidth: 0,
    height: 44,
    paddingHorizontal: tokens.espacio.sm,
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: tokens.color.surface2,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
    textAlign: 'center',
  },
  campoFoco: { borderColor: tokens.color.borderAccent },
  // Tipo: 80 × 32, surface-2, en píldora.
  tipo: {
    width: ANCHO_TIPO,
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.espacio.xs,
    borderRadius: tokens.radio.pill,
    backgroundColor: tokens.color.surface2,
  },
  tipoPulsado: { opacity: 0.7 },
  tipoTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  tipoCalentamiento: { color: tokens.color.text },
  quitar: { ...StyleSheet.absoluteFill, alignItems: 'flex-end', justifyContent: 'center' },
  quitarBoton: {
    width: ANCHO_QUITAR_FILA - 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: tokens.color.dangerBorder,
    backgroundColor: tokens.color.dangerFill,
  },
  quitarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.error },
});
