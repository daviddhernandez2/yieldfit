import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Boton from '@/componentes/Boton.jsx';
import Logotipo from '@/componentes/Logotipo.jsx';
import { configApi } from '@/api/config.js';
import { tokens, fuente } from '@/tema/index.js';

// Portada sin sesión (bloque 12c, paso 8): la de la web (Welcome) sin su fondo animado, por decisión
// de David: el logotipo arriba, el titular en el centro y abajo "Iniciar sesión" y "Registrarse", en
// GrupoBotones, sobre el fondo liso (color-bg). Se llega aquí después de la intro, al abrir la app
// sin sesión, y al cerrar sesión o eliminar la cuenta.
// Las secciones de debajo del titular de la web (qué hace la app) son de la página de presentación:
// en la app, que ya se ha instalado, no se ponen.
//
// Como en la web, al abrirla se despierta el servidor (arranque en frío de Render): cuando se llegue
// al inicio de sesión, lo normal es que ya esté arrancado. Si falla no importa.
export default function Portada() {
  useEffect(() => {
    fetch(`${configApi.url}/health`).catch(() => {});
  }, []);

  return (
    <SafeAreaView style={estilos.pantalla}>
      <View style={estilos.cabecera}>
        <Logotipo ancho={140} />
      </View>
      <View style={estilos.centro}>
        <Text style={estilos.titular} accessibilityRole="header">Registra, visualiza y progresa.</Text>
      </View>
      <View style={estilos.botones}>
        <Boton variante="outline" texto="Iniciar sesión" onPress={() => router.push('/login')} estilo={estilos.crece} />
        <Boton texto="Registrarse" onPress={() => router.push('/registro')} estilo={estilos.crece} />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { alignItems: 'center', paddingTop: tokens.espacio.xl },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: tokens.espacio.lg },
  // Como .headline en la web: 40 px (2,5 rem en el móvil), negrita, interletrado −0,03 em y alto de
  // línea 1,05, centrado.
  titular: { ...fuente(tokens.peso.bold), fontSize: 40, lineHeight: 42, letterSpacing: -1.2, textAlign: 'center', color: tokens.color.text },
  // GrupoBotones: lado a lado si caben; si no, apilados a ancho completo con la principal arriba.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm, padding: tokens.espacio.md },
  crece: { flexGrow: 1 },
});
