import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatEsfuerzo, valoresEsfuerzo } from '@compartido/esfuerzo.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Esfuerzo de una serie (bloque 12), como EsfuerzoSerie en la web (tarjeta Esfuerzo del design
// system): una pastilla bajo la serie.
//   - con valor: "RPE 8" en verde;
//   - vacía con dato de la vez anterior: ese valor en gris y cursiva, solo como referencia;
//   - vacía sin dato: "RPE —" con borde discontinuo.
// Al tocarla se abren debajo los valores (filas de 5, sin teclado) con "Quitar" al final. Elegir uno
// lo guarda y cierra. Solo hay una abierta a la vez (lo decide la sesión: `abierta`).
// Los valores y su orden salen de compartido/esfuerzo.js con el rango del servidor.
export default function EsfuerzoSerie({ rpe, rpeAnterior, modo, rango, numeroSerie, abierta, onAbrir, onCerrar, onElegir }) {
  const tieneValor = rpe != null;
  const conAnterior = !tieneValor && rpeAnterior != null;
  const texto = tieneValor ? formatEsfuerzo(rpe, modo) : conAnterior ? formatEsfuerzo(rpeAnterior, modo) : `${modo.toUpperCase()} —`;
  const elegir = (valor) => {
    onElegir(valor);
    onCerrar();
  };

  return (
    <View style={estilos.caja}>
      <Pressable
        onPress={abierta ? onCerrar : onAbrir}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityLabel={
          tieneValor
            ? `Esfuerzo de la serie ${numeroSerie}: ${formatEsfuerzo(rpe, modo)}. Cambiar`
            : `Esfuerzo de la serie ${numeroSerie}, sin elegir${conAnterior ? `. La vez anterior: ${formatEsfuerzo(rpeAnterior, modo)}` : ''}`
        }
        style={[estilos.pastilla, tieneValor && estilos.conValor, !tieneValor && !conAnterior && estilos.vacia]}
        hitSlop={8}
      >
        <Text style={[estilos.texto, tieneValor && estilos.textoValor, conAnterior && estilos.textoAnterior]}>{texto}</Text>
      </Pressable>
      {abierta ? (
        <View style={estilos.valores}>
          {valoresEsfuerzo(rango, modo).map((v) => (
            <Pressable
              key={v.rpe}
              onPress={() => elegir(v.rpe)}
              accessibilityRole="button"
              accessibilityState={{ selected: v.rpe === rpe }}
              accessibilityLabel={`${modo.toUpperCase()} ${v.etiqueta}`}
              style={[estilos.valor, v.rpe === rpe && estilos.valorElegido]}
            >
              <Text style={[estilos.valorTexto, v.rpe === rpe && estilos.valorTextoElegido]}>{v.etiqueta}</Text>
            </Pressable>
          ))}
          {tieneValor ? (
            <Pressable onPress={() => elegir(null)} accessibilityRole="button" style={[estilos.valor, estilos.quitar]}>
              <Text style={estilos.quitarTexto}>Quitar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // La pastilla, bajo el peso (sangría del número de serie); los valores, a todo el ancho de la
  // tarjeta: a 375 caben 5 por fila de 52 (5 × 52 + 4 × 8 = 292 de 311).
  // 8 por encima para que la pastilla no toque la fila (sobre todo si está hecha, con su fondo verde).
  caja: { paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio.xs, gap: tokens.espacio.sm },
  pastilla: {
    alignSelf: 'flex-start',
    marginLeft: 28,
    minHeight: 28,
    justifyContent: 'center',
    paddingHorizontal: tokens.espacio.sm,
    borderRadius: tokens.radio.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
  },
  conValor: { borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  vacia: { borderStyle: 'dashed' },
  texto: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoValor: { color: tokens.color.accent },
  textoAnterior: { fontStyle: 'italic' },
  valores: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  // Tarjeta Esfuerzo: cuatro filas de 5, cada valor de al menos 52 × 44.
  valor: {
    width: 52,
    flexGrow: 1,
    maxWidth: 64,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.sm,
    backgroundColor: tokens.color.surface2,
  },
  valorElegido: { backgroundColor: tokens.color.accentMedium },
  valorTexto: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.text },
  valorTextoElegido: { color: tokens.color.accent },
  quitar: { width: 'auto', paddingHorizontal: tokens.espacio.md },
  quitarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
