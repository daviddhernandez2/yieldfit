import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { requireOptionalNativeModule } from 'expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatCronometro } from '@compartido/formato.js';
import Boton from '@/componentes/Boton.jsx';
import { ContornoCristal, sombraCristal } from '@/componentes/Cristal.jsx';
import Reloj from '@/sesion/Reloj.jsx';
import RellenoDescanso from '@/sesion/RellenoDescanso.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// El descanso en curso, flotando abajo sobre la sesión (bloque 12c, paso 10; tarjeta SesionActiva).
// Antes era una franja a todo el ancho; ahora una píldora de cristal con la misma forma que la barra
// de pestañas y MiniSesion, con el relleno que se carga por detrás (el mismo de la pastilla de la
// serie), la cuenta grande en verde, −15 s, +15 s y Saltar (Cerrar al terminar).
// Los avisos (sin sonido, con retraso), encima, en una línea gris.
// Props: descanso ({ inicio, fin }), avisos, onCambiar(segundos), onSaltar.
const CON_DESENFOQUE = requireOptionalNativeModule('ExpoBlur') !== null;

export default function DescansoFlotante({ descanso, avisos, onCambiar, onSaltar }) {
  const { bottom } = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  return (
    <View style={[estilos.zona, { bottom: Math.max(bottom, tokens.espacio.md) }]} pointerEvents="box-none">
      {avisos.sinSonido ? <Text style={estilos.aviso}>No sonará al terminar: las notificaciones de Yield Fit están desactivadas en Ajustes.</Text> : null}
      {avisos.conRetraso ? <Text style={estilos.aviso}>El aviso puede llegar con algo de retraso.</Text> : null}
      <Reloj cada={500}>
        {(ahora) => {
          const resta = Math.max(0, Math.ceil((descanso.fin - ahora) / 1000));
          return (
            <View style={estilos.sombra}>
              <View style={estilos.pildora} accessibilityLiveRegion="polite" onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
                {CON_DESENFOQUE ? <BlurView intensity={40} style={StyleSheet.absoluteFill} /> : null}
                <View style={[StyleSheet.absoluteFill, estilos.cristal]} />
                {ancho ? <RellenoDescanso inicio={descanso.inicio} fin={descanso.fin} ancho={ancho} color={tokens.color.accentSoft} ahora={ahora} /> : null}
                <ContornoCristal radio={tokens.radio.pill} activo />
                <View style={estilos.textos}>
                  <Text style={estilos.etiqueta}>{resta > 0 ? 'Descanso' : 'Descanso terminado'}</Text>
                  <Text style={estilos.cuenta}>{formatCronometro(resta)}</Text>
                </View>
                <Boton variante="ghost" tam="sm" texto="−15" etiqueta="Quitar 15 segundos" onPress={() => onCambiar(-15)} />
                <Boton variante="ghost" tam="sm" texto="+15" etiqueta="Añadir 15 segundos" onPress={() => onCambiar(15)} />
                <Boton variante="outline" tam="sm" texto={resta > 0 ? 'Saltar' : 'Cerrar'} etiqueta={resta > 0 ? 'Saltar el descanso' : 'Cerrar'} onPress={onSaltar} />
              </View>
            </View>
          );
        }}
      </Reloj>
    </View>
  );
}

// Altura que ocupa abajo, para que la sesión deje ese hueco al final de su scroll.
export const ALTO_DESCANSO_FLOTANTE = 64 + tokens.espacio.md * 2;

const estilos = StyleSheet.create({
  zona: { position: 'absolute', left: tokens.espacio.md, right: tokens.espacio.md, gap: tokens.espacio.xs },
  // Sobre una cápsula opaca (surface-2): flota encima del contenido y en cristal no se leería.
  aviso: {
    ...fuente(),
    alignSelf: 'center',
    overflow: 'hidden',
    paddingHorizontal: tokens.espacio.md,
    paddingVertical: tokens.espacio.xs,
    borderRadius: tokens.radio.md,
    backgroundColor: tokens.color.surface2,
    fontSize: tokens.letra.xs,
    color: tokens.color.textMuted,
    textAlign: 'center',
  },
  // La sombra va fuera: la píldora recorta (overflow hidden) el desenfoque y el relleno.
  sombra: { borderRadius: tokens.radio.pill, ...sombraCristal },
  pildora: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.xs,
    paddingLeft: tokens.espacio.lg,
    paddingRight: tokens.espacio.sm,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
  },
  cristal: { backgroundColor: tokens.color.bgGlass },
  textos: { flex: 1, minWidth: 0 },
  etiqueta: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.xl, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
});
