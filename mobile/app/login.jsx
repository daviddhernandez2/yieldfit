import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Campo from '@/componentes/Campo.jsx';
import Boton from '@/componentes/Boton.jsx';
import { configApi } from '@/api/config.js';
import { api } from '@/api/sesion.js';
import { ponerUsuario } from '@/datos/usuario.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Inicio de sesión (bloque 12a). Entra con el modo móvil de la auth (src/api/clienteApi.js): el
// token de renovación queda en el almacenamiento seguro del móvil. Abajo, en la variante de
// desarrollo, una línea dice si la app llega a la API de tu red de casa: es la prueba de que el
// permiso de red local de iOS funciona.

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
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);

  const entrar = async () => {
    setError('');
    setEntrando(true);
    try {
      const r = await api.iniciarSesion(email.trim(), password);
      if (r.ok) {
        ponerUsuario(r.user);
        router.replace('/rutinas');
      }
      else setError(r.mensaje);
    } catch {
      setError('No se puede conectar con el servidor.');
    } finally {
      setEntrando(false);
    }
  };

  useEffect(() => {
    comprobarServidor(configApi.url).then(setServidor);
  }, []);

  // Solo en desarrollo, para revisar la app en el simulador sin teclear: si Metro se arranca con
  // EXPO_PUBLIC_ENTRAR_COMO="correo contraseña" (en la línea de comandos, nunca en .env), rellena el
  // formulario con esa cuenta. Pensado para la del seed (dev@yieldfit.test), que ya es pública en
  // server/scripts/seed.js. En producción la variable no existe y esto no hace nada.
  useEffect(() => {
    const cuenta = process.env.EXPO_PUBLIC_ENTRAR_COMO;
    if (configApi.variante !== 'desarrollo' || !cuenta) return;
    const [correo, clave] = cuenta.split(' ');
    setEmail(correo ?? '');
    setPassword(clave ?? '');
  }, []);

  // …y entra en cuanto los dos campos están rellenos (una sola vez).
  const [autoIntentado, setAutoIntentado] = useState(false);
  useEffect(() => {
    if (autoIntentado || !process.env.EXPO_PUBLIC_ENTRAR_COMO || configApi.variante !== 'desarrollo' || !email || !password) return;
    setAutoIntentado(true);
    entrar();
  }, [email, password, autoIntentado]);

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView style={estilos.contenido} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={estilos.titulo}>Yield Fit</Text>
        <Text style={estilos.subtitulo}>Inicia sesión con tu cuenta.</Text>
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
          {/* Como en la web: el enlace a recuperar la contraseña, pequeño y a la derecha. */}
          <Pressable onPress={() => router.push('/recuperar')} accessibilityRole="link" hitSlop={8} style={estilos.olvido}>
            <Text style={estilos.olvidoTexto}>¿Olvidaste tu contraseña?</Text>
          </Pressable>
          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <Boton texto={entrando ? 'Entrando…' : 'Entrar'} onPress={entrar} desactivado={entrando || !email || !password} anchoCompleto />
          <Pressable onPress={() => router.push('/registro')} accessibilityRole="link" style={estilos.enlace} hitSlop={8}>
            <Text style={estilos.enlaceTexto}>
              ¿No tienes cuenta? <Text style={estilos.enlaceFuerte}>Crear cuenta</Text>
            </Text>
          </Pressable>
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
  olvido: { alignSelf: 'flex-end', marginTop: -tokens.espacio.sm },
  olvidoTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  enlace: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  enlaceTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  enlaceFuerte: { color: tokens.color.accent },
  servidor: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: tokens.espacio.xl },
});
