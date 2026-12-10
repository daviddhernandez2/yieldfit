import { StyleSheet, Text, View } from 'react-native';
import AvisoConexion from '@/componentes/AvisoConexion.jsx';
import { tokens, fuente } from '@/tema/index.js';

// El título de una pestaña (bloque 12c): como el h1 de la web (2xl, negrita) y, a la derecha, una
// acción opcional. Va dentro del contenido, debajo de la cabecera de la app (CabeceraApp), que ya
// lleva las acciones; el margen a los lados lo pone el contenido. Debajo, el aviso "Sin conexión"
// cuando no hay red (bloque 14): así sale en todas las pestañas sin tocar cada una.
export default function Cabecera({ titulo, children }) {
  return (
    <>
      <View style={estilos.cabecera}>
        <Text style={estilos.titulo} accessibilityRole="header" numberOfLines={1}>{titulo}</Text>
        {children}
      </View>
      <AvisoConexion />
    </>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text, flexShrink: 1 },
});
