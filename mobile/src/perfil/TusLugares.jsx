import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { preguntar } from '@/componentes/Dialogo.jsx';
import CampoLugar from '@/lugares/CampoLugar.jsx';
import { useLugares } from '@/lugares/lugares.js';
import { useDeslizarParaQuitar, ANCHO_QUITAR_FILA } from '@/sesion/FilaSerie.jsx';
import { MAX_LUGARES } from '@compartido/lugares.js';
import { tokens, fuente } from '@/tema/index.js';

// "Tus lugares" (bloque 19, tarjeta Lugar), como pages/Profile/TusLugares.jsx en la web: bajo el
// interruptor "Lugar del entrenamiento", solo con él encendido.
//   - Tocar un nombre deja renombrarlo ahí mismo: cambia en todo el historial (las sesiones guardan
//     el id).
//   - Quitar: se desliza la fila ("Quitar", rojo tonal, como las series) y se confirma. Sus
//     sesiones se quedan sin lugar y no se borra nada más. VoiceOver lo tiene como acción de la fila.
//   - "+ Añadir lugar" al final, hasta el máximo de 20.
export default function TusLugares() {
  const { lugares, crear, renombrar, quitar } = useLugares();
  // Qué fila se está escribiendo: el id del que se renombra, 'nuevo' o null.
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');

  const pedirQuitar = async (lugar) => {
    const ok = await preguntar({
      titulo: `¿Quitar «${lugar.nombre}»?`,
      mensaje: 'Sus sesiones se quedan sin lugar. No se borra ninguna sesión ni ningún dato.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Quitar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setError('');
    try {
      await quitar(lugar._id);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <View>
      <Text style={estilos.rotulo} accessibilityRole="header">
        Tus lugares
      </Text>
      {lugares?.map((l) =>
        editando === l._id ? (
          <CampoLugar
            key={l._id}
            inicial={l.nombre}
            boton="Guardar"
            onGuardar={async (nombre) => {
              await renombrar(l._id, nombre);
              setEditando(null);
            }}
          />
        ) : (
          <FilaLugar key={l._id} nombre={l.nombre} onRenombrar={() => setEditando(l._id)} onQuitar={() => pedirQuitar(l)} />
        ),
      )}
      {lugares ? (
        editando === 'nuevo' ? (
          <CampoLugar
            onGuardar={async (nombre) => {
              await crear(nombre);
              setEditando(null);
            }}
          />
        ) : lugares.length < MAX_LUGARES ? (
          <Pressable onPress={() => setEditando('nuevo')} accessibilityRole="button" style={({ pressed }) => [estilos.mas, pressed && estilos.pulsado]}>
            <Text style={estilos.masTexto}>+ Añadir lugar</Text>
          </Pressable>
        ) : (
          <Text style={estilos.ayuda}>Has llegado al máximo de {MAX_LUGARES} lugares.</Text>
        )
      ) : null}
      {error ? (
        <Text style={estilos.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

// Una fila de 52: el nombre (tocar renombra) y, detrás, "Quitar", que aparece al deslizarla.
function FilaLugar({ nombre, onRenombrar, onQuitar }) {
  const deslizar = useDeslizarParaQuitar();
  const quitar = () => {
    deslizar.cerrar();
    onQuitar();
  };
  return (
    <View
      style={estilos.contenedor}
      accessibilityActions={[{ name: 'quitar', label: `Quitar ${nombre}` }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'quitar' && onQuitar()}
    >
      <Animated.View style={[estilos.quitar, { opacity: deslizar.opacidadQuitar }]}>
        <Pressable onPress={quitar} accessibilityRole="button" accessibilityLabel={`Quitar ${nombre}`} style={estilos.quitarBoton}>
          <Text style={estilos.quitarTexto}>Quitar</Text>
        </Pressable>
      </Animated.View>
      <Animated.View {...deslizar.manejadores} style={[estilos.fila, { transform: [{ translateX: deslizar.x }] }]}>
        <Pressable onPress={onRenombrar} accessibilityRole="button" accessibilityLabel={`Renombrar ${nombre}`} accessibilityHint="Desliza a la izquierda para quitarlo" style={estilos.nombre}>
          <Text style={estilos.nombreTexto} numberOfLines={1}>
            {nombre}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  // Rótulo en versalitas, como los del panel de datos.
  rotulo: {
    ...fuente(tokens.peso.medium),
    marginTop: tokens.espacio.md,
    marginBottom: tokens.espacio.xs,
    fontSize: tokens.letra.xs,
    letterSpacing: 0.66,
    textTransform: 'uppercase',
    color: tokens.color.textMuted,
  },
  contenedor: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: tokens.color.border, overflow: 'hidden' },
  // Sin fondo, como las series: "Quitar" no se ve hasta deslizar (opacidadQuitar).
  fila: { height: 52, justifyContent: 'center' },
  nombre: { height: 52, justifyContent: 'center' },
  nombreTexto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text },
  quitar: { ...StyleSheet.absoluteFill, alignItems: 'flex-end', justifyContent: 'center' },
  quitarBoton: {
    width: ANCHO_QUITAR_FILA - 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radio.sm,
    borderWidth: 1,
    borderColor: tokens.color.dangerBorder,
    backgroundColor: tokens.color.dangerFill,
  },
  quitarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.error },
  mas: { minHeight: 44, justifyContent: 'center' },
  masTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  pulsado: { opacity: 0.6 },
  ayuda: { ...fuente(), marginTop: tokens.espacio.sm, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), marginTop: tokens.espacio.xs, fontSize: tokens.letra.sm, color: tokens.color.error },
});
