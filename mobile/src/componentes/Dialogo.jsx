import { useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Diálogo de confirmación (bloque 12): la tarjeta ConfirmDialog del design system, como en la web,
// en vez de los avisos nativos de iOS. Velo color-overlay, tarjeta surface-2 con borde, radius-lg y
// relleno space-xl; título como pregunta (dialog-title) y mensaje con la consecuencia en gris.
// Botones como GrupoBotones: en fila si caben y, si no, apilados con la acción principal arriba;
// "Cancelar" en outline, confirmar en primary o danger (tonal).
//
// Se abre desde cualquier sitio (también fuera de un componente, como el permiso del descanso):
//   const elegido = await preguntar({ titulo, mensaje, botones: [{ texto, variante, valor }] });
// y devuelve el `valor` del botón pulsado, o null si se cierra tocando fuera. Hay uno a la vez;
// <DialogoHost /> (en app/_layout.jsx) es quien lo pinta.
let actual = null;
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

export const preguntar = ({ titulo, mensaje, botones }) =>
  new Promise((resolver) => {
    actual = { titulo, mensaje, botones, resolver };
    avisar();
  });

const responder = (valor) => {
  const d = actual;
  actual = null;
  avisar();
  d?.resolver(valor);
};

export function DialogoHost() {
  const d = useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => actual
  );
  return (
    <Modal transparent visible={Boolean(d)} animationType="fade" onRequestClose={() => responder(null)} statusBarTranslucent>
      <Pressable style={estilos.velo} onPress={() => responder(null)} accessibilityLabel="Cerrar" accessibilityRole="button">
        {d ? (
          <Pressable style={estilos.dialogo} onPress={() => {}} accessibilityViewIsModal accessibilityRole="alert">
            <Text style={estilos.titulo} accessibilityRole="header">{d.titulo}</Text>
            {d.mensaje ? <Text style={estilos.mensaje}>{d.mensaje}</Text> : null}
            <View style={estilos.botones}>
              {d.botones.map((b) => (
                <Boton key={b.texto} texto={b.texto} variante={b.variante ?? 'outline'} onPress={() => responder(b.valor)} estilo={estilos.boton} />
              ))}
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: tokens.espacio.lg, backgroundColor: tokens.color.overlay },
  dialogo: {
    width: '100%',
    maxWidth: 400,
    gap: tokens.espacio.md,
    padding: tokens.espacio.xl,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface2,
  },
  titulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, letterSpacing: -0.2, color: tokens.color.text },
  mensaje: { ...fuente(), fontSize: tokens.letra.base, lineHeight: 24, color: tokens.color.textMuted },
  // GrupoBotones: wrap-reverse deja la acción principal (la última) arriba al apilarse.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm, columnGap: tokens.espacio.md, marginTop: tokens.espacio.md },
  boton: { flexGrow: 1 },
});
