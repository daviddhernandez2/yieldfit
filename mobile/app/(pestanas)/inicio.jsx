import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { colocarWidgets } from '@compartido/reticula.js';
import { hayCambios } from '@compartido/cambios.js';
import { cambiarTamano, empezarBorrador, gruposYaPuestos, indiceParaHueco, insertarWidget, moverWidget, nuevoWidget, paraGuardar, quitarWidget, tiposYaPuestos } from '@compartido/edicionDashboard.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import Boton from '@/componentes/Boton.jsx';
import Chip from '@/componentes/Chip.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Cabecera from '@/componentes/Cabecera.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import PantallaPestana from '@/componentes/CabeceraApp.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { api } from '@/api/sesion.js';
import { cambiarPlanificado, cargarProximos } from '@/api/planificados.js';
import { useUsuario } from '@/datos/usuario.js';
import SeccionVolumen from '@/inicio/volumen/SeccionVolumen.jsx';
import SeccionFuerza from '@/inicio/fuerza/SeccionFuerza.jsx';
import { useLugares } from '@/lugares/lugares.js';
import { nombreDeLugar } from '@compartido/lugares.js';
import { crearId, guardado } from '@/sesion/index.js';
import { empezarConPregunta } from '@/sesion/empezarConPregunta.js';
import { MEDIDAS } from '@/inicio/medidas.js';
import CatalogoWidgets from '@/inicio/CatalogoWidgets.jsx';
import CeldaEditable from '@/inicio/CeldaEditable.jsx';
import WidgetCifra from '@/inicio/widgets/WidgetCifra.jsx';
import WidgetFrecuencia from '@/inicio/widgets/WidgetFrecuencia.jsx';
import WidgetGrupo from '@/inicio/widgets/WidgetGrupo.jsx';
import WidgetNuevosRecords from '@/inicio/widgets/WidgetNuevosRecords.jsx';
import WidgetProximoEntrenamiento from '@/inicio/widgets/WidgetProximoEntrenamiento.jsx';
import WidgetPesoCorporal from '@/inicio/widgets/WidgetPesoCorporal.jsx';
import WidgetRacha from '@/inicio/widgets/WidgetRacha.jsx';
import WidgetRecordEjercicio from '@/inicio/widgets/WidgetRecordEjercicio.jsx';
import WidgetUltimaSesion from '@/inicio/widgets/WidgetUltimaSesion.jsx';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { PERSONALIZADO, primerDiaDeRango } from '@compartido/periodos.js';

// Inicio (bloque 12c, paso 3): el Dashboard de la web en la app. Los widgets que el usuario tiene en
// el servidor (GET /api/dashboard), en su orden y tamaño, en la retícula de 2 columnas del móvil:
// cada uno en la fila y columna que calcula compartido/reticula.js, como en la web. Filas de 168 px y
// 16 de hueco (tarjeta Dashboard).
//
// Modo edición (paso 3c, tarjeta "Editar dashboard"): "Editar" copia los widgets a un BORRADOR
// (compartido/edicionDashboard.js) y todo se hace sobre él: mover con el asa, cambiar de tamaño,
// quitar y añadir desde el catálogo (al final o en un hueco). "Hecho" lo guarda de una vez
// (PUT /api/dashboard); "Cancelar" lo tira, preguntando si había cambios. Al arrastrar, los demás
// widgets no se mueven: se marca el destino y se recoloca al soltar (con tamaños distintos darían
// saltos). Si se cambia de pestaña a medias, el borrador sigue aquí al volver.
//
// Los datos que comparten varios widgets se piden una sola vez y solo si algún widget los usa: el
// progreso de todo el historial, la actividad (Racha y Frecuencia), los récords recientes, la
// última sesión y el próximo entrenamiento del Calendario. Cada grupo y cada récord de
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

