import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ICONOS_RUTINA } from '@compartido/pictogramas.js';
import Miniatura from '@/componentes/Miniatura.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Selector del icono de una rutina (bloque 12c): el SelectorIcono de la web (tarjetas Pictograma y
// Miniatura). Una rejilla de 4 columnas con Miniaturas de 48 y "Sin icono" primero, porque es
// opcional; es la única con borde discontinuo. La elegida, con borde y fondo verdes. La lista sale de
// ICONOS_RUTINA (compartido/), la misma que valida el servidor.
// Props: valor (la clave o null), onCambiar(clave | null), etiqueta.
export default function SelectorIcono({ valor, onCambiar, etiqueta = 'Icono (opcional)' }) {
  const [ancho, setAncho] = useState(0);
  // 4 columnas iguales (como repeat(4, minmax(0, 1fr)) en la web), sin estirar la última fila.
  const columna = ancho ? (ancho - 3 * tokens.espacio.sm) / 4 : 0;
  const opciones = [[null, null, 'Sin icono'], ...Object.entries(ICONOS_RUTINA).map(([clave, [id, texto]]) => [clave, id, texto])];
  return (
    <View style={estilos.caja}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.rejilla} accessibilityRole="radiogroup" accessibilityLabel={etiqueta} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {opciones.map(([clave, id, texto]) => {
          const elegida = (valor ?? null) === clave;
          return (
            <Pressable
              key={clave ?? 'ninguno'}
              onPress={() => onCambiar(clave)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida }}
              accessibilityLabel={texto}
              style={[estilos.opcion, { width: columna }, elegida && estilos.elegida]}
            >
              <Miniatura id={id} tam={48} discontinua={!id} fondo={elegida ? 'transparent' : tokens.color.surface2} />
              <Text style={[estilos.texto, elegida && estilos.textoElegido]} numberOfLines={2}>{texto}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: tokens.espacio.xs },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  opcion: {
    alignItems: 'center',
    gap: tokens.espacio.xs,
    paddingVertical: tokens.espacio.sm,
    backgroundColor: tokens.color.surface1,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
  },
  elegida: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  texto: { ...fuente(), paddingHorizontal: tokens.espacio.xs, textAlign: 'center', fontSize: tokens.letra.xs, lineHeight: 15, color: tokens.color.textMuted },
  textoElegido: { color: tokens.color.accent },
});
