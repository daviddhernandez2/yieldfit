import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatCronometro } from '@compartido/formato.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Una serie de la sesión activa (bloque 12), como SetRow en la web: número, peso, reps, el
// descanso, marcar como hecha y quitar.
//   - Vacíos, peso y reps muestran en gris lo de la vez anterior; al marcar la serie, se rellenan
//     con eso (lo hace el reducer compartido, atajo de repetir).
//   - El descanso: el total en gris como referencia; en verde mientras cuenta el de esta serie.
//     Tocarlo en una serie hecha lo vuelve a empezar (en la web, tocar la fila).
//   - Teclados: decimal para el peso (en español escribe coma; compartido/sesionActiva.js la
//     entiende al guardar) y numérico para las reps.
// Props: numero, serie, anterior, descansoSegundos, descansoActivo (segundos que quedan o null),
// onCambiar(cambios), onAlternar, onDescanso, onQuitar.
export default function FilaSerie({ numero, serie, anterior, descansoSegundos, restante, onCambiar, onAlternar, onDescanso, onQuitar }) {
  const hecha = serie.completada;
  const contando = restante != null && restante > 0;
  const textoDescanso = contando ? formatCronometro(Math.ceil(restante)) : descansoSegundos > 0 ? formatCronometro(descansoSegundos) : null;

  return (
    <View style={[estilos.fila, hecha && estilos.filaHecha]}>
      <Text style={estilos.numero}>{numero}</Text>
      <TextInput
        style={estilos.campo}
        value={serie.peso}
        onChangeText={(peso) => onCambiar({ peso })}
        keyboardType="decimal-pad"
        placeholder={anterior?.peso != null ? String(anterior.peso).replace('.', ',') : '—'}
        placeholderTextColor={tokens.color.textMuted}
        accessibilityLabel={anterior?.peso != null ? `Peso de la serie ${numero}. La vez anterior: ${anterior.peso} kg` : `Peso de la serie ${numero}`}
        selectionColor={tokens.color.accent}
      />
      <TextInput
        style={estilos.campo}
        value={serie.reps}
        onChangeText={(reps) => onCambiar({ reps: reps.replace(/\D/g, '') })}
        keyboardType="number-pad"
        placeholder={anterior?.reps != null ? String(anterior.reps) : '—'}
        placeholderTextColor={tokens.color.textMuted}
        accessibilityLabel={anterior?.reps != null ? `Repeticiones de la serie ${numero}. La vez anterior: ${anterior.reps}` : `Repeticiones de la serie ${numero}`}
        selectionColor={tokens.color.accent}
      />
      {textoDescanso ? (
        <Pressable
          onPress={hecha ? onDescanso : undefined}
          disabled={!hecha}
          accessibilityRole="button"
          accessibilityLabel={contando ? `Descanso: quedan ${textoDescanso}` : `Descanso de ${textoDescanso}${hecha ? '. Toca para empezarlo otra vez' : ''}`}
          style={[estilos.descanso, contando && estilos.descansoActivo]}
        >
          <Text style={[estilos.descansoTexto, contando && estilos.descansoTextoActivo]}>{textoDescanso}</Text>
        </Pressable>
      ) : (
        <View style={estilos.descansoHueco} />
      )}
      <Pressable
        onPress={onAlternar}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: hecha }}
        accessibilityLabel={`Serie ${numero} hecha`}
        style={estilos.zonaMarcar}
      >
        <View style={[estilos.marcar, hecha && estilos.marcada]}>{hecha ? <Icono nombre="hecho" tam={18} color={tokens.color.accentText} /> : null}</View>
      </Pressable>
      <BotonIcono icono="papelera" etiqueta={`Quitar la serie ${numero}`} onPress={onQuitar} variante="sinFondo" />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.xs,
    minHeight: 56,
    paddingLeft: tokens.espacio.sm,
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filaHecha: { borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  numero: { ...fuenteMono, width: 20, fontSize: tokens.letra.sm, color: tokens.color.textMuted, textAlign: 'center' },
  campo: {
    ...fuenteMono,
    flex: 1,
    minWidth: 0,
    // 48: todo control táctil mide al menos 48 (design system).
    height: 48,
    paddingHorizontal: tokens.espacio.sm,
    borderRadius: tokens.radio.xs,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface2,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
    textAlign: 'center',
  },
  descanso: { minWidth: 52, height: 32, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, backgroundColor: tokens.color.surface2 },
  descansoActivo: { backgroundColor: tokens.color.accentMedium },
  descansoHueco: { width: 52 },
  descansoTexto: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted, fontVariant: ['tabular-nums'] },
  descansoTextoActivo: { color: tokens.color.accent },
  zonaMarcar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  marcar: { width: 30, height: 30, borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: tokens.color.borderStrong, alignItems: 'center', justifyContent: 'center' },
  marcada: { backgroundColor: tokens.color.accent, borderColor: tokens.color.accent },
});
