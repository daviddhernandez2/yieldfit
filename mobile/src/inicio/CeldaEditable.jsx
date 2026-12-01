import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuenteMono } from '@/tema/index.js';

// Un widget en el modo edición del Inicio (bloque 12c), como CeldaEditable en la web (tarjeta
// "Editar dashboard" del design system): el widget atenuado (su nombre sigue a la vista, y no se
// puede tocar nada de dentro) y abajo su barra (surface-3, en píldora):
//   - el asa para arrastrarlo: solo el asa arrastra, así deslizar el resto de la tarjeta hace scroll;
//   - los tamaños que permite el catálogo, el actual en verde (si solo hay uno, no salen);
//   - quitar, en rojo tonal.
// Botones de 28 px con zona táctil de 44.
// Mientras se arrastra, su sitio queda marcado en verde suave (origen) y el widget sobre el que se
// soltaría lleva un anillo verde (destino). El arrastre lo lleva el Inicio: aquí solo se le pasan
// al asa los manejadores del gesto (asa = panHandlers de un PanResponder).
// Props: nombre, tamano, tamanos, asa, origen, destino, onTamano(t), onQuitar(), children.

// El asa: seis puntos, como el IconAsa de la web (no es un icono de trazo del sistema: es un agarre).
const Asa = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24">
    {[6, 12, 18].map((y) => [9, 15].map((x) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={tokens.color.textMuted} />))}
  </Svg>
);

export default function CeldaEditable({ nombre, tamano, tamanos, asa, origen = false, destino = false, onTamano, onQuitar, children }) {
  return (
    <View style={[estilos.celda, origen && estilos.origen, destino && estilos.destino]}>
      <View style={[estilos.contenido, origen && estilos.oculto]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {children}
      </View>
      {/* La barra sigue montada mientras se arrastra (solo se oculta): el asa es la vista que tiene
          el dedo, y si desapareciera, el gesto se cortaría nada más empezar. */}
      <View style={[estilos.barra, origen && estilos.oculto]}>
        <View {...asa} style={estilos.boton} accessible accessibilityRole="adjustable" accessibilityLabel={`Mover ${nombre}`} hitSlop={8}>
          <Asa />
        </View>
        <View style={estilos.tamanos} accessibilityLabel={`Tamaño de ${nombre}`}>
          {tamanos.length > 1
            ? tamanos.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => onTamano(t)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Tamaño ${t}`}
                  accessibilityState={{ selected: t === tamano }}
                  style={[estilos.boton, t === tamano && estilos.tamanoActual]}
                >
                  <Text style={[estilos.textoTamano, t === tamano && estilos.textoTamanoActual]}>{t}</Text>
                </Pressable>
              ))
            : null}
        </View>
        <Pressable onPress={onQuitar} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Quitar ${nombre}`} style={[estilos.boton, estilos.quitar]}>
          <Icono nombre="cerrar" tam={14} color={tokens.color.error} />
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  celda: { flex: 1, borderRadius: tokens.radio.lg },
  contenido: { flex: 1 },
  oculto: { opacity: 0 },
  // El sitio del que sale el widget: verde suave con borde discontinuo.
  origen: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  // Donde caería: anillo verde de 2 px.
  destino: { borderWidth: 2, borderColor: tokens.color.accent, margin: -2 },
  barra: {
    position: 'absolute',
    left: tokens.espacio.sm,
    right: tokens.espacio.sm,
    bottom: tokens.espacio.sm,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.xs,
    paddingHorizontal: tokens.espacio.xs,
    backgroundColor: tokens.color.surface3,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  boton: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  tamanos: { flex: 1, flexDirection: 'row', gap: 2, minWidth: 0 },
  tamanoActual: { backgroundColor: tokens.color.accentSoft, borderWidth: 1, borderColor: tokens.color.accentMedium },
  textoTamano: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoTamanoActual: { color: tokens.color.accent },
  quitar: { backgroundColor: tokens.color.dangerFill, borderWidth: 1, borderColor: tokens.color.dangerBorder },
});

