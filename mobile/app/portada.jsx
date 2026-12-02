import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Boton from '@/componentes/Boton.jsx';
import Logotipo from '@/componentes/Logotipo.jsx';
import { configApi } from '@/api/config.js';
import Dither from '@/portada/Dither.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Portada sin sesión (bloque 12c, paso 8): la de la web (Welcome): el logotipo arriba, el titular en
// el centro y abajo "Iniciar sesión" y "Registrarse", en GrupoBotones. Se llega aquí después de la
// intro, al abrir la app sin sesión, y al cerrar sesión o eliminar la cuenta.
// Desde el paso 11 (decisión de David), con el fondo animado de la web (Dither, src/portada/) y su
// degradado oscuro abajo, que en el móvil separa los botones de las ondas.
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
    <View style={estilos.pantalla}>
      <Dither />
      <DegradadoInferior />
      <SafeAreaView style={estilos.contenido}>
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
    </View>
  );
}

// El .hero::after de la web en el móvil: el 40 % de abajo se oscurece de transparente a negro al 85 %.
function DegradadoInferior() {
  return (
    <Svg style={estilos.degradado} pointerEvents="none">
      <Defs>
        <LinearGradient id="portadaAbajo" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0} />
          <Stop offset="0.4" stopColor="#000" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.85} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#portadaAbajo)" />
    </Svg>
  );
}

const estilos = StyleSheet.create({
  // Negro puro, como la intro y la portada de la web (DECISIONS 0048): es lo que hay bajo el Dither.
  pantalla: { flex: 1, backgroundColor: '#000' },
  contenido: { flex: 1 },
  degradado: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '40%' },
  cabecera: { alignItems: 'center', paddingTop: tokens.espacio.xl },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: tokens.espacio.lg },
  // Como .headline en la web: 40 px (2,5 rem en el móvil), negrita, interletrado −0,03 em y alto de
  // línea 1,05, centrado.
  titular: { ...fuente(tokens.peso.bold), fontSize: 40, lineHeight: 42, letterSpacing: -1.2, textAlign: 'center', color: tokens.color.text },
  // GrupoBotones: lado a lado si caben; si no, apilados a ancho completo con la principal arriba.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm, padding: tokens.espacio.md },
  crece: { flexGrow: 1 },
});
