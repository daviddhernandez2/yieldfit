import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono';
import { configApi } from '@/api/config.js';
import { DialogoHost } from '@/componentes/Dialogo.jsx';
import AvisoDespertando from '@/componentes/AvisoDespertando.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Raíz de la app (bloque 12a). Con Expo Router, cada archivo de app/ es una pantalla y este
// _layout envuelve a todas: carga las fuentes, comprueba la URL de la API y pinta la pila de
// pantallas (Stack) con el fondo del tema.

// La pantalla de arranque se queda hasta que las fuentes estén listas: sin esto, el primer
// fotograma saldría con la fuente del sistema y luego "saltaría" a Geist.
SplashScreen.preventAutoHideAsync();

export default function Raiz() {
  const [fuentesListas, errorFuentes] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono_400Regular });

  useEffect(() => {
    if (fuentesListas || errorFuentes) SplashScreen.hideAsync();
  }, [fuentesListas, errorFuentes]);

  if (!fuentesListas && !errorFuentes) return null;

  // URL de la API que no vale para esta variante (p. ej. producción en desarrollo): no se arranca.
  if (!configApi.ok) {
    return (
      <View style={estilos.error}>
        <Text style={estilos.errorTitulo}>No se puede arrancar</Text>
        <Text style={estilos.errorTexto}>{configApi.motivo}</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.color.bg } }}>
        {/* La vista ampliada del pictograma, encima de la sesión con su fondo oscurecido. */}
        <Stack.Screen name="pictograma" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      </Stack>
      {/* "Despertando el servidor" (12c): sale en cualquier pantalla si una petición tarda. */}
      <AvisoDespertando />
      {/* Los diálogos de confirmación (design system), encima de cualquier pantalla. */}
      <DialogoHost />
    </>
  );
}

const estilos = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center', gap: tokens.espacio.sm, padding: tokens.espacio.lg, backgroundColor: tokens.color.bg },
  errorTitulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.error },
  errorTexto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text },
});
