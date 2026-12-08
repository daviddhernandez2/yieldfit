import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CristalNavegacion } from '@/componentes/Cristal.jsx';
import { FondoPrimario } from '@/componentes/Boton.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Control segmentado (bloque 13b), como client/src/components/Segmentado en la web: una píldora
// sobre surface-2 con las opciones a partes iguales; la elegida, como un chip primario
// (color-accent-medium con borde verde). Opciones de 40 px dentro de 4 de relleno: 48 de zona táctil.
// Lo usan el modo del Perfil, el día del registro de peso y las pestañas del ejercicio.
// Props: etiqueta (para el lector), opciones [{ value, label }], valor, onCambiar(valor),
// anchoCompleto (toda la fila; si no, se ajusta al contenido con un mínimo de 240), pestanas
// (se anuncian como pestañas en lugar de como un grupo de radios) y cristal (David, 2026-12-08; solo el
// modo Lite/Pro): la barra con el cristal de la navegación y la elegida como una lente, un hueco oscuro
// (color-glass-nav-selected) con el contorno de luz, como la cámara de iOS. `destacada`: el valor que,
// elegido, va como el botón primario (cristal oscuro con borde de luz verde); así Pro se ve en verde y
// Lite no (el verde es "todo activado", como en PastillaModo).
export default function Segmentado({ etiqueta, opciones, valor, onCambiar, anchoCompleto = false, pestanas = false, cristal = false, destacada }) {
  return (
    <View
      style={[estilos.segmentado, cristal && estilos.segmentadoCristal, anchoCompleto ? estilos.anchoCompleto : estilos.ajustado]}
      accessibilityRole={pestanas ? 'tablist' : 'radiogroup'}
      accessibilityLabel={etiqueta}
    >
      {cristal ? <CristalNavegacion radio={tokens.radio.pill} /> : null}
      {opciones.map((o) => {
        const elegida = o.value === valor;
        const verde = cristal && elegida && o.value === destacada;
        return (
          <Pressable
            key={o.value}
            onPress={() => !elegida && onCambiar(o.value)}
            accessibilityRole={pestanas ? 'tab' : 'radio'}
            accessibilityState={pestanas ? { selected: elegida } : { checked: elegida }}
            style={[estilos.opcion, elegida && (verde ? null : cristal ? estilos.elegidaCristal : estilos.elegida)]}
          >
            {verde ? <FondoPrimario /> : cristal && elegida ? <CristalNavegacion radio={tokens.radio.pill} relleno={false} /> : null}
            <Text style={[estilos.texto, elegida && estilos.textoElegida, verde && estilos.textoVerde]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  segmentado: { flexDirection: 'row', gap: tokens.espacio.xs, padding: tokens.espacio.xs, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface2 },
  // El relleno y el contorno los pinta el SVG del cristal; el borde se queda transparente para no mover medidas.
  segmentadoCristal: { borderColor: 'transparent', backgroundColor: 'transparent' },
  anchoCompleto: { alignSelf: 'stretch' },
  ajustado: { alignSelf: 'center', minWidth: 240 },
  opcion: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: 'transparent' },
  elegida: { borderColor: tokens.color.borderAccent, backgroundColor: tokens.color.accentMedium },
  texto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  textoElegida: { color: tokens.color.text },
  elegidaCristal: { backgroundColor: tokens.color.glassNavSelected },
  textoVerde: { color: tokens.color.onAction },
});
