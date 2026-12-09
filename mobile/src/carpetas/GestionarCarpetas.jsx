import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import Hoja from '@/componentes/Hoja.jsx';
import ListaOrdenable, { Asa } from '@/componentes/ListaOrdenable.jsx';
import CampoCarpeta from '@/carpetas/CampoCarpeta.jsx';
import { useDeslizarParaQuitar, ANCHO_QUITAR_FILA } from '@/sesion/FilaSerie.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// "Gestionar carpetas" (bloque 16, tarjeta Carpetas), como components/Carpetas/GestionarCarpetas.jsx
// en la web, en una hoja titulada "Carpetas":
//   - Filas de 52: el asa para ordenar arrastrando (la hoja no se desplaza mientras tanto), el
//     nombre (tocarlo lo renombra ahí mismo) y cuántas rutinas tiene.
//   - Quitar: se desliza la fila ("Quitar", rojo tonal, como las series y los lugares); VoiceOver lo
//     tiene como acción de la fila. La confirmación sale dentro de la misma hoja y no en el diálogo
//     de siempre: dos ventanas modales una encima de otra en iOS no siempre se presentan bien. Sus
//     rutinas pasan a "Sin carpeta"; no se borra ninguna.
//   - "+ Nueva carpeta" al final.
// Props: visible, carpetas, cuantas(id), crear, renombrar, ordenar, quitar (las de useCarpetas),
// onCerrar.
export default function GestionarCarpetas({ visible, carpetas, cuantas, crear, renombrar, ordenar, quitar, onCerrar }) {
  // Qué fila se está escribiendo: el id de la que se renombra, 'nueva' o null.
  const [editando, setEditando] = useState(null);
  const [aQuitar, setAQuitar] = useState(null);
  const [quitando, setQuitando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setEditando(null);
    setAQuitar(null);
    setError('');
  }, [visible]);

  const confirmarQuitar = async () => {
    setQuitando(true);
    setError('');
    try {
      await quitar(aQuitar._id);
    } catch (e) {
      setError(e.message);
    } finally {
      setQuitando(false);
      setAQuitar(null);
    }
  };

  const mover = async (desde, hasta) => {
    setError('');
    const fallo = await ordenar(desde, hasta);
    if (fallo) setError(fallo);
  };

  // Cerrar la hoja mientras se confirma solo cancela la confirmación.
  const cerrar = () => (aQuitar ? setAQuitar(null) : onCerrar());

  return (
    <Hoja visible={visible} titulo={aQuitar ? `¿Quitar «${aQuitar.nombre}»?` : 'Carpetas'} onCerrar={cerrar} desplazable={!arrastrando}>
      {aQuitar ? (
        <View style={estilos.confirmar}>
          <Text style={estilos.mensaje}>Sus rutinas pasan a «Sin carpeta». No se borra ninguna rutina.</Text>
          {/* GrupoBotones: la acción principal arriba al apilarse, como en el diálogo. */}
          <View style={estilos.botones}>
            <Boton texto="Cancelar" variante="outline" onPress={() => setAQuitar(null)} desactivado={quitando} estilo={estilos.boton} />
            <Boton texto="Quitar" variante="danger" onPress={confirmarQuitar} desactivado={quitando} estilo={estilos.boton} />
          </View>
        </View>
      ) : (
        <View>
          {carpetas.length === 0 && editando !== 'nueva' ? <Text style={estilos.vacia}>Aún no tienes carpetas.</Text> : null}
          <ListaOrdenable ids={carpetas.map((c) => c._id)} onMover={mover} onArrastrando={setArrastrando} hueco={0}>
            {(id, asa) => {
              const c = carpetas.find((x) => x._id === id);
              return editando === id ? (
                <View style={estilos.conLineaAbajo}>
                  <CampoCarpeta
                    inicial={c.nombre}
                    boton="Guardar"
                    onGuardar={async (nombre) => {
                      await renombrar(id, nombre);
                      setEditando(null);
                    }}
                  />
                </View>
              ) : (
                <FilaCarpeta
                  nombre={c.nombre}
                  cuantas={cuantas(id)}
                  asa={asa}
                  onRenombrar={() => setEditando(id)}
                  onQuitar={() => {
                    setError('');
                    setAQuitar(c);
                  }}
                />
              );
            }}
          </ListaOrdenable>
          {editando === 'nueva' ? (
            <CampoCarpeta
              onGuardar={async (nombre) => {
                await crear(nombre);
                setEditando(null);
              }}
            />
          ) : (
            <Pressable onPress={() => setEditando('nueva')} accessibilityRole="button" style={({ pressed }) => [estilos.nueva, pressed && estilos.pulsado]}>
              <Text style={estilos.nuevaTexto}>+ Nueva carpeta</Text>
            </Pressable>
          )}
        </View>
      )}
      {error ? (
        <Text style={estilos.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Hoja>
  );
}

// Una fila de 52: el asa, el nombre (tocar renombra) y la cuenta y, detrás, "Quitar", que aparece
// al deslizarla. El asa arrastra en vertical y el deslizar es horizontal: no se pisan.
function FilaCarpeta({ nombre, cuantas, asa, onRenombrar, onQuitar }) {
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
        <Asa {...asa} accessibilityLabel={`Mover ${nombre}`} />
        <Pressable onPress={onRenombrar} accessibilityRole="button" accessibilityLabel={`Renombrar ${nombre}, ${cuantas} ${cuantas === 1 ? 'rutina' : 'rutinas'}`} accessibilityHint="Desliza a la izquierda para quitarla" style={estilos.nombre}>
          <Text style={estilos.nombreTexto} numberOfLines={1}>
            {nombre}
          </Text>
          <Text style={estilos.cuenta}>{cuantas}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: tokens.color.border, overflow: 'hidden', backgroundColor: tokens.color.surface2 },
  conLineaAbajo: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: tokens.color.border },
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs, height: 52, backgroundColor: tokens.color.surface2 },
  nombre: { flex: 1, minWidth: 0, height: 52, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, paddingRight: tokens.espacio.xs },
  nombreTexto: { ...fuente(), flex: 1, minWidth: 0, fontSize: tokens.letra.base, color: tokens.color.text },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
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
  nueva: { minHeight: 52, justifyContent: 'center' },
  nuevaTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  pulsado: { opacity: 0.6 },
  vacia: { ...fuente(), paddingVertical: tokens.espacio.sm, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  confirmar: { gap: tokens.espacio.md },
  mensaje: { ...fuente(), fontSize: tokens.letra.base, lineHeight: 24, color: tokens.color.textMuted },
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm, columnGap: tokens.espacio.md },
  boton: { flexGrow: 1 },
  error: { ...fuente(), marginTop: tokens.espacio.xs, fontSize: tokens.letra.sm, color: tokens.color.error },
});
