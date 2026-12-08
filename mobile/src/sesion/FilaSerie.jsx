import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatCronometro } from '@compartido/formato.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import Icono from '@/componentes/Icono.jsx';
import Reloj from '@/sesion/Reloj.jsx';
import RellenoDescanso from '@/sesion/RellenoDescanso.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Una serie de la sesión activa (bloque 12; rediseñada en el 12c, paso 10, tarjeta SesionActiva):
// número, peso, reps, la pastilla del descanso y el check.
//   - Vacíos, peso y reps muestran en gris lo de la vez anterior; al marcar la serie, se rellenan
//     con eso (lo hace el reducer compartido, atajo de repetir).
//   - Campos surface-2 sin borde; el borde verde solo con el foco.
//   - La pastilla del descanso: el total en gris; al marcar la serie se enciende (cristal con borde
//     verde) y se carga de izquierda a derecha mientras baja la cuenta (RellenoDescanso). Al
//     llegar a cero late una vez. Tocarla en una serie hecha vuelve a empezar el descanso.
//   - Quitar la serie: deslizando la fila a la izquierda aparece "Quitar" (ya no hay una papelera
//     en cada fila). Con VoiceOver es una acción de la fila.
//   - El número (13c): un toque pasa la serie entre las normales y el calentamiento (zona táctil de
//     44); con VoiceOver, una acción de la fila. El del calentamiento no se pone verde al hacerla.
// Props: numero (dentro de su grupo), calentamiento, serie, anterior, descansoSegundos, descanso
// ({ inicio, fin } si el de esta serie está en marcha, o null), onCambiar(cambios), onAlternar,
// onAlternarTipo (null en Lite o con la preferencia apagada), onDescanso, onQuitar.
const ANCHO_PASTILLA = 64;
const ANCHO_QUITAR = 88;

