import { useState } from 'react';
import { Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Application from 'expo-application';
import { SafeAreaView } from 'react-native-safe-area-context';
import Boton from '@/componentes/Boton.jsx';
import { api } from '@/api/sesion.js';
import { tokens, fuente } from '@/tema/index.js';
import { p } from './estilos.js';

// "Reportar un fallo" (bloque 12c), como FormularioReporte en la web: qué ha fallado, qué estabas
// haciendo (opcional) y, debajo, tal cual, lo que se envía solo (la pantalla, el tamaño y la app y
// el sistema). Mismos máximos que el modelo BugReport. El servidor guarda la app y el sistema de la
// cabecera User-Agent de la petición: aquí se pone exactamente lo que se enseña.
const MAX_DESCRIPCION = 2000;
const MAX_CONTEXTO = 1000;
const APP_Y_SISTEMA = `Yield Fit ${Application.nativeApplicationVersion ?? ''} (${Application.nativeBuildVersion ?? ''}) · iOS ${Platform.Version}`;

export default function ReportarFallo({ ruta, onCerrar }) {
  const [descripcion, setDescripcion] = useState('');
  const [contexto, setContexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');
  const [pantalla] = useState(() => {
    const { width, height } = Dimensions.get('window');
    return { ancho: Math.round(width), alto: Math.round(height) };
  });

  const enviar = async () => {
    if (!descripcion.trim()) return setError('Cuenta qué ha fallado.');
    setEnviando(true);
    setError('');
    try {
      const r = await api.pedir('/reports', { method: 'POST', headers: { 'User-Agent': APP_Y_SISTEMA }, body: JSON.stringify({ descripcion, contexto, ruta, pantalla }) });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'No se ha podido enviar. Inténtalo de nuevo.');
      }
      setEnviado(true);
    } catch (e) {
      setError(e.message || 'No se ha podido enviar. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
    return undefined;
  };
  const cerrar = () => !enviando && onCerrar();

  return (
    <Modal visible transparent animationType="slide" onRequestClose={cerrar}>
      <KeyboardAvoidingView style={estilos.velo} behavior="padding">
        <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} accessibilityLabel="Cerrar" />
        <SafeAreaView edges={['bottom']} style={estilos.hoja}>
          <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
            <Text style={p.titulo} accessibilityRole="header">Reportar un fallo</Text>
            {enviado ? (
              <>
                <Text style={estilos.texto} accessibilityLiveRegion="polite">Gracias, lo he recibido. Lo revisaré lo antes posible.</Text>
                <Boton texto="Cerrar" onPress={onCerrar} anchoCompleto />
              </>
            ) : (
              <>
                <View style={estilos.campo}>
                  <Text style={estilos.etiqueta}>¿Qué ha fallado?</Text>
                  <TextInput style={[estilos.area, { minHeight: 96 }]} value={descripcion} onChangeText={setDescripcion} maxLength={MAX_DESCRIPCION} multiline autoFocus selectionColor={tokens.color.accent} accessibilityLabel="¿Qué ha fallado?" />
                </View>
                <View style={estilos.campo}>
                  <Text style={estilos.etiqueta}>
                    ¿Qué estabas haciendo? <Text style={estilos.opcional}>(opcional)</Text>
                  </Text>
                  <TextInput style={[estilos.area, { minHeight: 56 }]} value={contexto} onChangeText={setContexto} maxLength={MAX_CONTEXTO} multiline selectionColor={tokens.color.accent} accessibilityLabel="¿Qué estabas haciendo? (opcional)" />
                </View>
                <View style={estilos.datos}>
                  <Text style={estilos.datosTitulo}>Se envía también</Text>
                  <Text style={estilos.dato}>Pantalla: {ruta}</Text>
                  <Text style={estilos.dato}>Tamaño: {pantalla.ancho} × {pantalla.alto}</Text>
                  <Text style={estilos.dato}>App y sistema: {APP_Y_SISTEMA}</Text>
                </View>
                {error ? <Text style={p.error} accessibilityRole="alert">{error}</Text> : null}
                <View style={p.botones}>
                  <Boton variante="outline" texto="Cancelar" onPress={onCerrar} desactivado={enviando} estilo={p.crece} />
                  <Boton texto={enviando ? 'Enviando…' : 'Enviar'} onPress={enviar} desactivado={enviando} estilo={p.crece} />
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: tokens.color.overlay },
  hoja: { maxHeight: '90%', backgroundColor: tokens.color.surface2, borderWidth: 1, borderBottomWidth: 0, borderColor: tokens.color.border, borderTopLeftRadius: tokens.radio.lg, borderTopRightRadius: tokens.radio.lg },
  contenido: { gap: tokens.espacio.md, padding: tokens.espacio.lg },
  texto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text },
  campo: { gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcional: { color: tokens.color.textMuted },
  area: { ...fuente(), padding: tokens.espacio.md, fontSize: tokens.letra.base, color: tokens.color.text, textAlignVertical: 'top', borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.md, backgroundColor: tokens.color.bgElevated },
  datos: { gap: 2, padding: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.surface1 },
  datosTitulo: { ...fuente(tokens.peso.medium), marginBottom: tokens.espacio.xs, fontSize: tokens.letra.sm, color: tokens.color.text },
  dato: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
});
