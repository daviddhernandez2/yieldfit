import { StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/sesion.js';
import { textoDatosDe, useConexion } from '@/api/conexion.js';
import Icono from '@/componentes/Icono.jsx';
import { useBandeja } from '@/sesion/subida.js';
import { tokens, fuente } from '@/tema/index.js';

// Aviso "Sin conexión" (bloque 14, tarjeta Sin conexión, aprobada por David): una línea bajo el
// título de cada pestaña (va dentro de Cabecera), que no flota, porque arriba de la barra ya flotan
// la MiniSesion y "Despertando el servidor". Sale cuando la última petición no llegó al servidor y
// se va con la primera que llega. La hora es la de lo más antiguo que se ha enseñado de la caché
// desde que se fue la red (de todas las pestañas, no solo de esta: suelen guardarse a la vez).
// VoiceOver lo lee como un estado (accessibilityLiveRegion en Android; en iOS, el rol de texto).
// Al volver la red con entrenos en la bandeja, "Subiendo 2 entrenos…" en verde mientras se suben.
export default function AvisoConexion() {
  const { sinConexion, hora } = useConexion(api);
  const { porSubir, subiendo } = useBandeja();
  if (subiendo && !sinConexion && porSubir.length > 0) {
    const texto = porSubir.length === 1 ? 'Subiendo 1 entreno…' : `Subiendo ${porSubir.length} entrenos…`;
    return (
      <View style={[estilos.aviso, estilos.subiendo]} accessible accessibilityLiveRegion="polite" accessibilityLabel={texto}>
        <Icono nombre="subir" tam={16} color={tokens.color.accent} />
        <Text style={[estilos.texto, estilos.fuerte, estilos.verde]} numberOfLines={1}>{texto}</Text>
      </View>
    );
  }
  if (!sinConexion) return null;
  const datos = textoDatosDe(hora);
  return (
    <View style={estilos.aviso} accessible accessibilityLiveRegion="polite"
      accessibilityLabel={datos ? `Sin conexión, ${datos}` : 'Sin conexión'}>
      <Icono nombre="sinConexion" tam={16} />
      <Text style={estilos.texto} numberOfLines={1}>
        <Text style={estilos.fuerte}>Sin conexión</Text>
        {datos ? ` · ${datos}` : ''}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: tokens.espacio.sm,
    minHeight: tokens.espacio.xl, paddingHorizontal: tokens.radio.md, marginBottom: tokens.espacio.md,
    borderRadius: tokens.radio.pill, backgroundColor: tokens.color.surface1, borderWidth: 1, borderColor: tokens.color.border,
  },
  texto: { ...fuente(tokens.peso.regular), fontSize: tokens.letra.sm, color: tokens.color.textMuted, flexShrink: 1 },
  fuerte: { ...fuente(tokens.peso.medium), color: tokens.color.text },
  subiendo: { borderColor: tokens.color.accentMedium },
  verde: { color: tokens.color.accent },
});
