import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Hoja que sube desde abajo (bloque 8c), como components/Hoja en la web: título, subtítulo opcional,
// la X y el contenido, que se desplaza si no cabe. Se cierra con la X, tocando fuera o con el gesto
// de volver (onRequestClose). Con el teclado abierto (la nota), sube con él.
// La de Fuerza (13e, HojaEjercicios) es la misma idea con su propio código; si aparece una tercera,
// conviene que use esta.
// Props: visible, titulo, subtitulo, onCerrar, children y desplazable (false mientras se arrastra una
// fila dentro, como en "Gestionar carpetas", para que la hoja no se desplace con el dedo).
//
// Solo se desplaza si el contenido no cabe (bloque 20): si no, el ScrollView se queda los toques que
// mueven un poco el dedo y el botón de debajo no se entera (en el mes de Personalizado, tocar un día
// "a veces no hacía nada").
export default function Hoja({ visible, titulo, subtitulo, onCerrar, children, desplazable = true }) {
  const [altoVisible, setAltoVisible] = useState(0);
  const [altoContenido, setAltoContenido] = useState(0);
  const noCabe = altoContenido > altoVisible + 1;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <KeyboardAvoidingView style={estilos.velo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" />
        <SafeAreaView edges={['bottom']} style={estilos.hoja}>
          <View style={estilos.cabecera}>
            <View style={estilos.titulos}>
              <Text style={estilos.titulo} accessibilityRole="header">
                {titulo}
              </Text>
              {subtitulo ? <Text style={estilos.subtitulo}>{subtitulo}</Text> : null}
            </View>
            <BotonIcono icono="cerrar" etiqueta="Cerrar" variante="sinFondo" onPress={onCerrar} />
          </View>
          <ScrollView
            scrollEnabled={desplazable && noCabe}
            alwaysBounceVertical={false}
            onLayout={(ev) => setAltoVisible(ev.nativeEvent.layout.height)}
            onContentSizeChange={(_ancho, alto) => setAltoContenido(alto)}
            contentContainerStyle={estilos.contenido}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: tokens.color.overlay },
  hoja: {
    maxHeight: '85%',
    paddingTop: tokens.espacio.md,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: tokens.color.border,
    borderTopLeftRadius: tokens.radio.lg,
    borderTopRightRadius: tokens.radio.lg,
  },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: tokens.espacio.sm, marginBottom: tokens.espacio.md },
  titulos: { flex: 1, minWidth: 0, gap: 2 },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  contenido: { gap: tokens.espacio.md, paddingBottom: tokens.espacio.lg },
});