// Secciones de Inicio además de Resumen (solo Pro; bloques 13d y 13e). La elegida se recuerda
// mientras la app está abierta, aunque la pestaña se vuelva a montar.
const SECCIONES = [
  { valor: 'volumen', etiqueta: 'Volumen' },
  { valor: 'fuerza', etiqueta: 'Fuerza' },
];
let ultimaSeccion = 'resumen';
// El lugar del filtro de Volumen y Fuerza (bloque 19), recordado igual que la sección.
let ultimoLugar = null;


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
// `clave` (opcional): si cambia, se vuelve a pedir, y se pasa a `cargar` (el primer día de los
// registros de peso, bloque 20).
const useDato = (activo, version, cargar, clave = null) => {
  const [estado, setEstado] = useState({ datos: undefined, error: false });
  useEffect(() => {
    if (!activo) return undefined;
    let montado = true;
    cargar(clave)
      .then((datos) => montado && setEstado({ datos, error: false }))
      .catch(() => montado && setEstado((actual) => ({ datos: actual.datos, error: actual.datos === undefined })));
    return () => {
      montado = false;
    };
    // `cargar` es una función fija de este módulo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, version, clave]);
  return estado;
};
const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
const cargarGeneral = () => pedir('/progress').then((d) => d.progreso);
const cargarActividad = () => pedir(`/estadisticas/actividad?zona=${encodeURIComponent(zona())}`).then((d) => d.actividad);
const cargarRecords = () => pedir('/sessions/records?limite=6').then((d) => d.records);
const cargarUltima = () => pedir('/sessions?limite=1').then((d) => d.sessions[0] ?? null);
// Los registros de peso desde `desde` ('AAAA-MM-DD', el primer día que necesita el widget de Peso
// corporal; 'todo' en Total), bloque 20. Antes, siempre las 12 últimas semanas (13e).
const cargarPesos = (desde) => pedir(desde && desde !== 'todo' ? `/peso-corporal?desde=${desde}` : '/peso-corporal').then((d) => d.registros);
// Próximo entrenamiento (8c): los 3 próximos del Calendario (el primero y los dos de "Después") y
// los ejercicios de la rutina del primero. resumen es null si no hay nada o la rutina ya no existe.
const cargarProximo = async () => {
  const { hoy, lista } = await cargarProximos(3);
  if (lista.length === 0) return { hoy, lista, resumen: null };
  const { resumenes } = await pedir(`/workouts/resumen?ids=${lista[0].workoutId}`);
  return { hoy, lista, resumen: resumenes[lista[0].workoutId] ?? null };
};

export default function Inicio() {
  const params = useLocalSearchParams();
  const hueco = useHuecoBarra();
  // Secciones de Inicio (bloques 13d y 13e): Resumen (los widgets), Volumen y Fuerza, solo en Pro.
  // Editar solo existe en Resumen: las otras tienen un orden fijo. En desarrollo,
  // /inicio?seccion=volumen o =fuerza entra en ella (capturas del simulador).
  const usuario = useUsuario();
  const prefs = preferenciasEfectivas(usuario?.preferencias);
  const pro = prefs.modo !== 'lite';
  const [seccion, setSeccion] = useState(() => (__DEV__ && SECCIONES.some((s) => s.valor === params.seccion) ? params.seccion : ultimaSeccion));
  const irASeccion = (s) => {
    ultimaSeccion = s;
    setSeccion(s);
  };
  const [ancho, setAncho] = useState(0);
  const [widgets, setWidgets] = useState(null);
  const [grupos, setGrupos] = useState(null); // Map id → grupo
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState('');
  const [errorGuardar, setErrorGuardar] = useState('');
  const [filasDesplegadas, setFilasDesplegadas] = useState({});
  const [version, setVersion] = useState(0);
  const [enCurso, setEnCurso] = useState(null); // la sesión activa, para "Continuar" en Próximo entrenamiento
  // Modo edición: el borrador, cómo estaba al entrar (para saber si hay cambios), dónde se inserta lo
  // que se añada (null: catálogo cerrado) y el arrastre en curso.
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState([]);
  const [inicial, setInicial] = useState(null);
  const [insertarEn, setInsertarEn] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [arrastre, setArrastre] = useState(null); // { id, destino }
  const desplazamiento = useRef(new Animated.ValueXY()).current;
  const reticula = useRef(null);
  const scroll = useRef(null);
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

  // Lo que se ve: el borrador mientras se edita (así lo que se añade ya pide sus datos).
  const lista = (editando ? borrador : widgets) ?? [];
  const general = useDato(lista.some((w) => w.tipo === 'progresoTotal' || w.tipo === 'sesionesTotales'), version, cargarGeneral);
  const actividad = useDato(lista.some((w) => TIPOS_ACTIVIDAD.includes(w.tipo)), version, cargarActividad);
  const records = useDato(lista.some((w) => w.tipo === 'nuevosRecords'), version, cargarRecords);
  const ultima = useDato(lista.some((w) => w.tipo === 'ultimaSesion'), version, cargarUltima);
  // El rango de cada widget, o el de por defecto del catálogo si aún no tiene (Peso corporal y
  // Frecuencia semanal no tenían rango antes del bloque 20).
  const rangoDe = (w) => w.rango ?? catalogo?.catalogo.find((d) => d.tipo === w.tipo)?.rangoPorDefecto ?? catalogo?.rangoPorDefecto;
  // Los registros de peso, desde el primer día que necesite el widget (en Total, todos). Mientras
  // llega el catálogo no se pide: no se sabe su rango por defecto.
  const widgetPeso = catalogo ? lista.find((w) => w.tipo === 'pesoCorporal') : null;
  const desdePesos = widgetPeso ? (primerDiaDeRango(rangoDe(widgetPeso), widgetPeso) ?? 'todo') : null;
  const pesos = useDato(Boolean(widgetPeso), version, cargarPesos, desdePesos);
  const proximo = useDato(lista.some((w) => w.tipo === 'empezarRutina'), version, cargarProximo);

  const cambiarFilas = useCallback((widgetId, filas) => {
    setFilasDesplegadas((actual) => {
      if ((actual[widgetId] ?? null) === filas) return actual;
      const nuevo = { ...actual };
      if (filas === null) delete nuevo[widgetId];
      else nuevo[widgetId] = filas;
      return nuevo;
    });
  }, []);

  // El rango de un widget: se ve al momento y se guarda; si falla, vuelve al anterior y se avisa.
  // Con Personalizado, también sus días (bloque 20); con otro rango, se quitan.
  const cambiarRango = async (widgetId, rango, dias = null) => {
    const anteriores = widgets;
    const conRango = ({ desde: _desde, hasta: _hasta, ...w }) =>
      rango === PERSONALIZADO && dias ? { ...w, rango, desde: dias.desde, hasta: dias.hasta } : { ...w, rango };
    const nuevos = widgets.map((w) => (w._id === widgetId ? conRango(w) : w));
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
  const { colocados, huecos, filas } = colocarWidgets(editando ? borrador : widgets ? conFilas : ESQUELETO, MEDIDAS.columnas);
  const anchoColumna = (ancho - MEDIDAS.hueco) / 2;
  const caja = ({ fila, columna, ancho: celdas, alto }) => ({
    position: 'absolute',
    left: (columna - 1) * (anchoColumna + MEDIDAS.hueco),
    top: (fila - 1) * (MEDIDAS.fila + MEDIDAS.hueco),
    width: celdas * anchoColumna + (celdas - 1) * MEDIDAS.hueco,
    height: alto * MEDIDAS.fila + (alto - 1) * MEDIDAS.hueco,
  });
  const altoReticula = filas > 0 ? filas * MEDIDAS.fila + (filas - 1) * MEDIDAS.hueco : 0;

  // --- Modo edición ---
  const conCambios = editando && hayCambios(inicial, borrador);
  const definicion = (tipo) => catalogo?.catalogo.find((d) => d.tipo === tipo);
  const nombreDe = (w) => (w.tipo === 'grupo' ? grupos?.get(w.chartId)?.nombre : null) ?? definicion(w.tipo)?.nombre ?? w.tipo;
  const lleno = catalogo && borrador.length >= catalogo.maxWidgets;

  const entrar = () => {
    const copia = empezarBorrador(visibles);
    setBorrador(copia);
    setInicial(copia);
    setErrorGuardar('');
    setEditando(true);
  };
  const salir = () => {
    setEditando(false);
    setInsertarEn(null);
  };
  // Solo en desarrollo (capturas del simulador, que no se puede tocar): /inicio?editar=1 entra en
  // el modo edición en cuanto carga.
  const editarAlCargar = __DEV__ && params.editar === '1';
  useEffect(() => {
    if (editarAlCargar && widgets && catalogo && !editando) entrar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editarAlCargar, widgets, catalogo]);

  const cancelar = async () => {
    if (!conCambios) return salir();
    const ok = await preguntar({
      titulo: '¿Descartar los cambios?',
      mensaje: 'Has cambiado tu inicio. Si cancelas, los cambios se pierden.',
      botones: [
        { texto: 'Seguir editando', variante: 'outline', valor: false },
        { texto: 'Descartar cambios', variante: 'danger', valor: true },
      ],
    });
    if (ok) salir();
  };
  // "Crear grupo nuevo" del catálogo: como en la web, salir del modo edición (preguntando si había
  // cambios) e ir al formulario. Al guardarlo, el servidor ya añade el grupo al final del Inicio.
  const crearGrupo = async () => {
    setInsertarEn(null);
    if (conCambios) {
      const ok = await preguntar({
        titulo: 'Cambios sin guardar',
        mensaje: 'Tienes cambios sin guardar. ¿Salir y perderlos?',
        botones: [
          { texto: 'Seguir editando', variante: 'outline', valor: false },
          { texto: 'Salir sin guardar', variante: 'danger', valor: true },
        ],
      });
      if (!ok) return;
    }
    salir();
    router.push('/grupo');
  };

  const guardar = async () => {
    setGuardando(true);
    setErrorGuardar('');
    try {
      const r = await api.pedir('/dashboard', { method: 'PUT', body: JSON.stringify({ widgets: paraGuardar(borrador) }) });
      const datos = await r.json().catch(() => null);
      if (!r.ok) throw new Error(datos?.message ?? 'No se han podido guardar los cambios. Inténtalo de nuevo.');
      setWidgets(datos.dashboard.widgets);
      salir();
    } catch (e) {
      setErrorGuardar(e.message);
    } finally {
      setGuardando(false);
    }
  };
  // Del catálogo: el widget nuevo, en su tamaño por defecto, donde se pidió (al final o en un hueco).
  const anadir = (def, referencia) => {
    const nuevo = nuevoWidget(def, referencia, catalogo.camposReferencia, crearId());
    if (def.conRango) nuevo.rango = def.rangoPorDefecto ?? catalogo.rangoPorDefecto;
    setBorrador((b) => insertarWidget(b, nuevo, insertarEn));
    setInsertarEn(null);
  };

  // Arrastrar con el asa (PanResponder de React Native: sin librerías). Al empezar se apunta dónde
  // está la retícula en la pantalla; al mover, la copia levantada sigue al dedo y se busca el widget
  // que hay debajo (el destino); al soltar, el borrador se reordena (moverWidget, como en la web).
  // El gesto se crea una vez por widget: lo que cambia entre pintados (dónde está cada widget, el
  // arrastre en curso) lo lee de estas referencias, que se ponen al día en cada pintado.
  const vivo = useRef({});
  vivo.current = { colocados, caja, arrastre };
  const destinoEn = (x, y) => {
    const c = vivo.current.colocados.find((k) => {
      const r = vivo.current.caja(k);
      return x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
    });
    return c?.widget._id ?? null;
  };
  vivo.current.destinoEn = destinoEn;
  const asas = useRef(new Map());
  const asaDe = (id) => {
    if (!asas.current.has(id)) {
      const origen = { x: 0, y: 0 };
      asas.current.set(
        id,
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: (ev) => {
            reticula.current?.measureInWindow((x, y) => {
              origen.x = x;
              origen.y = y;
            });
            desplazamiento.setValue({ x: 0, y: 0 });
            setArrastre({ id, destino: null });
          },
          onPanResponderMove: (ev, g) => {
            desplazamiento.setValue({ x: g.dx, y: g.dy });
            const destino = vivo.current.destinoEn(ev.nativeEvent.pageX - origen.x, ev.nativeEvent.pageY - origen.y);
            setArrastre((a) => (a && a.destino !== destino ? { ...a, destino } : a));
          },
          onPanResponderRelease: () => {
            const a = vivo.current.arrastre;
            if (a?.destino && a.destino !== a.id) setBorrador((b) => moverWidget(b, a.id, a.destino));
            setArrastre(null);
          },
          onPanResponderTerminate: () => setArrastre(null),
        })
      );
    }
    return asas.current.get(id).panHandlers;
  };

  const pintar = (w) => {
    const a = editando;
    switch (w.tipo) {
      case 'grupo':
        if (!grupos?.has(w.chartId)) return null;
        return (
          <WidgetGrupo
            key={`${w._id}-${version}`}
            grupo={grupos.get(w.chartId)}
            rango={w.rango}
            dias={{ desde: w.desde, hasta: w.hasta }}
            rangos={catalogo.rangos}
            onCambiarRango={(rango, dias) => cambiarRango(w._id, rango, dias)}
            onCambiarFilas={(f) => cambiarFilas(w._id, f)}
            atenuado={a}
          />
        );
      case 'progresoTotal':
      case 'sesionesTotales':
        return <WidgetCifra atenuado={a} tipo={w.tipo} progreso={general.datos} error={general.error} />;
      case 'racha':
        return <WidgetRacha atenuado={a} tamano={w.tamano} actividad={actividad.datos} error={actividad.error} />;
      case 'frecuenciaSemanal':
        return (
          <WidgetFrecuencia
            atenuado={a}
            tamano={w.tamano}
            actividad={actividad.datos}
            error={actividad.error}
            rango={rangoDe(w)}
            rangos={catalogo?.rangos.filter((r) => definicion('frecuenciaSemanal')?.rangos?.includes(r.valor)) ?? []}
            onCambiarRango={(rango) => cambiarRango(w._id, rango)}
          />
        );
      case 'ultimaSesion':
        return <WidgetUltimaSesion atenuado={a} tamano={w.tamano} sesion={ultima.datos} error={ultima.error} />;
      case 'nuevosRecords':
        return <WidgetNuevosRecords atenuado={a} tamano={w.tamano} records={records.datos} error={records.error} />;
      case 'pesoCorporal':
        return (
          <WidgetPesoCorporal
            atenuado={a}
            tamano={w.tamano}
            registros={pesos.datos}
            error={pesos.error}
            rango={rangoDe(w)}
            dias={{ desde: w.desde, hasta: w.hasta }}
            rangos={catalogo?.rangos ?? []}
            onCambiarRango={(rango, dias) => cambiarRango(w._id, rango, dias)}
          />
        );
      case 'recordEjercicio':
        return <WidgetRecordEjercicio atenuado={a} key={`${w._id}-${version}`} tamano={w.tamano} exerciseId={w.exerciseId} />;
      case 'empezarRutina': {
        // Próximo entrenamiento (8c; el tipo conserva el nombre de cuando era "Empezar rutina").
        const plan = proximo.datos?.lista[0];
        const hoy = proximo.datos?.hoy;
        const minutos = plan && enCurso?.workoutId === plan.workoutId ? Math.floor((Date.now() - enCurso.startTime) / 60000) : null;
        return (
          <WidgetProximoEntrenamiento
            tamano={w.tamano}
            datos={proximo.datos}
            error={proximo.error}
            enCurso={minutos}
            // Si no es de hoy, se adelanta a hoy, pero solo si la sesión empieza de verdad (antes
            // corre tras la pregunta de si hay otra en curso).
            onEmpezar={() =>
              empezarConPregunta(
                { _id: plan.workoutId, nombre: plan.nombre },
                { antes: plan.fecha !== hoy ? () => cambiarPlanificado(plan._id, { fecha: hoy }) : undefined }
              )
            }
            onContinuar={() => router.push('/sesion')}
            // La hora en el parámetro: dos toques seguidos cuentan como dos peticiones.
            onPlanificar={() => router.navigate({ pathname: '/historial', params: { abrirDia: hoy, vez: String(Date.now()) } })}
            atenuado={a}
          />
        );
      }
      default:
        return null; // un tipo que esta versión de la app aún no sabe pintar
    }
  };

  // La sección que se ve: null es Resumen (también en Lite y editando).
  const seccionVisible = pro && !editando && SECCIONES.some((s) => s.valor === seccion) ? seccion : null;
  const enResumen = seccionVisible === null;
  // Filtro por lugar de Volumen y Fuerza (bloque 19), con la preferencia encendida. Los lugares se
  // piden de nuevo con `version` (al volver a la pestaña: pueden haber cambiado en Perfil); uno que
  // ya no existe cuenta como "Todos". El chip, solo con algún lugar (FiltroLugar).
  const [lugarFiltro, setLugarFiltro] = useState(ultimoLugar);
  const { lugares } = useLugares(prefs.lugar && !enResumen, version);
  const lugarElegido = prefs.lugar && lugarFiltro && (lugares === null || nombreDeLugar(lugares, lugarFiltro)) ? lugarFiltro : null;
  const filtroLugar = prefs.lugar
    ? {
        lugares,
        valor: lugarElegido,
        onElegir: (id) => {
          ultimoLugar = id;
          setLugarFiltro(id);
        },
      }
    : null;

  return (
    // La cabecera de la app (CabeceraApp): a la izquierda, editar el inicio (solo en Resumen); editando, Cancelar a la
    // izquierda y Hecho a la derecha (en el sitio de "Reportar un fallo").
    <PantallaPestana
      ruta="/inicio"
      izquierda={
        editando ? (
          <Boton variante="ghost" tam="sm" texto="Cancelar" onPress={cancelar} />
        ) : widgets && enResumen ? (
          <BotonIcono icono="editar" etiqueta="Editar inicio" onPress={entrar} />
        ) : null
      }
      // Mientras guarda, "Hecho" desactivado y no "Guardando…": en la cabecera, cada lado tiene unos
      // 95 px a 375 de ancho y "Guardando…" no cabía, se montaba sobre el logotipo. VoiceOver sí lo dice.
      derecha={editando ? <Boton tam="sm" texto="Hecho" etiqueta={guardando ? 'Guardando…' : undefined} onPress={guardar} desactivado={guardando} /> : undefined}
    >
      {({ arriba, alDesplazar }) => (
      <>
      <ScrollView ref={scroll} scrollEnabled={!arrastre} onScroll={alDesplazar} scrollEventThrottle={16} contentContainerStyle={[estilos.contenido, { paddingTop: arriba, paddingBottom: hueco }]}>
        <Cabecera titulo={editando ? 'Editar inicio' : 'Inicio'} />
        {pro && !editando ? (
          <View style={estilos.secciones} accessibilityLabel="Secciones de inicio">
            <Chip texto="Resumen" seleccionado={enResumen} onPress={() => irASeccion('resumen')} />
            {SECCIONES.map((s) => (
              <Chip key={s.valor} texto={s.etiqueta} seleccionado={seccionVisible === s.valor} onPress={() => irASeccion(s.valor)} />
            ))}
          </View>
        ) : null}
        {seccionVisible === 'volumen' ? <SeccionVolumen conPerfil={prefs.perfilResistencia} filtroLugar={filtroLugar} version={version} pedir={pedir} /> : null}
        {seccionVisible === 'fuerza' ? (
          <SeccionFuerza esfuerzo={prefs.esfuerzo} filtroLugar={filtroLugar} version={version} pedir={pedir} alAbrir={() => scroll.current?.scrollTo({ y: 0, animated: false })} />
        ) : null}
        {enResumen && error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
        {enResumen && errorGuardar ? <Text style={estilos.error} accessibilityRole="alert">{errorGuardar}</Text> : null}
        {!enResumen ? null : (
        <View ref={reticula} style={{ height: altoReticula }} onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)}>
          {ancho > 0 && !widgets && !error ? (
            <ZonaCarga etiqueta="Cargando tu progreso">
              {colocados.map((c) => (
                <View key={c.widget._id} style={caja(c)}>
                  <Esqueleto forma="bloque" ancho="100%" alto="100%" />
                </View>
              ))}
            </ZonaCarga>
          ) : null}
          {ancho > 0 && widgets && !editando
            ? colocados.map((c) => (
                <View key={c.widget._id} style={caja(c)}>
                  {pintar(c.widget)}
                </View>
              ))
            : null}
          {ancho > 0 && editando
            ? colocados.map((c) => (
                <View key={c.widget._id} style={caja(c)}>
                  <CeldaEditable
                    nombre={nombreDe(c.widget)}
                    tamano={c.widget.tamano}
                    tamanos={definicion(c.widget.tipo)?.tamanos ?? [c.widget.tamano]}
                    asa={asaDe(c.widget._id)}
                    origen={arrastre?.id === c.widget._id}
                    destino={Boolean(arrastre?.destino) && arrastre.destino === c.widget._id && arrastre.id !== c.widget._id}
                    onTamano={(t) => setBorrador((b) => cambiarTamano(b, c.widget._id, t))}
                    onQuitar={() => setBorrador((b) => quitarWidget(b, c.widget._id))}
                  >
                    {pintar(c.widget)}
                  </CeldaEditable>
                </View>
              ))
            : null}
          {/* Celdas que ningún widget cubre: se pueden dejar (se guardan así) o rellenar. */}
          {ancho > 0 && editando
            ? huecos.map((h) => (
                <View key={`${h.fila}-${h.columna}`} style={[caja({ ...h, ancho: 1, alto: 1 }), estilos.hueco]}>
                  <Text style={estilos.textoHueco}>Hueco libre</Text>
                  {!lleno ? (
                    <Pressable onPress={() => setInsertarEn(indiceParaHueco(colocados, h))} hitSlop={8} accessibilityRole="button" style={estilos.anadirHueco}>
                      <Text style={estilos.textoAnadir}>+ Añadir</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))
            : null}
          {/* La copia que sigue al dedo: levantada, con el borde verde y un poco girada. */}
          {arrastre ? (() => {
            const c = colocados.find((k) => k.widget._id === arrastre.id);
            if (!c) return null;
            return (
              <Animated.View pointerEvents="none" style={[caja(c), estilos.levantado, { transform: [...desplazamiento.getTranslateTransform(), { rotate: '1deg' }] }]}>
                {pintar(c.widget)}
              </Animated.View>
            );
          })() : null}
        </View>
        )}
        {editando ? (
          lleno ? (
            <Text style={estilos.vacio}>Tu inicio está lleno: como mucho {catalogo.maxWidgets} widgets.</Text>
          ) : (
            <Pressable onPress={() => setInsertarEn(borrador.length)} accessibilityRole="button" style={({ pressed }) => [estilos.anadirWidget, pressed && estilos.pulsado]}>
              <Text style={estilos.textoAnadirWidget}>+ Añadir widget</Text>
            </Pressable>
          )
        ) : null}
        {widgets && !editando && enResumen && visibles.length === 0 ? <Text style={estilos.vacio}>Tu inicio está vacío. Pulsa Editar para añadir widgets.</Text> : null}
      </ScrollView>
      {insertarEn !== null && catalogo ? (
        <CatalogoWidgets
          catalogo={catalogo.catalogo}
          yaPuestos={tiposYaPuestos(borrador, catalogo.catalogo)}
          gruposPuestos={gruposYaPuestos(borrador)}
          grupos={grupos}
          onElegir={anadir}
          onCrearGrupo={crearGrupo}
          onCerrar={() => setInsertarEn(null)}
        />
      ) : null}
      </>
      )}
    </PantallaPestana>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { paddingHorizontal: MAQUETA.margen, gap: tokens.espacio.md },
  secciones: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  vacio: { ...fuente(), textAlign: 'center', fontSize: tokens.letra.base, color: tokens.color.textMuted },
  hueco: { alignItems: 'center', justifyContent: 'center', gap: tokens.espacio.xs, borderWidth: 1.5, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, borderRadius: tokens.radio.lg },
  textoHueco: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  anadirHueco: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.espacio.md },
  textoAnadir: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
  anadirWidget: { minHeight: 56, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: tokens.color.borderStrong, borderRadius: tokens.radio.lg },
  pulsado: { backgroundColor: tokens.color.hover },
  textoAnadirWidget: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.accent },
  // Levantado: sombra amplia (elevation-3 en la web) y por encima de los demás.
  levantado: { zIndex: 10, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.accent, shadowColor: tokens.color.bg, shadowOpacity: 0.6, shadowRadius: 24, shadowOffset: { width: 0, height: 16 } },
});
