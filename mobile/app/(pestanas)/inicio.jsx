import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { colocarWidgets } from '@compartido/reticula.js';
import Cabecera from '@/componentes/Cabecera.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { api } from '@/api/sesion.js';
import { guardado } from '@/sesion/index.js';
import { empezarConPregunta } from '@/sesion/empezarConPregunta.js';
import { MEDIDAS } from '@/inicio/medidas.js';
import WidgetCifra from '@/inicio/widgets/WidgetCifra.jsx';
import WidgetEmpezarRutina from '@/inicio/widgets/WidgetEmpezarRutina.jsx';
import WidgetFrecuencia from '@/inicio/widgets/WidgetFrecuencia.jsx';
import WidgetGrupo from '@/inicio/widgets/WidgetGrupo.jsx';
import WidgetNuevosRecords from '@/inicio/widgets/WidgetNuevosRecords.jsx';
import WidgetRacha from '@/inicio/widgets/WidgetRacha.jsx';
import WidgetRecordEjercicio from '@/inicio/widgets/WidgetRecordEjercicio.jsx';
import WidgetUltimaSesion from '@/inicio/widgets/WidgetUltimaSesion.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Inicio (bloque 12c, paso 3): el Dashboard de la web en la app. Los widgets que el usuario tiene en
// el servidor (GET /api/dashboard), en su orden y tamaño, en la retícula de 2 columnas del móvil:
// cada uno en la fila y columna que calcula compartido/reticula.js, como en la web. Filas de 168 px y
// 16 de hueco (tarjeta Dashboard). El modo edición llega en el paso 3c.
//
// Los datos que comparten varios widgets se piden una sola vez y solo si algún widget los usa: el
// progreso de todo el historial, la actividad (Racha y Frecuencia), los récords recientes, la
// última sesión y el resumen de las rutinas de "Empezar rutina". Cada grupo y cada récord de
// ejercicio pide los suyos. Al volver a esta pestaña se pide todo de nuevo (puede haber una sesión
// nueva), sin quitar lo que ya se ve.

// Silueta mientras carga: la forma del Inicio por defecto (P P M, G G, M M), como en la web.
const ESQUELETO = [
  { _id: 'e1', tamano: 'P' },
  { _id: 'e2', tamano: 'P' },
  { _id: 'e3', tamano: 'M' },
  { _id: 'e4', tamano: 'G' },
  { _id: 'e5', tamano: 'G' },
  { _id: 'e6', tamano: 'M' },
  { _id: 'e7', tamano: 'M' },
];
const TIPOS_ACTIVIDAD = ['racha', 'frecuenciaSemanal'];

// GET a la API: devuelve los datos o lanza un error (y lleva al inicio de sesión si caducó).
const pedir = async (ruta) => {
  const r = await api.pedir(ruta);
  if (r.status === 401) {
    router.replace('/login');
    throw new Error('Sesión caducada');
  }
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message ?? 'Error al cargar tu progreso.');
  return datos;
};

