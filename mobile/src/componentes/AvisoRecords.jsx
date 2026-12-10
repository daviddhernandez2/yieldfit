import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { formatKg } from '@compartido/formato.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import { tokens, fuente, fuenteMono, curvaEstandar } from '@/tema/index.js';

// Aviso de récords al terminar un entreno (bloque 12c): el AvisoRecords de la web, arriba del
// Historial. Tarjeta surface-1 con el borde verde de los récords, la marca PR y, por ejercicio, el
// 1RM estimado de antes y el nuevo. Entra desde un poco más abajo (como los diálogos), sin
// movimiento si el sistema lo pide. Se queda hasta que se cierra.
//
// Props: records [{ exerciseId, nombre, anterior, nuevo }] (al menos uno; anterior puede faltar si
// es la primera marca) y onCerrar(). provisional (bloque 14): los de un entreno que aún no se ha
// subido, calculados en el móvil: la marca "provisional" (borde discontinuo) y una nota.
export default function AvisoRecords({ records, onCerrar, provisional = false }) {
  const entrada = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) return entrada.setValue(1);
      Animated.timing(entrada, { toValue: 1, duration: tokens.movimiento.overlay, easing: curvaEstandar(Easing), useNativeDriver: true }).start();
    });
  }, [entrada]);

  const titulo = records.length === 1 ? `¡Nuevo récord en ${records[0].nombre}!` : `¡${records.length} récords nuevos!`;
  const y = entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  return (
    <Animated.View style={[estilos.aviso, { opacity: entrada, transform: [{ translateY: y }] }]} accessibilityLiveRegion="polite">
      <View style={estilos.cabecera}>
        <MarcaPR />
        <Text style={estilos.titulo} accessibilityRole="header">{titulo}</Text>
        {provisional ? <Text style={estilos.provisional}>provisional</Text> : null}
        <BotonIcono icono="cerrar" etiqueta="Cerrar el aviso" onPress={onCerrar} variante="sinFondo" />
      </View>
      <View style={estilos.lista}>
        {records.map((r) => (
          <View key={r.exerciseId ?? r.nombre} style={estilos.fila}>
            {/* Con un solo récord el nombre ya está en el título. */}
            {records.length > 1 ? <Text style={estilos.nombre}>{r.nombre}</Text> : null}
            <Text style={estilos.cifras}>
              <Text style={estilos.etiqueta}>1RM estimado </Text>
              {r.anterior != null ? `${formatKg(r.anterior)} → ` : ''}
              <Text style={estilos.nuevo}>{formatKg(r.nuevo)} kg</Text>
            </Text>
          </View>
        ))}
      </View>
      {provisional ? <Text style={estilos.nota}>Calculado en el móvil. Se confirma al subir el entreno.</Text> : null}
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    gap: tokens.espacio.sm,
    paddingTop: tokens.espacio.sm,
    paddingRight: tokens.espacio.sm,
    paddingBottom: tokens.espacio.md,
    paddingLeft: tokens.espacio.lg,
    backgroundColor: tokens.color.surface1,
    borderWidth: 1,
    borderColor: tokens.color.accentMedium,
    borderRadius: tokens.radio.lg,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.medium), flex: 1, minWidth: 0, fontSize: tokens.letra.base, color: tokens.color.text },
  lista: { gap: tokens.espacio.xs, paddingRight: tokens.espacio.md },
  // Nombre a la izquierda y cifras a la derecha; si no caben, las cifras bajan enteras.
  fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: tokens.espacio.md },
  nombre: { ...fuente(), flexShrink: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  cifras: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  etiqueta: { ...fuente() },
  nuevo: { color: tokens.color.accent },
  provisional: {
    ...fuente(), flexShrink: 0, overflow: 'hidden', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.pill,
    borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, fontSize: tokens.letra.xs, color: tokens.color.textMuted,
  },
  nota: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, paddingRight: tokens.espacio.md },
});
