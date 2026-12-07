import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { e } from './estilos.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// "Cómo se hace" (bloque 13b, D12; v3.1), como FichaPreset en la web: la ficha del preset, de solo
// lectura, pintada como texto. La variante como párrafo, la técnica numerada en gris, los errores
// con un guion (el rojo es para errores de la app) y el porqué del perfil del preset.
//   - Lite: variante y técnica. Pro: también errores, perfil, referencias y "Ocultar ficha".
//   - Se oculta sola si el tipo ya no es el del preset, con "Mostrar" para verla igualmente.
//     "Ocultar ficha" es `fichaOculta`, un campo del ejercicio: se guarda con el resto.
export default function Ficha({ ficha, lite, oculta, tipoDistinto, tipoPreset, tipoActual, perfilPreset, onOcultar }) {
  const [verAunAsi, setVerAunAsi] = useState(false);

  if ((tipoDistinto && !verAunAsi) || oculta) {
    const porTipo = tipoDistinto && !verAunAsi;
    return (
      <View style={e.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        <View style={e.cabecera}>
          <Text style={e.titulo} accessibilityRole="header">Cómo se hace</Text>
          <Boton variante="ghost" tam="sm" texto="Mostrar" onPress={() => (porTipo ? setVerAunAsi(true) : onOcultar(false))} />
        </View>
        <Text style={e.ayuda}>
          {porTipo ? `La ficha es de la versión de «${tipoPreset}» y este ejercicio ahora es de «${tipoActual}».` : 'Ficha oculta. Vuelve a mostrarla cuando quieras.'}
        </Text>
      </View>
    );
  }

  const lista = (puntos, marca) =>
    puntos.map((t, i) => (
      <View key={t} style={estilos.punto}>
        <Text style={estilos.marca} accessibilityElementsHidden>{marca ?? i + 1}</Text>
        <Text style={estilos.puntoTexto}>{t}</Text>
      </View>
    ));

  return (
    <View style={e.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={e.cabecera}>
        <Text style={e.titulo} accessibilityRole="header">Cómo se hace</Text>
      </View>
      <Text style={estilos.variante}>{ficha.variante}</Text>
      <View>
        <Text style={e.metrica} accessibilityRole="header">Técnica</Text>
        <View style={estilos.lista}>{lista(ficha.tecnica)}</View>
      </View>
      {!lite ? (
        <>
          <View>
            <Text style={e.metrica} accessibilityRole="header">Errores comunes</Text>
            <View style={estilos.lista}>{lista(ficha.errores, '—')}</View>
          </View>
          {ficha.perfil ? (
            <View>
              <Text style={e.metrica} accessibilityRole="header">{perfilPreset ? `Por qué es ${perfilPreset}` : 'Perfil de resistencia'}</Text>
              <Text style={e.ayuda}>{ficha.perfil}</Text>
            </View>
          ) : null}
          {ficha.referencias?.length > 0 ? (
            <View>
              <Text style={e.metrica} accessibilityRole="header">Referencias</Text>
              {ficha.referencias.map((r) => <Text key={r} style={estilos.referencia}>{r}</Text>)}
            </View>
          ) : null}
          <View style={estilos.derecha}>
            <Boton variante="ghost" tam="sm" texto="Ocultar ficha" onPress={() => onOcultar(true)} />
          </View>
        </>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  variante: { ...fuente(), fontSize: tokens.letra.base, lineHeight: 25, color: tokens.color.text },
  lista: { gap: tokens.espacio.sm },
  // La marca en una columna de 20 px, Mono 12 en gris.
  punto: { flexDirection: 'row', gap: tokens.espacio.sm },
  marca: { ...fuenteMono, width: 20, paddingTop: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  puntoTexto: { ...fuente(), flex: 1, fontSize: tokens.letra.sm, lineHeight: 21, color: tokens.color.text },
  referencia: { ...fuente(), fontSize: tokens.letra.xs, lineHeight: 18, color: tokens.color.textMuted },
  derecha: { alignItems: 'flex-end' },
});