// Un dato compartido: se pide si algún widget lo usa, y otra vez cada vez que cambia `version`.
const useDato = (activo, version, cargar) => {
  const [estado, setEstado] = useState({ datos: undefined, error: false });
  useEffect(() => {
    if (!activo) return undefined;
    let montado = true;
    cargar()
      .then((datos) => montado && setEstado({ datos, error: false }))
      .catch(() => montado && setEstado((actual) => ({ datos: actual.datos, error: actual.datos === undefined })));
    return () => {
      montado = false;
    };
    // `cargar` es una función fija de este módulo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, version]);
  return estado;
};
const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
const cargarGeneral = () => pedir('/progress').then((d) => d.progreso);
const cargarActividad = () => pedir(`/estadisticas/actividad?zona=${encodeURIComponent(zona())}`).then((d) => d.actividad);
const cargarRecords = () => pedir('/sessions/records?limite=6').then((d) => d.records);
const cargarUltima = () => pedir('/sessions?limite=1').then((d) => d.sessions[0] ?? null);

export default function Inicio() {
  const hueco = useHuecoBarra();
  const [ancho, setAncho] = useState(0);
  const [widgets, setWidgets] = useState(null);
  const [grupos, setGrupos] = useState(null); // Map id → grupo
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [errorGuardar, setErrorGuardar] = useState('');
  const [filasDesplegadas, setFilasDesplegadas] = useState({});
  const [version, setVersion] = useState(0);
  const [enCurso, setEnCurso] = useState(null); // la sesión activa, para "Continuar" en Empezar rutina
  const primeraVez = useRef(true);
  const hayWidgets = useRef(false); // si ya se ve el Inicio, un fallo al recargar no lo tapa

  const cargar = useCallback(async () => {
    try {
      // Primero el dashboard: la primera vez el servidor crea el grupo "Todos", y la lista de grupos
      // se pide después para incluirlo.
      const [dashboard, cat] = await Promise.all([pedir('/dashboard'), pedir('/dashboard/catalogo')]);
      const { charts } = await pedir('/charts');
      setCatalogo(cat);
      setGrupos(new Map(charts.map((g) => [g._id, g])));
      setWidgets(dashboard.dashboard.widgets);
      hayWidgets.current = true;
      setError('');
    } catch (e) {
      if (!hayWidgets.current) setError(e.message);
    }
  }, []);

  // Al entrar en la pestaña: la primera vez, cargar; las siguientes, volver a pedirlo todo.
  useFocusEffect(
    useCallback(() => {
      guardado.leer().then((g) => setEnCurso(g?.sesion && !g.pendiente ? g.sesion : null));
      cargar();
      if (primeraVez.current) primeraVez.current = false;
      else setVersion((v) => v + 1);
    }, [cargar])
  );

  const lista = widgets ?? [];
  const general = useDato(lista.some((w) => w.tipo === 'progresoTotal' || w.tipo === 'sesionesTotales'), version, cargarGeneral);
  const actividad = useDato(lista.some((w) => TIPOS_ACTIVIDAD.includes(w.tipo)), version, cargarActividad);
  const records = useDato(lista.some((w) => w.tipo === 'nuevosRecords'), version, cargarRecords);
  const ultima = useDato(lista.some((w) => w.tipo === 'ultimaSesion'), version, cargarUltima);
  const idsRutinas = [...new Set(lista.filter((w) => w.tipo === 'empezarRutina').map((w) => w.workoutId))].join(',');
  const rutinas = useDato(Boolean(idsRutinas), `${version}-${idsRutinas}`, () => pedir(`/workouts/resumen?ids=${encodeURIComponent(idsRutinas)}`).then((d) => d.resumenes));

  const cambiarFilas = useCallback((widgetId, filas) => {
    setFilasDesplegadas((actual) => {
      if ((actual[widgetId] ?? null) === filas) return actual;
      const nuevo = { ...actual };
      if (filas === null) delete nuevo[widgetId];
      else nuevo[widgetId] = filas;
      return nuevo;
    });
  }, []);

  // El rango de un grupo: se ve al momento y se guarda; si falla, vuelve al anterior y se avisa.
  const cambiarRango = async (widgetId, rango) => {
    const anteriores = widgets;
    const nuevos = widgets.map((w) => (w._id === widgetId ? { ...w, rango } : w));
    setWidgets(nuevos);
    setErrorGuardar('');
    try {
      const r = await api.pedir('/dashboard', { method: 'PUT', body: JSON.stringify({ widgets: nuevos }) });
      if (!r.ok) throw new Error();
      setWidgets((await r.json()).dashboard.widgets);
    } catch {
      setWidgets(anteriores);
      setErrorGuardar('No se ha podido guardar el rango. Inténtalo de nuevo.');
    }
  };

  // Un widget de grupo cuyo grupo ya no existe no se pinta.
  const visibles = widgets?.filter((w) => w.tipo !== 'grupo' || grupos?.has(w.chartId)) ?? [];
  const conFilas = visibles.map((w) => (filasDesplegadas[w._id] ? { ...w, filas: filasDesplegadas[w._id] } : w));
  const { colocados, filas } = colocarWidgets(widgets ? conFilas : ESQUELETO, MEDIDAS.columnas);
  const anchoColumna = (ancho - MEDIDAS.hueco) / 2;
  const caja = ({ fila, columna, ancho: celdas, alto }) => ({
    position: 'absolute',
    left: (columna - 1) * (anchoColumna + MEDIDAS.hueco),
    top: (fila - 1) * (MEDIDAS.fila + MEDIDAS.hueco),
    width: celdas * anchoColumna + (celdas - 1) * MEDIDAS.hueco,
    height: alto * MEDIDAS.fila + (alto - 1) * MEDIDAS.hueco,
  });
  const altoReticula = filas > 0 ? filas * MEDIDAS.fila + (filas - 1) * MEDIDAS.hueco : 0;

  const pintar = (w) => {
    switch (w.tipo) {
      case 'grupo':
        return (
          <WidgetGrupo
            key={`${w._id}-${version}`}
            grupo={grupos.get(w.chartId)}
            rango={w.rango}
            rangos={catalogo.rangos}
            onCambiarRango={(rango) => cambiarRango(w._id, rango)}
            onCambiarFilas={(f) => cambiarFilas(w._id, f)}
          />
        );
      case 'progresoTotal':
      case 'sesionesTotales':
        return <WidgetCifra tipo={w.tipo} progreso={general.datos} error={general.error} />;
      case 'racha':
        return <WidgetRacha tamano={w.tamano} actividad={actividad.datos} error={actividad.error} />;
      case 'frecuenciaSemanal':
        return <WidgetFrecuencia tamano={w.tamano} actividad={actividad.datos} error={actividad.error} />;
      case 'ultimaSesion':
        return <WidgetUltimaSesion tamano={w.tamano} sesion={ultima.datos} error={ultima.error} />;
      case 'nuevosRecords':
        return <WidgetNuevosRecords tamano={w.tamano} records={records.datos} error={records.error} />;
      case 'recordEjercicio':
        return <WidgetRecordEjercicio key={`${w._id}-${version}`} tamano={w.tamano} exerciseId={w.exerciseId} />;
      case 'empezarRutina': {
        const resumen = rutinas.datos === undefined ? undefined : (rutinas.datos[w.workoutId] ?? null);
        const minutos = enCurso?.workoutId === w.workoutId ? Math.floor((Date.now() - enCurso.startTime) / 60000) : null;
        return (
          <WidgetEmpezarRutina
            tamano={w.tamano}
            resumen={resumen}
            error={rutinas.error}
            enCurso={minutos}
            onEmpezar={() => empezarConPregunta({ _id: w.workoutId, nombre: resumen?.nombre ?? 'esta rutina' })}
            onContinuar={() => router.push('/sesion')}
          />
        );
      }
      default:
        return null; // un tipo que esta versión de la app aún no sabe pintar
    }
  };

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <Cabecera titulo="Inicio" />
      <ScrollView contentContainerStyle={[estilos.contenido, { paddingBottom: hueco }]}>
        {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
        {errorGuardar ? <Text style={estilos.error} accessibilityRole="alert">{errorGuardar}</Text> : null}
        <View style={{ height: altoReticula }} onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)}>
          {ancho > 0 && !widgets && !error ? (
            <ZonaCarga etiqueta="Cargando tu progreso">
              {colocados.map((c) => (
                <View key={c.widget._id} style={caja(c)}>
                  <Esqueleto forma="bloque" ancho="100%" alto="100%" />
                </View>
              ))}
            </ZonaCarga>
          ) : null}
          {ancho > 0 && widgets
            ? colocados.map((c) => (
                <View key={c.widget._id} style={caja(c)}>
                  {pintar(c.widget)}
                </View>
              ))
            : null}
        </View>
        {widgets && visibles.length === 0 ? <Text style={estilos.vacio}>Tu inicio está vacío. Pulsa Editar para añadir widgets.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { paddingHorizontal: tokens.espacio.md, gap: tokens.espacio.md },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  vacio: { ...fuente(), textAlign: 'center', fontSize: tokens.letra.base, color: tokens.color.textMuted },
});
