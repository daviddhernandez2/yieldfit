import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { useUsuario } from '@/datos/usuario.js';
import { OPCIONES_MODO, preferenciasEfectivas } from '@compartido/preferencias.js';
import { tokens, fuenteMono } from '@/tema/index.js';

// Pastilla con el modo actual, Lite o Pro, junto al logotipo de la cabecera (bloque 13b; David,
// 2026-12-07), como PastillaModo en la web. Dice en qué modo estás sin entrar al Perfil, y lleva a
// él, que es donde se cambia. Pro en verde y Lite en gris: el verde es "todo activado", no "mejor".
// Pequeña (22 px) y en Mono, como los datos técnicos; hitSlop lleva la zona táctil a 44.
export default function PastillaModo() {
  const usuario = useUsuario();
  if (!usuario) return null;
  const modo = preferenciasEfectivas(usuario.preferencias).modo;
  const texto = OPCIONES_MODO.find((o) => o.value === modo)?.label ?? modo;
  const pro = modo === 'pro';
  return (
    <Pressable
      onPress={() => router.navigate('/perfil')}
      accessibilityRole="link"
      accessibilityLabel={`Modo ${texto}. Cambiarlo en el perfil`}
      hitSlop={{ top: 11, bottom: 11, left: 4, right: 4 }}
      style={[estilos.pastilla, pro && estilos.pro]}
    >
      <Text style={[estilos.texto, pro && estilos.textoPro]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pastilla: { minHeight: 22, justifyContent: 'center', paddingHorizontal: tokens.espacio.xs, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.borderStrong, backgroundColor: tokens.color.surface2 },
  pro: { borderColor: tokens.color.borderAccent, backgroundColor: tokens.color.accentSoft },
  texto: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  textoPro: { color: tokens.color.accent },
});
