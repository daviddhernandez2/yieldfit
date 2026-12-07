import { StyleSheet, Text, View } from 'react-native';
import Miniatura from '@/componentes/Miniatura.jsx';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { formatHace, formatKg } from '@compartido/formato.js';
import { e } from './estilos.js';
import { tokens, fuente } from '@/tema/index.js';

// Cabecera del ejercicio (13b; design system, tarjeta Ejercicio, v3.1), como CabeceraEjercicio en la
// web: la Miniatura de 48 con el nombre (page-title) y una línea gris con grupo, tipo y marca.
// Debajo, una tarjeta con sus dos cifras (metric-label y la cifra en Geist de 32):
//   - Récord 1RM ("estimado"), solo en los de 1RM; "—" hasta la primera sesión con 1RM.
//   - Sesiones, con "la última, hace 3 días".
// Las cifras son las guardadas, no las del formulario.
export default function Cabecera({ pictograma, nombre, subtitulo, tracking, record1RM, numSesiones, ultimaSesion }) {
  return (
    <>
      <View style={estilos.hero}>
        <Miniatura id={pictograma} tam={48} />
        <View style={estilos.heroTexto}>
          <Text style={estilos.nombre} accessibilityRole="header">{nombre || 'Sin nombre'}</Text>
          <Text style={estilos.subtitulo}>{subtitulo}</Text>
        </View>
      </View>
      <View style={e.seccion} accessibilityLabel="Cifras del ejercicio">
        <ContornoCristal radio={tokens.radio.lg} />
        <View style={estilos.cifras}>
          {tracking === '1RM' ? (
            <View style={estilos.cifra}>
              <Text style={e.metrica}>Récord 1RM</Text>
              <Text style={estilos.valor}>
                {record1RM ? <>{formatKg(record1RM)}<Text style={estilos.unidad}> kg</Text></> : '—'}
              </Text>
              <Text style={estilos.pie}>{record1RM ? 'estimado' : 'sin récord todavía'}</Text>
            </View>
          ) : null}
          <View style={estilos.cifra}>
            <Text style={e.metrica}>Sesiones</Text>
            <Text style={estilos.valor}>{numSesiones.toLocaleString('es-ES')}</Text>
            <Text style={estilos.pie}>{ultimaSesion ? `la última, ${formatHace(ultimaSesion)}` : 'ninguna todavía'}</Text>
          </View>
        </View>
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md },
  heroTexto: { flex: 1, gap: 6 },
  nombre: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], lineHeight: 37, letterSpacing: -0.6, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cifras: { flexDirection: 'row', gap: tokens.espacio.md },
  cifra: { flex: 1 },
  valor: { ...fuente(tokens.peso.medium), fontSize: tokens.letra['2xl'], lineHeight: 34, letterSpacing: -0.6, fontVariant: ['tabular-nums'], color: tokens.color.text },
  unidad: { ...fuente(), fontSize: tokens.letra.sm, letterSpacing: 0, color: tokens.color.textMuted },
  pie: { ...fuente(), marginTop: tokens.espacio.sm, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
