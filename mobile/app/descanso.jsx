import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import BotonPrimario from '@/componentes/BotonPrimario.jsx';
import Icono from '@/componentes/Icono.jsx';
import { descanso } from '@/descanso/index.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Pantalla de prueba del descanso (bloque 12a, paso 4). No es la sesión activa (eso es el bloque
// 12): solo sirve para probar en el iPhone la Live Activity y el aviso al terminar.
//
// La cuenta atrás de ESTA pantalla sí se recalcula cada segundo, pero solo para pintarla mientras la
// pantalla está abierta. La que importa —la de la pantalla bloqueada y el aviso— la lleva el sistema
// con la hora de fin (src/descanso/controlador.js).

const SEGUNDOS = 90;
const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function Descanso() {
  const { rutina = 'Rutina' } = useLocalSearchParams();
  const [fin, setFin] = useState(null);
  const [ahora, setAhora] = useState(Date.now());
  const [sinSonido, setSinSonido] = useState(false);
  const [conRetraso, setConRetraso] = useState(false);
  const [sinActividad, setSinActividad] = useState(false);
  const siguiente = 'Siguiente serie';

  // Al abrir la pantalla y cada vez que la app vuelve a primer plano: si el descanso ya terminó, se
  // cierra la Live Activity (regla de David); si sigue, se muestra.
  const sincronizar = useCallback(async () => {
    const d = await descanso.alVolver();
    setFin(d?.fin ?? null);
  }, []);

  useEffect(() => {
    sincronizar();
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && sincronizar());
    return () => sub.remove();
  }, [sincronizar]);

  useEffect(() => {
    if (!fin) return undefined;
    const t = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(t);
  }, [fin]);

  const empezar = async () => {
    const r = await descanso.empezar({ segundos: SEGUNDOS, rutina, siguiente });
    setSinSonido(!r.sonara);
    setConRetraso(r.sonara && !r.puntual);
    setSinActividad(!r.conActividad);
    setFin(r.fin);
  };
  const cambiar = async (s) => {
    const r = await descanso.cambiar(s);
    if (r) setFin(r.fin);
  };
  const saltar = async () => {
    await descanso.terminar();
    setFin(null);
  };

  const enCurso = fin && ahora < fin;

  return (
    <SafeAreaView style={estilos.pantalla}>
      <View style={estilos.cabecera}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Volver" style={estilos.volver} hitSlop={8}>
          <Icono nombre="atras" tam={22} color={tokens.color.text} />
        </Pressable>
        <Text style={estilos.titulo} numberOfLines={1}>{rutina}</Text>
      </View>

      <View style={estilos.centro}>
        <Text style={estilos.etiqueta}>Descanso</Text>
        <Text style={[estilos.cuenta, !enCurso && estilos.cuentaApagada]} accessibilityRole="timer">
          {enCurso ? mmss(fin - ahora) : mmss(SEGUNDOS * 1000)}
        </Text>
        {sinSonido ? (
          <Text style={estilos.aviso} accessibilityRole="alert">
            No sonará al terminar: las notificaciones de Yield Fit están desactivadas. Puedes activarlas en Ajustes.
          </Text>
        ) : null}
        {conRetraso ? (
          <Text style={estilos.aviso} accessibilityRole="alert">
            El aviso puede llegar con algo de retraso: permite "Alarmas y recordatorios" a Yield Fit en Ajustes para que suene a su hora.
          </Text>
        ) : null}
        {sinActividad ? (
          <Text style={estilos.aviso} accessibilityRole="alert">
            La cuenta atrás no saldrá en la pantalla bloqueada: revisa en Ajustes que las Actividades en vivo de Yield Fit estén activadas.
          </Text>
        ) : null}
      </View>

      <View style={estilos.acciones}>
        {enCurso ? (
          <>
            <View style={estilos.fila}>
              <Pressable onPress={() => cambiar(-15)} accessibilityRole="button" style={estilos.secundario}>
                <Text style={estilos.secundarioTexto}>−15 s</Text>
              </Pressable>
              <Pressable onPress={() => cambiar(15)} accessibilityRole="button" style={estilos.secundario}>
                <Text style={estilos.secundarioTexto}>+15 s</Text>
              </Pressable>
            </View>
            <BotonPrimario texto="Saltar descanso" onPress={saltar} />
          </>
        ) : (
          <BotonPrimario texto={`Empezar descanso (${SEGUNDOS} s)`} onPress={empezar} />
        )}
        <Text style={estilos.ayuda}>Bloquea el móvil: la cuenta atrás sigue en la pantalla bloqueada y suena al terminar.</Text>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  volver: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.xl, color: tokens.color.text },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.lg },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cuenta: { ...fuenteMono, fontSize: 72, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
  cuentaApagada: { color: tokens.color.textMuted },
  aviso: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error, textAlign: 'center' },
  acciones: { padding: tokens.espacio.lg, gap: tokens.espacio.md },
  fila: { flexDirection: 'row', gap: tokens.espacio.md },
  secundario: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border },
  secundarioTexto: { ...fuenteMono, fontSize: tokens.letra.base, color: tokens.color.text },
  ayuda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, textAlign: 'center' },
});
