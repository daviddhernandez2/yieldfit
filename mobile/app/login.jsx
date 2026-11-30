import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Campo from '@/componentes/Campo.jsx';
import BotonPrimario from '@/componentes/BotonPrimario.jsx';
import { configApi } from '@/api/config.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Inicio de sesión (bloque 12a, paso 1). De momento solo la pantalla: entrar llega en el paso 2,
// con la auth nativa en el servidor. Abajo, en la variante de desarrollo, una línea dice si la app
// llega a la API de tu red de casa: es la prueba de que el permiso de red local de iOS funciona.

// Pregunta a /api/health (sin auth ni base de datos) si el servidor responde, con 8 s de límite.
const comprobarServidor = async (url) => {
  const control = new AbortController();
  const plazo = setTimeout(() => control.abort(), 8000);
  try {
    const r = await fetch(`${url}/health`, { signal: control.signal });
    return r.ok ? 'conectada' : `responde ${r.status}`;
  } catch {
    return 'no responde';
  } finally {
    clearTimeout(plazo);
  }
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [servidor, setServidor] = useState('comprobando…');

  useEffect(() => {
    comprobarServidor(configApi.url).then(setServidor);
  }, []);

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView style={estilos.contenido} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={estilos.titulo}>Yield Fit</Text>
        <Text style={estilos.subtitulo}>Inicia sesión con tu cuenta de la web.</Text>
        <View style={estilos.formulario}>
          <Campo
            etiqueta="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
          />
          <Campo
            etiqueta="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
          <BotonPrimario texto="Entrar" desactivado />
        </View>
        {configApi.variante === 'desarrollo' && (
          <Text style={estilos.servidor}>
            API de desarrollo ({configApi.url}): {servidor}
          </Text>
        )}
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
  servidor: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: tokens.espacio.xl },
});
