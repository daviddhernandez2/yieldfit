import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Miniatura from '@/componentes/Miniatura.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Vista ampliada de un pictograma (bloque 12): la de la web (PictogramaEjercicio, tarjeta
// Miniatura del design system) en el móvil.
//   - Tarjeta en surface-2, radius-lg y relleno space-md: la Miniatura ampliada va arriba, en
//     surface-1 (siempre un nivel distinto del de su contenedor) y concéntrica (24 − 16 = 8).
//   - La ✕ sin fondo, apoyada en la esquina superior derecha de la Miniatura.
//   - El nombre (dialog-title) y el grupo y el tipo en chips; si el tipo dice lo mismo que el
//     grupo, una vez.
//   - La tarjeta mide lo que la Miniatura más su relleno: un nombre largo se parte en líneas.
// Se abre encima de la sesión (presentation: 'transparentModal' en app/_layout.jsx) y se cierra con
// la ✕ o tocando fuera.
//
// Foco (revisión de diseño del bloque 10): al abrirse, el lector de pantalla va al nombre y no se
// queda en la fila de detrás (accessibilityViewIsModal); al cerrarla, iOS lo devuelve a lo que la
// abrió.
export default function Pictograma() {
  const { id, nombre, grupo, tipo } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const titulo = useRef(null);
  // El mismo cálculo que la Miniatura "ampliada": 280, o menos si la pantalla es estrecha.
  const lado = Math.min(280, width - 4 * tokens.espacio.md);

  useEffect(() => {
    if (titulo.current) AccessibilityInfo.sendAccessibilityEvent(titulo.current, 'focus');
  }, []);

  return (
    <View style={estilos.fondo}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} accessibilityLabel="Cerrar" accessibilityRole="button" />
      <View style={[estilos.tarjeta, { width: lado + 2 * tokens.espacio.md }]} accessibilityViewIsModal>
        <Miniatura id={id || null} tam="ampliada" etiqueta={nombre} fondo={tokens.color.surface1} />
        <View style={estilos.cerrar}>
          <BotonIcono icono="cerrar" etiqueta="Cerrar" onPress={() => router.back()} variante="sinFondo" />
        </View>
        <Text ref={titulo} style={estilos.nombre} accessibilityRole="header">{nombre}</Text>
        {grupo || tipo ? (
          <View style={estilos.chips}>
            {grupo ? <Text style={estilos.chip}>{grupo}</Text> : null}
            {tipo && tipo !== grupo ? <Text style={estilos.chip}>{tipo}</Text> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: tokens.espacio.md, backgroundColor: tokens.color.overlay },
  tarjeta: {
    alignItems: 'center',
    gap: tokens.espacio.md,
    padding: tokens.espacio.md,
    paddingBottom: tokens.espacio.lg,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface2,
  },
  cerrar: { position: 'absolute', top: tokens.espacio.md, right: tokens.espacio.md },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, letterSpacing: -0.2, color: tokens.color.text, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: tokens.espacio.sm },
  chip: {
    ...fuente(tokens.peso.medium),
    overflow: 'hidden',
    paddingVertical: tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.bgElevated,
    color: tokens.color.textMuted,
    fontSize: tokens.letra.sm,
  },
});
