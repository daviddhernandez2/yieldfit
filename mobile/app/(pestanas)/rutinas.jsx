import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import { formatCronometro, formatKg } from '@compartido/formato.js';
import Miniatura from '@/componentes/Miniatura.jsx';
import Icono from '@/componentes/Icono.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Boton from '@/componentes/Boton.jsx';
import Cabecera from '@/componentes/Cabecera.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { api } from '@/api/sesion.js';
import { guardado } from '@/sesion/index.js';
import { empezarRutina } from '@/sesion/empezar.js';
import { descanso } from '@/descanso/index.js';
import Reloj from '@/sesion/Reloj.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Entrenamiento (bloque 12; pestaña Entrenar desde el 12c): la lista de rutinas con su Miniatura.
// Tocar una la empieza.
//   - Si ya hay una sesión en curso, arriba sale para continuarla (como la MiniSession de la web),
//     y empezar otra pregunta antes de descartarla.
//   - Si quedó una sesión sin guardar por falta de cobertura, un aviso dice que se guardará sola y
//     se reintenta al abrir, al volver a la app y cada 30 s mientras esta pantalla esté abierta.
//   - Al volver de guardar, el aviso de récords (los marca el servidor).
// La racha del widget se pone al día al abrir y al volver a primer plano.

const REINTENTO_MS = 30_000;

