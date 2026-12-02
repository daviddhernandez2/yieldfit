import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Boton from '@/componentes/Boton.jsx';
import Campo from '@/componentes/Campo.jsx';
import { configApi } from '@/api/config.js';
import { tokens, fuente } from '@/tema/index.js';

// "¿Olvidaste tu contraseña?" (bloque 12c), como Recuperar en la web: pide el email y el servidor
// envía un enlace para elegir otra. El enlace abre la web (/restablecer): la contraseña nueva se
// elige allí y luego se entra en la app con ella. El mensaje de después es el mismo exista o no la
// cuenta (lo dice el servidor y aquí se enseña tal cual): no se dice si hay una cuenta con ese email.
// No hace falta sesión, así que no pasa por el cliente de la API con tokens.
export default function Recuperar() {
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState('');
  const [error, setError] = useState('');

  const enviar = async () => {
    setError('');
    setEnviando(true);
    try {
      const r = await fetch(`${configApi.url}/auth/forgot-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error(d?.message ?? 'No se ha podido enviar. Inténtalo de nuevo.');
      setEnviado(d?.message ?? '');
    } catch (e) {
      setError(e.message || 'No se ha podido enviar. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView style={estilos.contenido} behavior="padding">
        <Text style={estilos.titulo} accessibilityRole="header">Recuperar contraseña</Text>
        {enviado ? (
          <Text style={estilos.aviso} accessibilityLiveRegion="polite">
            {enviado} Revisa también la carpeta de spam. El enlace caduca en 30 minutos.
          </Text>
        ) : (
          <>
            <Text style={estilos.subtitulo}>Escribe el email de tu cuenta y te enviaremos un enlace para elegir una nueva.</Text>
            <View style={estilos.formulario}>
              <Campo etiqueta="Email" value={email} onChangeText={setEmail} placeholder="tu@email.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" autoFocus />
              {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
              <Boton texto={enviando ? 'Enviando...' : 'Enviar enlace'} onPress={enviar} desactivado={enviando || !email.trim()} anchoCompleto />
            </View>
          </>
        )}
        <Pressable onPress={() => router.back()} accessibilityRole="link" hitSlop={8} style={estilos.enlace}>
          <Text style={estilos.enlaceTexto}>
            <Text style={estilos.enlaceFuerte}>Volver a iniciar sesión</Text>
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { flex: 1, justifyContent: 'center', padding: tokens.espacio.lg, gap: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
  formulario: { gap: tokens.espacio.md, marginTop: tokens.espacio.lg },
  aviso: { ...fuente(), marginTop: tokens.espacio.md, padding: tokens.espacio.md, fontSize: tokens.letra.base, lineHeight: 22, color: tokens.color.text, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  enlace: { alignSelf: 'center', marginTop: tokens.espacio.lg },
  enlaceTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  enlaceFuerte: { ...fuente(tokens.peso.medium), color: tokens.color.accent },
});
