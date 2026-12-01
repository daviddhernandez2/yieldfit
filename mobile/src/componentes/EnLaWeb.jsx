import { Linking, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Cabecera from '@/componentes/Cabecera.jsx';
import Boton from '@/componentes/Boton.jsx';
import { URL_WEB } from '@/datos/enlaces.js';
import { tokens, fuente } from '@/tema/index.js';

// Pestaña que aún no está en la app (bloque 12c): mientras se construye, dice que esa parte está en
// la web y la abre en la misma sección. Se irá quitando pestaña a pestaña según avance el 12c.
export default function EnLaWeb({ titulo, ruta, texto }) {
  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <Cabecera titulo={titulo} />
      <View style={estilos.contenido}>
        <Text style={estilos.texto}>{texto} De momento está en la web.</Text>
        <Boton variante="outline" texto="Abrir en la web" onPress={() => Linking.openURL(`${URL_WEB}${ruta}`)} />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { padding: tokens.espacio.md, gap: tokens.espacio.md, alignItems: 'flex-start' },
  texto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
});
