import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { requireOptionalNativeModule } from 'expo';
import { formatCronometro } from '@compartido/formato.js';
import Icono from '@/componentes/Icono.jsx';
import { ContornoCristal, estiloCristal, sombraCristal } from '@/componentes/Cristal.jsx';
import { descanso as descansoSistema } from '@/descanso/index.js';
import { guardado } from '@/sesion/index.js';
import Reloj from '@/sesion/Reloj.jsx';
import RellenoDescanso from '@/sesion/RellenoDescanso.jsx';
import { tokens, fuente, fuenteMono, curvaEstandar } from '@/tema/index.js';

// MiniSesion (bloque 12c, paso 10; tarjeta MiniSesion del design system): la sesión en curso en una
// píldora de cristal que flota 8 px encima de la barra de pestañas, en todas las pestañas. Es la
// MiniSession de la web y sustituye a la tarjeta "Sesión en curso" que solo estaba en Entrenar.
//   - De izquierda a derecha: el crono en su píldora verde, la rutina (gris) sobre el ejercicio en el
//     que vas (el primero con series sin hacer) y un chevron hacia arriba. Tocarla abre la sesión.
//   - Con un descanso en marcha, la píldora del crono enseña la cuenta atrás y se carga como la
//     pastilla de la serie (RellenoDescanso).
//   - Entra subiendo (duration-overlay, curva del sistema); con "Reducir movimiento", sin moverse.
//   - Una sesión pendiente (sin cobertura) no sale aquí: la cuenta Entrenar, con su "Reintentar".
// La sesión se lee del archivo del móvil (guardado) cada vez que cambia la ruta (al volver de la
// sesión o al cambiar de pestaña) y al volver a la app: lo que cambia la sesión pasa en otra pantalla.
const CON_DESENFOQUE = requireOptionalNativeModule('ExpoBlur') !== null;
const ALTO = 56;
const SEPARACION = tokens.espacio.sm; // 8 px sobre la barra

// ¿Se ve ahora? Lo usa useHuecoBarra para que las listas dejen también su hueco. Un estado mínimo
// fuera de React (useSyncExternalStore) porque la píldora y las listas no comparten un padre cercano.
let visible = false;
const oyentes = new Set();
const ponerVisible = (v) => {
  if (v === visible) return;
  visible = v;
  oyentes.forEach((o) => o());
};
export const useMiniSesionVisible = () =>
  useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => visible
  );
// Lo que ocupa encima de la barra cuando se ve.
export const HUECO_MINI_SESION = ALTO + SEPARACION;

// El ejercicio en el que vas: el primero con alguna serie sin hacer (o el último, si están todas).
const ejercicioActual = (sesion) => {
  const lista = (sesion.ejercicios ?? []).filter((ej) => !ej.bloqueado);
  return (lista.find((ej) => ej.sets?.some((s) => !s.completada)) ?? lista.at(-1))?.exerciseNombre ?? '';
};

// altoBarra: lo que ocupa la barra de pestañas desde abajo (sin la zona segura).
export default function MiniSesion({ altoBarra }) {
  const { bottom } = useSafeAreaInsets();
  const ruta = usePathname();
  const [datos, setDatos] = useState(null); // { sesion, descanso: { inicio, fin } | null }
  const y = useRef(new Animated.Value(0)).current;
  const opacidad = useRef(new Animated.Value(0)).current;
  const [ancho, setAncho] = useState(0); // de la píldora del crono, para el relleno

  const leer = useCallback(async () => {
    const g = await guardado.leer();
    if (!g?.sesion || g.pendiente) return setDatos(null);
    const d = await descansoSistema.actual();
    setDatos({ sesion: g.sesion, descanso: d && d.fin > Date.now() ? { inicio: d.inicio, fin: d.fin } : null });
  }, []);

  useEffect(() => {
    leer();
  }, [ruta, leer]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (e) => e === 'active' && leer());
    return () => sub.remove();
  }, [leer]);

  const hay = Boolean(datos);
  useEffect(() => {
    ponerVisible(hay);
    if (!hay) {
      y.setValue(0);
      opacidad.setValue(0);
      return;
    }
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (reducir) {
        y.setValue(0);
        opacidad.setValue(1);
        return;
      }
      y.setValue(ALTO);
      const curva = curvaEstandar(Easing);
      Animated.parallel([
        Animated.timing(y, { toValue: 0, duration: tokens.movimiento.overlay, easing: curva, useNativeDriver: true }),
        Animated.timing(opacidad, { toValue: 1, duration: tokens.movimiento.overlay, easing: curva, useNativeDriver: true }),
      ]).start();
    });
  }, [hay, y, opacidad]);
  useEffect(() => () => ponerVisible(false), []);

  if (!datos) return null;
  const { sesion, descanso } = datos;
  const ejercicio = ejercicioActual(sesion);

  return (
    <Animated.View
      style={[estilos.zona, { bottom: Math.max(bottom, tokens.espacio.md) + altoBarra + SEPARACION, opacity: opacidad, transform: [{ translateY: y }] }]}
      pointerEvents="box-none"
    >
      <Pressable
        onPress={() => router.push('/sesion')}
        accessibilityRole="button"
        accessibilityLabel={`Sesión en curso: ${sesion.nombre}${ejercicio ? `, ${ejercicio}` : ''}. Continuar`}
        style={({ pressed }) => [estilos.pildora, pressed && estilos.pulsada]}
      >
        {CON_DESENFOQUE ? <BlurView intensity={40} style={StyleSheet.absoluteFill} /> : null}
        <View style={[StyleSheet.absoluteFill, estilos.cristal]} />
        <ContornoCristal radio={tokens.radio.pill} activo />
        <Reloj cada={descanso ? 500 : 1000}>
          {(ahora) => {
            // Si el descanso acaba con la píldora a la vista, vuelve el crono de la sesión.
            const enDescanso = descanso && ahora < descanso.fin;
            const texto = enDescanso ? formatCronometro(Math.ceil((descanso.fin - ahora) / 1000)) : formatCronometro((ahora - sesion.startTime) / 1000);
            return (
              <View style={estilos.crono} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
                {enDescanso && ancho ? <RellenoDescanso inicio={descanso.inicio} fin={descanso.fin} ancho={ancho} color={tokens.color.accentMedium} ahora={ahora} /> : null}
                <ContornoCristal radio={tokens.radio.pill} activo />
                <Text style={estilos.cronoTexto}>{texto}</Text>
              </View>
            );
          }}
        </Reloj>
        <View style={estilos.textos}>
          <Text style={estilos.rutina} numberOfLines={1}>{sesion.nombre}</Text>
          {ejercicio ? <Text style={estilos.ejercicio} numberOfLines={1}>{ejercicio}</Text> : null}
        </View>
        <Icono nombre="arriba" tam={20} color={tokens.color.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  // La sombra va fuera: la píldora recorta (overflow hidden) el desenfoque.
  zona: { position: 'absolute', left: tokens.espacio.md, right: tokens.espacio.md, borderRadius: tokens.radio.pill, ...sombraCristal },
  pildora: {
    height: ALTO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: tokens.espacio.sm,
    paddingRight: tokens.espacio.md,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
  },
  pulsada: { opacity: 0.85 },
  cristal: { backgroundColor: tokens.color.bgGlass },
  crono: {
    minWidth: 76,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
    ...estiloCristal(true),
  },
  cronoTexto: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
  textos: { flex: 1, minWidth: 0 },
  rutina: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  ejercicio: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.text },
});
