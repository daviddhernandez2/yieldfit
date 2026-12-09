import { useSyncExternalStore } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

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
//
// Opcionales (13c-bis, "¿Actualizar la rutina?"): `hecho`, una línea verde con el check encima del
// título ("Sesión guardada"), y `lista`, filas [{ que, como, cifras?, hablado }] entre líneas finas
// bajo el mensaje (las cifras, en Geist Mono). Si son muchas, la lista se desplaza.
// `secundarias` (bloque 16, tarjeta Carpetas): acciones de texto gris bajo los botones, [{ texto, valor }]
// ("Duplicar" y "Mover a…" al tocar una rutina); devuelven su valor como un botón.
let actual = null;
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

export const preguntar = ({ titulo, mensaje, botones, hecho, lista, secundarias }) =>
  new Promise((resolver) => {
    actual = { titulo, mensaje, botones, hecho, lista, secundarias, resolver };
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
            {d.hecho ? (
              <View style={estilos.hecho}>
                <Icono nombre="hecho" tam={14} color={tokens.color.accent} />
                <Text style={estilos.hechoTexto}>{d.hecho}</Text>
              </View>
            ) : null}
            <Text style={estilos.titulo} accessibilityRole="header">{d.titulo}</Text>
            {d.mensaje ? <Text style={d.lista ? estilos.mensajeCorto : estilos.mensaje}>{d.mensaje}</Text> : null}
            {d.lista ? (
              <ScrollView style={estilos.lista} bounces={false}>
                {d.lista.map((f, i) => (
                  <View key={i} style={estilos.fila} accessible accessibilityLabel={f.hablado}>
                    <Text style={estilos.que} numberOfLines={1}>{f.que}</Text>
                    <Text style={estilos.como}>
                      {f.como}
                      {f.cifras ? <Text style={estilos.cifras}>{` ${f.cifras}`}</Text> : null}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            ) : null}
            <View style={estilos.botones}>
              {d.botones.map((b) => (
                <Boton key={b.texto} texto={b.texto} variante={b.variante ?? 'outline'} onPress={() => responder(b.valor)} estilo={estilos.boton} />
              ))}
            </View>
            {d.secundarias ? (
              <View style={estilos.secundarias}>
                {d.secundarias.map((b) => (
                  <Pressable key={b.texto} onPress={() => responder(b.valor)} accessibilityRole="button" hitSlop={4} style={({ pressed }) => [estilos.secundaria, pressed && estilos.secundariaPulsada]}>
                    <Text style={estilos.secundariaTexto}>{b.texto}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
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
  mensajeCorto: { ...fuente(), fontSize: tokens.letra.sm, lineHeight: 21, color: tokens.color.textMuted },
  hecho: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs, marginBottom: -tokens.espacio.xs },
  hechoTexto: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.accent },
  lista: { maxHeight: 280, borderTopWidth: 1, borderColor: tokens.color.border },
  fila: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: tokens.espacio.md, paddingVertical: tokens.espacio.md, borderBottomWidth: 1, borderColor: tokens.color.border },
  que: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  como: { ...fuente(), flexShrink: 0, textAlign: 'right', fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cifras: { ...fuenteMono, color: tokens.color.text },
  // GrupoBotones: wrap-reverse deja la acción principal (la última) arriba al apilarse.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm, columnGap: tokens.espacio.md, marginTop: tokens.espacio.md },
  boton: { flexGrow: 1 },
  // Acciones de texto de 44 de alto, centradas bajo los botones.
  secundarias: { flexDirection: 'row', justifyContent: 'center', gap: tokens.espacio.lg, marginTop: -tokens.espacio.xs },
  secundaria: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.espacio.xs },
  secundariaPulsada: { opacity: 0.6 },
  secundariaTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