export default function FilaSerie({ numero, calentamiento = false, serie, anterior, descansoSegundos, descanso, onCambiar, onAlternar, onAlternarTipo, onDescanso, onQuitar }) {
  const hecha = serie.completada;
  // "de la serie 2" o "del calentamiento 1", para VoiceOver.
  const deLaSerie = calentamiento ? `del calentamiento ${numero}` : `de la serie ${numero}`;
  const pasarA = calentamiento ? 'Pasar a series' : 'Pasar a calentamiento';
  const [foco, setFoco] = useState(null); // 'peso' | 'reps' | null
  const deslizar = useDeslizarParaQuitar();

  const quitar = () => {
    deslizar.cerrar();
    onQuitar();
  };

  return (
    <View
      accessibilityActions={[
        { name: 'quitar', label: `Quitar ${calentamiento ? 'el calentamiento' : 'la serie'} ${numero}` },
        ...(onAlternarTipo ? [{ name: 'tipo', label: pasarA }] : []),
      ]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'quitar') onQuitar();
        if (e.nativeEvent.actionName === 'tipo') onAlternarTipo?.();
      }}
    >
      {/* "Quitar", detrás de la fila: aparece al deslizarla. */}
      <Animated.View style={[estilos.quitar, { opacity: deslizar.opacidadQuitar }]}>
        <Pressable onPress={quitar} accessibilityRole="button" accessibilityLabel={`Quitar ${calentamiento ? 'el calentamiento' : 'la serie'} ${numero}`} style={estilos.quitarBoton}>
          <Text style={estilos.quitarTexto}>Quitar</Text>
        </Pressable>
      </Animated.View>

      <Animated.View {...deslizar.manejadores} style={[estilos.fila, hecha && estilos.filaHecha, { transform: [{ translateX: deslizar.x }] }]}>
        {onAlternarTipo ? (
          <Pressable
            onPress={onAlternarTipo}
            hitSlop={{ top: 4, bottom: 4, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={`${calentamiento ? 'Calentamiento' : 'Serie'} ${numero}. ${pasarA}`}
            style={estilos.numeroZona}
          >
            <Text style={[estilos.numero, hecha && !calentamiento && estilos.numeroHecha]}>{numero}</Text>
          </Pressable>
        ) : (
          <Text style={[estilos.numero, hecha && !calentamiento && estilos.numeroHecha]}>{numero}</Text>
        )}
        <TextInput
          style={[estilos.campo, foco === 'peso' && estilos.campoFoco]}
          value={serie.peso}
          onChangeText={(peso) => onCambiar({ peso })}
          onFocus={() => setFoco('peso')}
          onBlur={() => setFoco(null)}
          keyboardType="decimal-pad"
          placeholder={anterior?.peso != null ? String(anterior.peso).replace('.', ',') : '—'}
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel={anterior?.peso != null ? `Peso ${deLaSerie}. La vez anterior: ${anterior.peso} kg` : `Peso ${deLaSerie}`}
          selectionColor={tokens.color.accent}
        />
        <TextInput
          style={[estilos.campo, foco === 'reps' && estilos.campoFoco]}
          value={serie.reps}
          onChangeText={(reps) => onCambiar({ reps: reps.replace(/\D/g, '') })}
          onFocus={() => setFoco('reps')}
          onBlur={() => setFoco(null)}
          keyboardType="number-pad"
          placeholder={anterior?.reps != null ? String(anterior.reps) : '—'}
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel={anterior?.reps != null ? `Repeticiones ${deLaSerie}. La vez anterior: ${anterior.reps}` : `Repeticiones ${deLaSerie}`}
          selectionColor={tokens.color.accent}
        />
        {descansoSegundos > 0 || descanso ? (
          descanso ? (
            <PastillaActiva descanso={descanso} onPress={onDescanso} />
          ) : (
            <Pressable
              onPress={hecha ? onDescanso : undefined}
              disabled={!hecha}
              accessibilityRole="button"
              accessibilityLabel={`Descanso de ${formatCronometro(descansoSegundos)}${hecha ? '. Toca para empezarlo otra vez' : ''}`}
              style={estilos.pastilla}
            >
              <Text style={estilos.pastillaTexto}>{formatCronometro(descansoSegundos)}</Text>
            </Pressable>
          )
        ) : (
          <View style={{ width: ANCHO_PASTILLA }} />
        )}
        <Pressable onPress={onAlternar} accessibilityRole="checkbox" accessibilityState={{ checked: hecha }} accessibilityLabel={`${calentamiento ? 'Calentamiento' : 'Serie'} ${numero} hecha`} style={estilos.zonaMarcar}>
          <View style={[estilos.marcar, hecha && estilos.marcada]}>{hecha ? <Icono nombre="hecho" tam={16} color={tokens.color.accentText} /> : null}</View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

// La pastilla mientras cuenta: cristal con borde verde, el relleno que se carga y la cuenta
// en verde. Al llegar a cero, un latido (escala 1,08 y vuelta) que avisa sin sonido.
function PastillaActiva({ descanso, onPress }) {
  const escala = useRef(new Animated.Value(1)).current;
  const [terminado, setTerminado] = useState(Date.now() >= descanso.fin);
  useEffect(() => {
    setTerminado(Date.now() >= descanso.fin);
    const falta = descanso.fin - Date.now();
    if (falta <= 0) return undefined;
    const t = setTimeout(() => setTerminado(true), falta);
    return () => clearTimeout(t);
  }, [descanso.fin]);
  useEffect(() => {
    if (!terminado) return;
    Animated.sequence([
      Animated.timing(escala, { toValue: 1.08, duration: tokens.movimiento.overlay, useNativeDriver: true }),
      Animated.timing(escala, { toValue: 1, duration: tokens.movimiento.overlay, useNativeDriver: true }),
    ]).start();
  }, [terminado, escala]);

  return (
    <Reloj cada={500}>
      {(ahora) => {
        const resta = Math.max(0, Math.ceil((descanso.fin - ahora) / 1000));
        return (
          <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={resta > 0 ? `Descanso: quedan ${formatCronometro(resta)}` : 'Descanso terminado. Toca para empezarlo otra vez'}>
            <Animated.View style={[estilos.pastilla, estilos.pastillaActiva, { transform: [{ scale: escala }] }]}>
              <RellenoDescanso inicio={descanso.inicio} fin={descanso.fin} ancho={ANCHO_PASTILLA} color={tokens.color.accentMedium} ahora={ahora} />
              <ContornoCristal radio={tokens.radio.pill} activo />
              <Text style={[estilos.pastillaTexto, estilos.pastillaTextoActiva]}>{formatCronometro(resta)}</Text>
            </Animated.View>
          </Pressable>
        );
      }}
    </Reloj>
  );
}

// Deslizar la fila a la izquierda para ver "Quitar" (como las listas de iOS). Solo cuando el gesto
// es claramente horizontal: si no, sigue el scroll de la sesión. Pasada la mitad, se queda abierta.
function useDeslizarParaQuitar() {
  const x = useRef(new Animated.Value(0)).current;
  const abierta = useRef(false);
  const mover = (abrir) => {
    abierta.current = abrir;
    Animated.spring(x, { toValue: abrir ? -ANCHO_QUITAR : 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const desde = abierta.current ? -ANCHO_QUITAR : 0;
        x.setValue(Math.min(0, Math.max(-ANCHO_QUITAR * 1.2, desde + g.dx)));
      },
      onPanResponderRelease: (_, g) => mover((abierta.current ? -ANCHO_QUITAR : 0) + g.dx < -ANCHO_QUITAR / 2),
      onPanResponderTerminate: () => mover(false),
    })
  ).current;
  return {
    x,
    manejadores: pan.panHandlers,
    cerrar: () => mover(false),
    opacidadQuitar: x.interpolate({ inputRange: [-24, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
  };
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    height: 52,
    paddingHorizontal: 6,
    borderRadius: tokens.radio.sm,
  },
  // Hecha: solo el fondo verde tonal, sin borde.
  filaHecha: { backgroundColor: tokens.color.accentSoft },
  numero: { ...fuenteMono, width: 24, fontSize: tokens.letra.sm, color: tokens.color.textMuted, textAlign: 'center' },
  numeroHecha: { color: tokens.color.accent },
  // El número como botón: 24 de ancho en la fila y 44 de alto; hitSlop lo lleva a 44 de ancho.
  numeroZona: { width: 24, height: 44, justifyContent: 'center' },
  campo: {
    ...fuenteMono,
    flex: 1,
    minWidth: 0,
    height: 44,
    paddingHorizontal: tokens.espacio.sm,
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: tokens.color.surface2,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
    textAlign: 'center',
  },
  campoFoco: { borderColor: tokens.color.borderAccent },
  pastilla: {
    width: ANCHO_PASTILLA,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.pill,
    backgroundColor: tokens.color.surface2,
    overflow: 'hidden',
  },
  pastillaActiva: { ...estiloCristal() },
  pastillaTexto: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted, fontVariant: ['tabular-nums'] },
  pastillaTextoActiva: { color: tokens.color.accent },
  // 44 de zona táctil para un círculo de 28.
  zonaMarcar: { width: 44, height: 44, marginHorizontal: -6, alignItems: 'center', justifyContent: 'center' },
  marcar: { width: 28, height: 28, borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: tokens.color.borderStrong, alignItems: 'center', justifyContent: 'center' },
  marcada: { backgroundColor: tokens.color.accent, borderColor: tokens.color.accent },
  quitar: { ...StyleSheet.absoluteFill, alignItems: 'flex-end', justifyContent: 'center' },
  quitarBoton: {
    width: ANCHO_QUITAR - 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: tokens.color.dangerBorder,
    backgroundColor: tokens.color.dangerFill,
  },
  quitarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.error },
});