export default function Rutinas() {
  const params = useLocalSearchParams();
  const hueco = useHuecoBarra();
  const [rutinas, setRutinas] = useState(null);
  const [error, setError] = useState('');
  const [enCurso, setEnCurso] = useState(null); // { sesion, pendiente? } o null
  const [empezando, setEmpezando] = useState(null);
  const [aviso, setAviso] = useState(() => avisoDeParams(params));
  // Al volver de guardar una sesión, esta pantalla ya existía: el aviso llega en los parámetros
  // (con la hora, para que dos guardados seguidos cuenten como cambios distintos).
  useEffect(() => {
    if (params.guardada || params.pendiente) setAviso(avisoDeParams(params));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.guardada, params.pendiente]);

  const cargar = useCallback(async () => {
    setError('');
    try {
      const r = await api.pedir('/workouts');
      if (r.status === 401) return router.replace('/login');
      if (!r.ok) throw new Error();
      setRutinas((await r.json()).workouts);
    } catch {
      setError('No se pudieron cargar las rutinas.');
    }
  }, []);

  // Sesión en curso o pendiente, y reintento de la pendiente.
  const revisarSesion = useCallback(async () => {
    const g = await guardado.leer();
    if (g?.pendiente) {
      const r = await guardado.reintentar();
      if (r.estado === 'guardada') {
        actualizarWidget(api);
        setAviso({ tipo: 'guardada', records: [] });
      } else if (r.estado === 'error') {
        setAviso({ tipo: 'error', texto: r.mensaje });
      }
    }
    setEnCurso(await guardado.leer());
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useFocusEffect(
    useCallback(() => {
      revisarSesion();
    }, [revisarSesion])
  );

  useEffect(() => {
    actualizarWidget(api);
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      actualizarWidget(api);
      revisarSesion();
    });
    return () => sub.remove();
  }, [revisarSesion]);

  // Mientras haya una pendiente, se reintenta cada 30 s.
  useEffect(() => {
    if (!enCurso?.pendiente) return undefined;
    const t = setInterval(revisarSesion, REINTENTO_MS);
    return () => clearInterval(t);
  }, [enCurso?.pendiente, revisarSesion]);

  const empezar = async (rutina) => {
    setEmpezando(rutina._id);
    const r = await empezarRutina(rutina._id);
    setEmpezando(null);
    if (r.error) return preguntar({ titulo: 'No se pudo empezar', mensaje: r.error, botones: [{ texto: 'Entendido', variante: 'outline', valor: true }] });
    router.push('/sesion');
  };

  const tocarRutina = async (rutina) => {
    if (enCurso?.pendiente) {
      return preguntar({
        titulo: 'Hay una sesión sin guardar',
        mensaje: 'Espera a que se guarde la anterior: se guardará sola cuando haya cobertura.',
        botones: [{ texto: 'Entendido', variante: 'outline', valor: true }],
      });
    }
    if (!enCurso?.sesion) return empezar(rutina);
    // Como el conflicto de la web (useStartSession): continuar la actual o descartarla.
    const eleccion = await preguntar({
      titulo: 'Tienes un entreno sin terminar',
      mensaje: `«${enCurso.sesion.nombre}» sigue abierta. Si empiezas «${rutina.nombre}», se perderá lo que hayas registrado en ella.`,
      botones: [
        { texto: 'Descartar y empezar', variante: 'danger', valor: 'descartar' },
        { texto: 'Continuar la actual', variante: 'primary', valor: 'continuar' },
      ],
    });
    if (eleccion === 'continuar') router.push('/sesion');
    if (eleccion === 'descartar') {
      await guardado.olvidar();
      await descanso.terminar();
      empezar(rutina);
    }
  };

  const cabecera = (
    <View style={estilos.encabezado}>
      {aviso ? <Aviso aviso={aviso} onCerrar={() => setAviso(null)} /> : null}
      {enCurso?.pendiente ? (
        <View style={estilos.pendiente} accessibilityRole="alert">
          <Text style={estilos.pendienteTitulo}>Sesión sin guardar: {enCurso.sesion.nombre}</Text>
          <Text style={estilos.pendienteTexto}>No había cobertura. Está a salvo en el móvil y se guardará sola en cuanto haya conexión.</Text>
          <View style={estilos.fila}>
            <Boton variante="outline" tam="sm" texto="Reintentar ahora" onPress={revisarSesion} />
          </View>
        </View>
      ) : enCurso?.sesion ? (
        <Pressable onPress={() => router.push('/sesion')} accessibilityRole="button" accessibilityLabel={`Sesión en curso: ${enCurso.sesion.nombre}. Continuar`} style={({ pressed }) => [estilos.enCurso, pressed && estilos.pulsada]}>
          <View style={estilos.flex}>
            <Text style={estilos.enCursoEtiqueta}>Sesión en curso</Text>
            <Text style={estilos.nombre} numberOfLines={1}>{enCurso.sesion.nombre}</Text>
          </View>
          <Reloj>{(ahora) => <Text style={estilos.crono}>{formatCronometro((ahora - enCurso.sesion.startTime) / 1000)}</Text>}</Reloj>
          <Icono nombre="adelante" tam={20} color={tokens.color.accent} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <Cabecera titulo="Entrenamiento" />

      {error ? (
        <View style={estilos.errorCaja}>
          <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
          <Boton variante="outline" texto="Reintentar" onPress={cargar} />
        </View>
      ) : rutinas === null ? (
        // Mientras llegan las rutinas: tres tarjetas con su Miniatura y el nombre, como en la web.
        <ZonaCarga etiqueta="Cargando tus rutinas" estilo={estilos.lista}>
          {[45, 35, 52].map((ancho) => (
            <View key={ancho} style={estilos.tarjeta}>
              <Esqueleto forma="bloque" ancho={48} alto={48} />
              <Esqueleto ancho={`${ancho}%`} alto={16} />
            </View>
          ))}
        </ZonaCarga>
      ) : (
        <FlatList
          data={rutinas}
          keyExtractor={(r) => r._id}
          contentContainerStyle={[estilos.lista, { paddingBottom: hueco }]}
          ListHeaderComponent={cabecera}
          ListEmptyComponent={<Text style={estilos.vacio}>Aún no tienes rutinas. Créalas en la web.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [estilos.tarjeta, pressed && estilos.pulsada]}
              onPress={() => tocarRutina(item)}
              disabled={empezando !== null}
              accessibilityRole="button"
              accessibilityLabel={`Empezar ${item.nombre}`}
            >
              <Miniatura id={pictogramaDeRutina(item.icono)} tam={48} />
              <View style={estilos.flex}>
                <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
                <Text style={estilos.detalle}>{item.ejercicios.length} {item.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}</Text>
              </View>
              {empezando === item._id ? <ActivityIndicator color={tokens.color.accent} /> : <Icono nombre="adelante" tam={20} />}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

// El aviso que llega de la sesión al guardarla (params de la navegación).
const avisoDeParams = (params) => {
  if (params.pendiente) return { tipo: 'pendiente' };
  if (params.guardada) {
    let records = [];
    try {
      records = JSON.parse(params.records ?? '[]');
    } catch {
      records = [];
    }
    return { tipo: 'guardada', records };
  }
  return null;
};

function Aviso({ aviso, onCerrar }) {
  if (aviso.tipo === 'pendiente') return null; // lo cuenta el recuadro de la sesión sin guardar
  let titulo;
  let texto = null;
  if (aviso.tipo === 'guardada') {
    const n = aviso.records.length;
    titulo = n === 0 ? 'Sesión guardada' : n === 1 ? '¡Nuevo récord!' : `¡${n} récords nuevos!`;
    texto = aviso.records.map((r) => `${r.nombre}: ${r.anterior != null ? `${formatKg(r.anterior)} → ` : ''}${formatKg(r.nuevo)} kg (1RM estimado)`).join('\n') || null;
  } else {
    titulo = 'No se pudo guardar la sesión';
    texto = `${aviso.texto} La sesión sigue en curso: ábrela para revisarla.`;
  }
  const esError = aviso.tipo === 'error';
  return (
    <View style={[estilos.aviso, esError && estilos.avisoError]} accessibilityRole="alert">
      <View style={estilos.flex}>
        <Text style={[estilos.avisoTitulo, esError && estilos.avisoTituloError]}>{titulo}</Text>
        {texto ? <Text style={estilos.avisoTexto}>{texto}</Text> : null}
      </View>
      <BotonIcono icono="cerrar" etiqueta="Cerrar el aviso" onPress={onCerrar} variante="sinFondo" />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1, minWidth: 0 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  encabezado: { gap: tokens.espacio.sm, marginBottom: tokens.espacio.xs },
  lista: { paddingHorizontal: tokens.espacio.md, gap: tokens.espacio.sm },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    // space-md con radius-lg: la Miniatura (radius-sm) queda concéntrica.
    padding: tokens.espacio.md,
    paddingRight: tokens.espacio.lg,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
  },
  pulsada: { backgroundColor: tokens.color.surface2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  detalle: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: 2 },
  enCurso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    minHeight: 64,
    padding: tokens.espacio.md,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.accentMedium,
    backgroundColor: tokens.color.accentSoft,
  },
  enCursoEtiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.accent },
  crono: { ...fuenteMono, fontSize: tokens.letra.base, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
  pendiente: { gap: tokens.espacio.sm, padding: tokens.espacio.md, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  pendienteTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  pendienteTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  aviso: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.sm, padding: tokens.espacio.md, paddingRight: tokens.espacio.xs, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft },
  avisoError: { borderColor: tokens.color.dangerBorder, backgroundColor: tokens.color.dangerFill },
  avisoTitulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.base, color: tokens.color.accent },
  avisoTituloError: { color: tokens.color.error },
  avisoTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text, marginTop: 2 },
  errorCaja: { padding: tokens.espacio.md, gap: tokens.espacio.md, alignItems: 'flex-start' },
  error: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.error },
  vacio: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted, padding: tokens.espacio.md },
});
