import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { CURVA_PERFIL, VIEWBOX_CURVA } from '@compartido/curvasPerfil.js';
import { e } from './estilos.js';
import { tokens, fuente } from '@/tema/index.js';

// "Perfil de resistencia" (bloque 13b, D11; v3.1), como SeccionPerfil en la web: solo en Pro y con
// la preferencia activa. Una lista de opciones de 72 px: la curva en su recuadro de 64 × 48, el
// nombre y lo que significa, y un círculo de radio. Tocar la elegida la quita ("sin clasificar",
// que se guarda como null). Las opciones y sus textos vienen del servidor.
const nombre = (valor) => valor.charAt(0).toUpperCase() + valor.slice(1);

export default function PerfilResistencia({ valor, opciones, onChange }) {
  return (
    <View style={e.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={e.cabecera}>
        <Text style={e.titulo} accessibilityRole="header">Perfil de resistencia</Text>
        {!valor ? <Text style={e.ayuda}>sin clasificar</Text> : null}
      </View>
      <View style={estilos.lista} accessibilityRole="radiogroup" accessibilityLabel="Perfil de resistencia">
        {opciones.map((o) => {
          const elegido = valor === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(elegido ? null : o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegido }}
              accessibilityLabel={`${nombre(o.value)}: ${o.label}`}
              style={({ pressed }) => [estilos.opcion, elegido && estilos.elegida, pressed && estilos.pulsada]}
            >
              <View style={estilos.curvaCaja}>
                <Svg width={44} height={26} viewBox={VIEWBOX_CURVA}>
                  <Path d={CURVA_PERFIL[o.value]} fill="none" stroke={elegido ? tokens.color.accent : tokens.color.textMuted} strokeWidth={1.5} strokeLinecap="round" />
                </Svg>
              </View>
              <View style={estilos.texto}>
                <Text style={estilos.nombre}>{nombre(o.value)}</Text>
                <Text style={estilos.que}>{o.label}</Text>
              </View>
              <View style={[estilos.radio, elegido && estilos.radioElegido]}>
                {elegido ? <View style={estilos.radioPunto} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={e.ayuda}>Opcional. Toca el elegido otra vez para dejarlo sin clasificar. Describe al músculo primario.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: tokens.espacio.sm },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 72, paddingVertical: tokens.espacio.sm, paddingLeft: tokens.espacio.sm, paddingRight: tokens.espacio.md, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  elegida: { borderColor: tokens.color.borderAccent, backgroundColor: tokens.color.accentSoft },
  pulsada: { transform: [{ scale: 0.98 }] },
  curvaCaja: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.sm, backgroundColor: tokens.color.surface2 },
  texto: { flex: 1, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  que: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  radio: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: tokens.color.borderStrong },
  radioElegido: { borderColor: tokens.color.accent },
  radioPunto: { width: 10, height: 10, borderRadius: tokens.radio.pill, backgroundColor: tokens.color.accent },
});
