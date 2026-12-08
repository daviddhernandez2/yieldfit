import { StyleSheet, Text, View } from 'react-native';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import { MEDIDAS } from '@/inicio/medidas.js';
import { tokens, fuente } from '@/tema/index.js';

// La tarjeta de las secciones de Inicio (Volumen, 13d, y Fuerza, 13e): la anatomía de los widgets
// (cristal, cabecera de 20 px con la etiqueta en una pastilla y el dato), pero del alto de su
// contenido: no va en la retícula.
export default function TarjetaSeccion({ etiqueta, dato, children }) {
  return (
    <View style={estilos.tarjeta}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={estilos.cabecera}>
        <View style={estilos.pastilla}>
          <Text style={estilos.etiqueta} numberOfLines={1} accessibilityRole="header">
            {etiqueta}
          </Text>
        </View>
        {dato ? (
          <Text style={estilos.dato} numberOfLines={1}>
            {dato}
          </Text>
        ) : null}
      </View>
      <View style={estilos.contenido}>{children}</View>
    </View>
  );
}

// La tarjeta sin cabecera (la principal de Fuerza, que lleva el nombre del ejercicio).
export function TarjetaSinCabecera({ children, etiqueta }) {
  return (
    <View style={estilos.tarjeta} accessibilityLabel={etiqueta}>
      <ContornoCristal radio={tokens.radio.lg} />
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { padding: MEDIDAS.relleno, borderRadius: tokens.radio.lg, ...estiloCristal() },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.sm, minHeight: MEDIDAS.cabecera },
  pastilla: {
    flexShrink: 1,
    minWidth: 0,
    height: MEDIDAS.cabecera,
    justifyContent: 'center',
    paddingHorizontal: tokens.espacio.sm,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  dato: { ...fuente(), flexShrink: 0, fontSize: 13, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  contenido: { marginTop: tokens.espacio.md },
});
