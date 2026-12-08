import { StyleSheet, Text, View } from 'react-native';
import Segmentado from '@/componentes/Segmentado.jsx';
import { useOpciones } from '@/datos/opciones.js';
import { MODO_POR_DEFECTO } from '@compartido/preferencias.js';
import { useGuardarPreferencia } from './guardarPreferencia.js';
import { p } from './estilos.js';
import { tokens } from '@/tema/index.js';

// Modo de la interfaz, Lite o Pro (bloque 13b, D7), como PreferenciaModo en la web: un control
// segmentado bajo el nombre y una línea que explica el elegido. Se guarda al tocar. Cambiar de modo
// no borra nada: Lite oculta, no recorta, y al volver a Pro todo está como estaba. Las opciones y
// sus textos vienen del servidor.
export default function PreferenciaModo() {
  const opciones = useOpciones();
  const { valor, cambiar, error } = useGuardarPreferencia('modo', MODO_POR_DEFECTO);
  if (!opciones?.modos) return null;
  const elegido = opciones.modos.find((o) => o.value === valor);
  return (
    <View style={estilos.modo}>
      <Segmentado etiqueta="Modo" opciones={opciones.modos} valor={valor} onCambiar={cambiar} cristal destacada="pro" />
      {elegido?.ayuda ? <Text style={[p.ayuda, estilos.centrado]}>{elegido.ayuda}</Text> : null}
      {error ? <Text style={[p.error, estilos.centrado]} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  // 16 entre el selector y su explicación: con 8 quedaba pegada (David, 2026-12-08).
  modo: { alignSelf: 'stretch', alignItems: 'center', gap: tokens.espacio.md, marginTop: tokens.espacio.sm },
  centrado: { textAlign: 'center' },
});
