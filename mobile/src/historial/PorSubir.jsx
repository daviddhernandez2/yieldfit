import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useBandeja, subirAhora } from '@/sesion/subida.js';
import { textoPorSubir } from '@/sesion/textos.js';
import { tokens, fuente } from '@/tema/index.js';

// "Por subir" (bloque 14, tarjeta Sin conexión, aprobada por David): encima de la lista del
// Calendario, los entrenos terminados sin red que esperan en la bandeja de salida, en el orden en que
// se suben (del más antiguo al más nuevo). Tarjeta de borde discontinuo con la rutina, cuándo y las
// series, y su estado: "Esperando conexión" o, el que se está subiendo, "Subiendo…". No se abren:
// aún no tienen detalle en el servidor. Al subirse, desaparecen de aquí y salen en la lista.
// Uno que el servidor rechazó (4xx) mientras había otra sesión en curso espera apartado: "No se pudo
// subir", y vuelve a "en curso" cuando esa termine (src/sesion/guardado.js).
export default function PorSubir() {
  const { porSubir, subiendo } = useBandeja();
  if (porSubir.length === 0) return null;
  // Se suben en orden: el primero sin error es el que va ahora.
  const actual = subiendo ? porSubir.find((e) => !e.error)?.clienteId : null;
  return (
    <View>
      <Text style={estilos.seccion} accessibilityRole="header">Por subir · {porSubir.length}</Text>
      {porSubir.map((e) => {
        const estado = e.error ? 'No se pudo subir' : e.clienteId === actual ? 'Subiendo…' : 'Esperando conexión';
        const linea = textoPorSubir(e.envio);
        return (
          <View key={e.clienteId} style={estilos.tarjeta} accessible accessibilityLabel={`${e.envio.nombre}, ${linea}, ${estado}`}>
            <View style={estilos.texto}>
              <Text style={estilos.nombre} numberOfLines={1}>{e.envio.nombre}</Text>
              <Text style={estilos.linea} numberOfLines={1}>{linea}</Text>
            </View>
            <Text style={[estilos.estado, e.clienteId === actual && estilos.sube, e.error && estilos.fallo]}>{estado}</Text>
          </View>
        );
      })}
      {subiendo ? null : (
        <Pressable onPress={() => subirAhora().catch(() => {})} accessibilityRole="button" hitSlop={tokens.espacio.sm}
          style={({ pressed }) => [estilos.reintentar, pressed && estilos.pulsado]}>
          <Text style={estilos.reintentarTexto}>Reintentar ahora</Text>
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Como "Hechos", la otra sección de esta pantalla.
  seccion: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.text, marginBottom: tokens.espacio.sm },
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', gap: tokens.radio.md, minHeight: 64,
    paddingVertical: tokens.radio.md, paddingHorizontal: tokens.espacio.md, marginBottom: tokens.espacio.sm,
    borderRadius: tokens.radio.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, backgroundColor: tokens.color.surface1,
  },
  texto: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  estado: {
    ...fuente(), flexShrink: 0, overflow: 'hidden', paddingHorizontal: tokens.espacio.sm, paddingVertical: 2,
    borderRadius: tokens.radio.pill, backgroundColor: tokens.color.surface2, fontSize: tokens.letra.xs, color: tokens.color.textMuted,
  },
  sube: { backgroundColor: tokens.color.accentSoft, color: tokens.color.accent },
  fallo: { backgroundColor: tokens.color.dangerFill, color: tokens.color.error },
  reintentar: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  pulsado: { opacity: 0.6 },
  reintentarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
});
