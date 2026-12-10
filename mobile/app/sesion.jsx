import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import {
  avisoEjerciciosBorrados,
  calcularResumen,
  construirEnvio,
  contar,
  ejerciciosBorradosConSeries,
  serieAnterior,
  sesionReducer,
  numerosDeSerie,
  descansoDeSerie,
  seriesVisibles,
} from '@compartido/sesionActiva.js';
import { cambiosRutina, rutinaActualizada, textoCambio } from '@compartido/cambiosRutina.js';
import { esCalentamiento } from '@compartido/series.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { formatCronometro, formatFechaRelativa } from '@compartido/formato.js';
import { seMuestra } from '@compartido/esfuerzo.js';
import { etiquetaDe } from '@compartido/opciones.js';
import { elegirPictograma, figuraAPintar } from '@compartido/trazosPictograma.js';
import { recordsDeSesion } from '@compartido/records.js';
import { abiertosTrasMover, alternarAbierto } from '@compartido/orden.js';
import { panelDeEjercicio } from '@compartido/panelDatos.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Icono from '@/componentes/Icono.jsx';
import ListaOrdenable, { Asa } from '@/componentes/ListaOrdenable.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { api } from '@/api/sesion.js';
import { descanso } from '@/descanso/index.js';
import { useOpciones } from '@/datos/opciones.js';
import { useUsuario } from '@/datos/usuario.js';
import { crearId, guardado } from '@/sesion/index.js';
import { lineaGrupoTipo, textoSiguiente } from '@/sesion/textos.js';
import { recogerAcciones } from '@/sesion/buzon.js';
import { idsSinBloquear, pedirContexto } from '@/sesion/contexto.js';
import { panelAbierto as recuerdoPanel } from '@/sesion/panelAbierto.js';
import PanelDatos from '@/sesion/PanelDatos.jsx';
import SelectorLugar from '@/lugares/SelectorLugar.jsx';
import { useLugares } from '@/lugares/lugares.js';
import { nombreDeLugar } from '@compartido/lugares.js';
import FilaSerie from '@/sesion/FilaSerie.jsx';
import EsfuerzoSerie from '@/sesion/EsfuerzoSerie.jsx';
import Reloj from '@/sesion/Reloj.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { tokens, MAQUETA, fuente, fuenteMono } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import DescansoFlotante, { ALTO_DESCANSO_FLOTANTE } from '@/sesion/DescansoFlotante.jsx';

// Sesión activa (bloque 12): la de la web (pages/ActiveSession) en el móvil.
//
// Qué viene de compartido/ (lo mismo que la web, con sus pruebas): el reducer con todo lo que le
// puede pasar a la sesión (marcar, rellenar con la vez anterior, añadir y quitar series, notas…),
// el resumen, lo que se envía al guardar, los formatos y el esfuerzo.
// Qué es propio del móvil:
//   - la sesión se escribe en un archivo con cada cambio (src/sesion/index.js): cerrar la app no
//     la pierde, y al abrirla se vuelve aquí;
//   - el descanso lo lleva el sistema (src/descanso): Live Activity en la pantalla bloqueada y aviso
//     al terminar, aunque la app esté cerrada. Aquí solo se enseña (pastilla de la serie y píldora flotante);
//   - terminar sin cobertura la pasa a la bandeja de salida, que se sube sola (src/sesion/guardado.js
//     y subida.js; bloque 14), y deja libre la sesión en curso.

const MAX_NOTAS = 500; // el mismo límite que el modelo Session del servidor

// Salir de la sesión sin apilar otra pantalla encima: si se llegó desde las pestañas, se vuelve a
// ellas (dismissTo); si la app se abrió directamente en la sesión, se sustituye.
//   - Guardada: al Historial con los récords, como la web (bloque 12c).
//   - Sin cobertura (bloque 14): también al Historial, que la enseña en "Por subir", con los récords
//     provisionales.
//   - Descartada: a Entrenar.
const salirA = (pathname, params) => {
  const destino = params ? { pathname, params } : pathname;
  if (router.canDismiss()) router.dismissTo(destino);
  else router.replace(destino);
};
const irARutinas = (params) => salirA('/rutinas', params);

// "+ Añadir serie", "Reemplazar ejercicio" y "+ Añadir ejercicio": borde discontinuo y texto gris,
// que se ponen verdes al pulsar (en la web, al pasar el ratón). El texto no se parte.
function AccionDiscontinua({ texto, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [estilos.anadir, pressed && estilos.anadirPulsado]}>
      {({ pressed }) => <Text style={[estilos.anadirTexto, pressed && estilos.anadirTextoPulsado]} numberOfLines={1}>{texto}</Text>}
    </Pressable>
  );
}

// "+ Serie", "+ Calentamiento" y "Reemplazar", al pie de la tarjeta abierta: texto gris sin caja,
// verde al pulsar (paso 10; antes, cajas discontinuas). Zona táctil de 44. `etiqueta`, lo que lee
// VoiceOver si el texto va abreviado ("Reemplazar" → "Reemplazar ejercicio").
function AccionTexto({ texto, etiqueta, onPress, estilo }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta ?? texto} hitSlop={4} style={[estilos.accionTexto, estilo]}>
      {({ pressed }) => <Text style={[estilos.anadirTexto, pressed && estilos.anadirTextoPulsado]} numberOfLines={1}>{texto}</Text>}
    </Pressable>
  );
}

export default function Sesion() {
  const [sesion, dispatch] = useReducer(sesionReducer, null);
  const opciones = useOpciones();
  const usuario = useUsuario();
  // Con las preferencias efectivas: en Lite, el esfuerzo es siempre "no" (FIJAS_EN_LITE).
  const modoEsfuerzo = preferenciasEfectivas(usuario?.preferencias).esfuerzo;
  const rangoEsfuerzo = opciones?.esfuerzo?.rpe ?? null;
  const conEsfuerzo = seMuestra(modoEsfuerzo) && rangoEsfuerzo !== null;
  // Calentamientos (13c): se marcan si la preferencia está activada; en Lite, nunca (las que ya había
  // se siguen viendo en su grupo).
  const conCalentamiento = preferenciasEfectivas(usuario?.preferencias).tipoSerie;
  // Panel de datos (13f): en Lite, solo Récord y Para batirlo.
  const lite = preferenciasEfectivas(usuario?.preferencias).modo === 'lite';
  // El lugar del entrenamiento (bloque 19), solo con la preferencia encendida (en Lite, siempre
  // apagada). Al empezar llega el de la última sesión con el contexto (guardarContexto).
  const conLugar = preferenciasEfectivas(usuario?.preferencias).lugar;
  const { lugares, crear: crearLugar } = useLugares(conLugar);
  // Un lugar que ya no existe (se quitó en otro dispositivo) cuenta como ninguno: si se enviara, el
  // servidor rechazaría la sesión.
  const lugarPerdido = Boolean(lugares && sesion?.lugarId && !nombreDeLugar(lugares, sesion.lugarId));
  useEffect(() => {
    if (lugarPerdido) dispatch({ type: 'elegirLugar', lugarId: null });
  }, [lugarPerdido]);
  const etiquetaMusculo = (valor) => (opciones?.musculos ? etiquetaDe(opciones.musculos, valor) : valor);
  // Plegado al empezar; si se deja abierto, se abre en todos los ejercicios y la próxima vez.
  const [panelAbierto, setPanelAbierto] = useState(false);
  useEffect(() => {
    recuerdoPanel.leer().then(setPanelAbierto);
  }, []);
  const alternarPanel = () => {
    recuerdoPanel.guardar(!panelAbierto);
    setPanelAbierto(!panelAbierto);
  };

  // Los ejercicios abiertos, por posición: varios a la vez (13f); cada uno se abre y se cierra solo.
  const [abiertos, setAbiertos] = useState([0]);
  const [esfuerzoAbierto, setEsfuerzoAbierto] = useState(null);
  const [notaAbierta, setNotaAbierta] = useState(false);
  // Descanso en curso: { fin, exerciseIndex?, setIndex? }. El sistema guarda la hora de fin; la
  // serie solo sirve para pintar su pastilla en verde.
  const [enDescanso, setEnDescanso] = useState(null);
  const [avisos, setAvisos] = useState({ sinSonido: false, conRetraso: false });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const cargada = useRef(false);
  // Al terminar o descartar, ya no se escribe la sesión: una respuesta que llegue tarde (la vez
  // anterior) no debe pisar lo que deja el guardado (pendiente o nada).
  const cerrando = useRef(false);

  // Al abrir: la sesión del archivo. Sin sesión (o pendiente de guardar), a la lista.
  useEffect(() => {
    guardado.leer().then((g) => {
      if (!g?.sesion || g.pendiente) return irARutinas();
      dispatch({ type: 'cargar', sesion: g.sesion });
    });
  }, []);

  // Cada cambio, al archivo (menos la carga, que ya viene de él).
  useEffect(() => {
    if (!sesion || cerrando.current) return;
    if (!cargada.current) {
      cargada.current = true;
      return;
    }
    guardado.escribirSesion(sesion);
  }, [sesion]);

  // Al volver de elegir ejercicios (app/elegir.jsx): se aplican aquí, con el reducer de la sesión,
  // las acciones que dejó (reemplazar o añadir y su vez anterior). Al añadir, se abre el primero.
  useFocusEffect(
    useCallback(() => {
      if (!sesion) return;
      const acciones = recogerAcciones();
      if (acciones.length === 0) return;
      acciones.forEach(dispatch);
      const añadir = acciones.find((a) => a.type === 'añadirEjercicios');
      if (añadir) setAbiertos((actuales) => (actuales.includes(sesion.ejercicios.length) ? actuales : alternarAbierto(actuales, sesion.ejercicios.length)));
    }, [sesion])
  );

  // El descanso que siga en curso (p. ej. tras cerrar la app con él contando), al abrir y al volver.
  const sincronizarDescanso = useCallback(async () => {
    const d = await descanso.alVolver();
    // Al volver a la sesión, el descanso sale del archivo con la serie que lo empezó (serieId): así
    // su pastilla sigue encendida, no solo la píldora flotante.
    setEnDescanso(d ? { inicio: d.inicio, fin: d.fin, serieId: d.serieId ?? null } : null);
  }, []);
  useEffect(() => {
    sincronizarDescanso();
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && sincronizarDescanso());
    return () => sub.remove();
  }, [sincronizarDescanso]);

  // La vez anterior y los datos del panel (13f, GET /sessions/contexto), y la nota de la última vez:
  // una vez por sesión y guardados en ella, como en la web (así siguen al reabrir sin cobertura). Si
  // fallan, se reintenta la próxima vez que se abra. También cubre las sesiones empezadas antes del
  // 13f, que tienen `anteriores` pero no `contexto`.
  const faltaContexto = Boolean(sesion) && !sesion.contexto;
  useEffect(() => {
    if (!faltaContexto) return;
    const ids = idsSinBloquear(sesion);
    if (ids.length === 0) return;
    pedirContexto(ids)
      .then((contexto) => contexto && !cerrando.current && dispatch({ type: 'guardarContexto', contexto }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaContexto]);
  const faltaNota = Boolean(sesion?.workoutId) && sesion.notaAnterior === undefined;
  useEffect(() => {
    if (!faltaNota) return;
    api
      .pedir(`/sessions/previous-note?workoutId=${sesion.workoutId}`)
      .then(async (r) => r.ok && dispatch({ type: 'guardarNotaAnterior', notaAnterior: (await r.json()).notaAnterior }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaNota]);

  if (!sesion) return <View style={estilos.pantalla} />;

  const empezarDescanso = async (exerciseIndex, setIndex, sesionTrasMarcar) => {
    // El calentamiento tiene su propio descanso (13c-bis).
    const ej = sesion.ejercicios[exerciseIndex];
    const segundos = descansoDeSerie(ej, ej.sets[setIndex]);
    if (!(segundos > 0)) return;
    const serieId = sesion.ejercicios[exerciseIndex].sets[setIndex].id;
    const r = await descanso.empezar({ segundos, rutina: sesion.nombre, siguiente: textoSiguiente(sesionTrasMarcar, exerciseIndex, setIndex), serieId });
    setAvisos({ sinSonido: !r.sonara, conRetraso: r.sonara && r.puntual === false });
    setEnDescanso({ inicio: r.inicio, fin: r.fin, serieId });
  };

  // ¿El descanso en marcha es el de esta serie? Por su id, no por su posición: sigue valiendo al
  // reordenar ejercicios y al volver a entrar en la sesión.
  const esDeLaSerie = (exerciseIndex, setIndex) => enDescanso?.serieId != null && enDescanso.serieId === sesion.ejercicios[exerciseIndex]?.sets[setIndex]?.id;

  const alternar = (exerciseIndex, setIndex) => {
    const marcando = !sesion.ejercicios[exerciseIndex].sets[setIndex].completada;
    // `ahora`: la hora de completarla (completadaEn, 13c), que pone la pantalla y no el reducer.
    const accion = { type: 'alternarCompletada', exerciseIndex, setIndex, ahora: Date.now() };
    dispatch(accion);
    if (marcando) empezarDescanso(exerciseIndex, setIndex, sesionReducer(sesion, accion));
    else if (esDeLaSerie(exerciseIndex, setIndex)) saltarDescanso();
  };

  const quitarSerie = (exerciseIndex, setIndex) => {
    const delDescanso = esDeLaSerie(exerciseIndex, setIndex);
    dispatch({ type: 'quitarSerie', exerciseIndex, setIndex });
    if (delDescanso) saltarDescanso();
  };

  const saltarDescanso = async () => {
    await descanso.terminar();
    setEnDescanso(null);
  };
  const cambiarDescanso = async (segundos) => {
    const r = await descanso.cambiar(segundos);
    if (r) setEnDescanso((d) => d && { ...d, inicio: r.inicio, fin: r.fin });
  };

  // Arrastrar un ejercicio (como la web, bloque 9b): el reducer cambia el orden; el ejercicio
  // abiertos señalan por posición, así que se recolocan para seguir a los mismos (el descanso va por id).
  const moverEjercicio = (desde, hasta) => {
    dispatch({ type: 'moverEjercicio', desde, hasta });
    setAbiertos((actuales) => abiertosTrasMover(actuales, desde, hasta));
  };

  const resumen = calcularResumen(sesion);

  // Terminar: como en la web, antes se mira qué ejercicios ya no existen para avisar de lo que no
  // se guardará. Sin cobertura no se puede mirar: se guarda igual (queda pendiente) y, si al final
  // alguno no existe, el servidor lo dirá y la sesión vuelve aquí sin perder nada.
  const terminar = async () => {
    setError('');
    if (resumen.setsCompletados === 0) {
      setError('No has completado ninguna serie. Marca alguna antes de terminar.');
      return;
    }
    let borrados = [];
    try {
      const r = await api.pedir('/exercises');
      if (r.ok) borrados = ejerciciosBorradosConSeries(sesion, new Set((await r.json()).exercises.map((e) => e._id)));
    } catch {
      // Sin red: se sigue.
    }
    const idsBorrados = new Set(borrados.map((ej) => ej.exerciseId));
    const aGuardar = calcularResumen({ ...sesion, ejercicios: sesion.ejercicios.filter((ej) => !idsBorrados.has(ej.exerciseId)) });
    if (aGuardar.setsCompletados === 0) {
      setError(`${avisoEjerciciosBorrados(borrados)} No queda ninguna serie que guardar: descarta la sesión.`);
      return;
    }
    const duracion = formatCronometro((Date.now() - sesion.startTime) / 1000);
    // Los mismos textos que el diálogo de terminar de la web.
    const ok = await preguntar({
      titulo: '¿Terminar la sesión?',
      mensaje:
        `Resumen: ${contar(aGuardar.ejerciciosCompletados, 'ejercicio', 'ejercicios')} · ${contar(aGuardar.setsCompletados, 'serie', 'series')} · ${duracion}. Se guardará en el historial.` +
        (borrados.length > 0 ? ` ${avisoEjerciciosBorrados(borrados)}` : ''),
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Terminar y guardar', variante: 'primary', valor: true },
      ],
    });
    if (ok) guardar(idsBorrados);
  };

  const guardar = async (idsBorrados) => {
    setGuardando(true);
    cerrando.current = true;
    const r = await guardado.terminar(sesion, construirEnvio(sesion, { idsBorrados, ahora: Date.now(), conLugar }));
    setGuardando(false);
    if (r.estado === 'error') {
      cerrando.current = false;
      return setError(r.mensaje);
    }
    await descanso.terminar();
    setEnDescanso(null);
    if (r.estado === 'guardada') {
      actualizarWidget(api);
      // Cambios respecto a la rutina (13c-bis, D9), sin los ejercicios que ya no existen. Solo con la
      // sesión ya guardada: sin cobertura (en la bandeja) tampoco se podría actualizar la rutina.
      const sinBorrados = { ...sesion, ejercicios: sesion.ejercicios.filter((ej) => !idsBorrados.has(ej.exerciseId)) };
      await ofrecerActualizarRutina(sinBorrados);
      return salirA('/historial', { actualizado: String(Date.now()), records: JSON.stringify(recordsDeSesion(r.sesionGuardada)) });
    }
    salirA('/historial', { actualizado: String(Date.now()), records: JSON.stringify(r.records), provisional: '1' });
  };

  // "¿Actualizar la rutina?" (diseño SesionActiva): la lista de cambios y dos opciones; cerrar es
  // mantener la original. Si falla al actualizar, se dice y se puede reintentar: la sesión ya está
  // guardada pase lo que pase.
  const ofrecerActualizarRutina = async (sesionGuardada) => {
    const lista = cambiosRutina(sesionGuardada, { conCalentamiento });
    if (lista.length === 0) return;
    let mensajeError = '';
    for (;;) {
      const eleccion = await preguntar({
        hecho: 'Sesión guardada',
        titulo: '¿Actualizar la rutina?',
        mensaje: mensajeError || `Hoy has hecho ${sesionGuardada.nombre} con estos cambios:`,
        lista: lista.map(textoCambio),
        botones: [
          { texto: 'Mantener la original', variante: 'outline', valor: false },
          { texto: mensajeError ? 'Reintentar' : 'Actualizar la rutina', variante: 'primary', valor: true },
        ],
      });
      if (!eleccion) return;
      try {
        const r = await api.pedir(`/workouts/${sesionGuardada.workoutId}`, {
          method: 'PUT',
          body: JSON.stringify({ ejercicios: rutinaActualizada(sesionGuardada, { conCalentamiento }) }),
        });
        if (r.ok) return;
        if (r.status === 404) {
          mensajeError = 'Esa rutina ya no existe. La sesión está guardada.';
          return preguntar({ titulo: 'No se pudo actualizar', mensaje: mensajeError, botones: [{ texto: 'Entendido', variante: 'outline', valor: true }] });
        }
      } catch {
        // Sin red: se dice abajo.
      }
      mensajeError = 'No se ha podido actualizar la rutina. La sesión está guardada; inténtalo de nuevo.';
    }
  };

  const descartar = async () => {
    const ok = await preguntar({
      titulo: '¿Descartar esta sesión?',
      mensaje: 'Se perderá todo lo que hayas registrado en este entrenamiento. Esta acción no se puede deshacer.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Descartar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    cerrando.current = true;
    await guardado.olvidar();
    await descanso.terminar();
    irARutinas();
  };

  const verPictograma = (ej) =>
    router.push({
      pathname: '/pictograma',
      params: {
        id: elegirPictograma(ej) ?? '',
        nombre: ej.exerciseNombre,
        grupo: ej.grupoMuscular && opciones ? etiquetaDe(opciones.gruposMusculares, ej.grupoMuscular) : (ej.grupoMuscular ?? ''),
        tipo: ej.tipo && opciones ? etiquetaDe(opciones.tipos, ej.tipo) : (ej.tipo ?? ''),
      },
    });

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      {/* Arriba, como CabeceraApp: volver a la izquierda y el crono a la derecha, en su píldora de
          cristal con borde verde. El título y la fecha van debajo, en el contenido. */}
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver a las rutinas (la sesión sigue)" onPress={() => irARutinas()} />
        <Reloj>
          {(ahora) => (
            <View style={estilos.crono}>
              <ContornoCristal radio={tokens.radio.pill} activo />
              <Text style={estilos.cronoTexto} numberOfLines={1} accessibilityLabel={`Tiempo de sesión ${formatCronometro((ahora - sesion.startTime) / 1000)}`}>
                {formatCronometro((ahora - sesion.startTime) / 1000)}
              </Text>
            </View>
          )}
        </Reloj>
      </View>

      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        <ScrollView
          scrollEnabled={!arrastrando}
          contentContainerStyle={[estilos.contenido, enDescanso && { paddingBottom: ALTO_DESCANSO_FLOTANTE + tokens.espacio.xl }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={estilos.titulos}>
            <Text style={estilos.titulo} numberOfLines={2} accessibilityRole="header">{sesion.nombre}</Text>
            {/* La fecha corta, con el año, en una línea ("lun, 30 nov 2026"). */}
            <Text style={estilos.subtitulo} numberOfLines={1}>
              {new Date(sesion.startTime).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            {conLugar && lugares ? (
              <View style={estilos.lugar}>
                <SelectorLugar
                  lugares={lugares}
                  valor={sesion.lugarId}
                  ultimoId={sesion.ultimoLugarId}
                  onElegir={(lugarId) => dispatch({ type: 'elegirLugar', lugarId })}
                  onCrear={crearLugar}
                />
              </View>
            ) : null}
          </View>
          {sesion.notaAnterior ? (
            <Pressable onPress={() => setNotaAbierta((a) => !a)} accessibilityRole="button" accessibilityState={{ expanded: notaAbierta }} style={estilos.notaAnterior}>
              <ContornoCristal radio={tokens.radio.md} />
              <Text style={estilos.notaAnteriorTexto} numberOfLines={notaAbierta ? undefined : 2}>
                <Text style={estilos.notaAnteriorCuando}>La última vez ({formatFechaRelativa(sesion.notaAnterior.fecha)}): </Text>
                «{sesion.notaAnterior.texto}»
              </Text>
            </Pressable>
          ) : null}

          {/* Los ejercicios se reordenan arrastrando desde el asa ⋮⋮, como en la web. */}
          <ListaOrdenable ids={sesion.ejercicios.map((ej) => ej.exerciseId)} onMover={moverEjercicio} onArrastrando={setArrastrando}>
          {(id, asa) => {
            const exerciseIndex = sesion.ejercicios.findIndex((e) => e.exerciseId === id);
            const ej = sesion.ejercicios[exerciseIndex];
            // En Lite, el calentamiento no se ve ni cuenta en "2/4" (13c-bis).
            const visibles = seriesVisibles(ej, conCalentamiento);
            const hechas = visibles.filter(({ set }) => set.completada).length;
            const completo = visibles.length > 0 && hechas === visibles.length;
            const estaAbierto = abiertos.includes(exerciseIndex) && !ej.bloqueado;
            const linea = lineaGrupoTipo(ej, opciones, etiquetaDe);
            // El panel de datos (13f), solo del que está abierto: null sin contexto o en cardio.
            const panel = estaAbierto ? panelDeEjercicio(sesion, exerciseIndex) : null;
            return (
              <View style={[estilos.tarjeta, ej.bloqueado && estilos.tarjetaBloqueada]}>
                {/* Abierta (lo activo) o con todas sus series hechas (como exerciseCardCompleted en la
                    web): el borde en verde tenue. */}
                <ContornoCristal radio={tokens.radio.lg} activo={estaAbierto || completo} />
                <View style={estilos.tarjetaCabecera}>
                  <Asa {...asa} accessibilityLabel={`Mover ${ej.exerciseNombre}`} />
                  {/* Con los pictogramas apagados no hay nada que ver en grande: la Miniatura sola. */}
                  {figuraAPintar(elegirPictograma(ej)) ? (
                    <Pressable onPress={() => verPictograma(ej)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Ver «${ej.exerciseNombre}» en grande`}>
                      <Miniatura id={elegirPictograma(ej)} tam={40} />
                    </Pressable>
                  ) : (
                    <Miniatura id={null} tam={40} />
                  )}
                  <Pressable
                    onPress={() => !ej.bloqueado && setAbiertos((actuales) => alternarAbierto(actuales, exerciseIndex))}
                    disabled={ej.bloqueado}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: estaAbierto, disabled: ej.bloqueado }}
                    style={estilos.tarjetaTitulo}
                  >
                    <View style={estilos.flex}>
                      <Text style={estilos.nombre} numberOfLines={2}>{ej.exerciseNombre}</Text>
                      {linea ? <Text style={estilos.linea} numberOfLines={1}>{linea}</Text> : null}
                    </View>
                    {ej.bloqueado ? (
                      <Text style={estilos.proximamente}>Próximamente</Text>
                    ) : (
                      <>
                        <Text style={[estilos.cuenta, completo && estilos.cuentaCompleta]}>{hechas}/{visibles.length}</Text>
                        <Icono nombre={estaAbierto ? 'arriba' : 'abajo'} tam={20} />
                      </>
                    )}
                  </Pressable>
                </View>

                {estaAbierto ? (
                  <View style={estilos.series}>
                    {panel ? <PanelDatos panel={panel} lite={lite} abierto={panelAbierto} onAlternar={alternarPanel} etiquetaMusculo={etiquetaMusculo} /> : null}
                    {/* Las columnas, en versalitas pequeñas, con los anchos de FilaSerie. */}
                    <View style={estilos.columnas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <Text style={[estilos.columna, { width: 24 }]}>#</Text>
                      <Text style={[estilos.columna, estilos.flex]}>Peso (kg)</Text>
                      <Text style={[estilos.columna, estilos.flex]}>Reps</Text>
                      <Text style={[estilos.columna, { width: 64 }]}>Desc.</Text>
                      <View style={{ width: 32 }} />
                    </View>
                    {visibles.map(({ set: serie, setIndex }, posicion) => {
                      const anterior = serieAnterior(sesion, exerciseIndex, setIndex);
                      const activa = enDescanso?.serieId != null && enDescanso.serieId === serie.id;
                      const calentamiento = esCalentamiento(serie);
                      const numero = numerosDeSerie(visibles.map((v) => v.set))[posicion];
                      // Rótulos de grupo (13c): solo si se ve algún calentamiento, que va siempre
                      // delante. setIndex es la posición real (la de las acciones); posicion, la que se ve.
                      const conGrupos = visibles.some((v) => esCalentamiento(v.set));
                      const rotulo = !conGrupos
                        ? null
                        : posicion === 0
                          ? 'Calentamiento'
                          : !calentamiento && esCalentamiento(visibles[posicion - 1].set)
                            ? 'Series'
                            : null;
                      return (
                        <View key={serie.id}>
                          {rotulo ? <Text style={estilos.grupo} accessibilityRole="header">{rotulo}</Text> : null}
                          <FilaSerie
                            numero={numero}
                            calentamiento={calentamiento}
                            serie={serie}
                            anterior={anterior}
                            descansoSegundos={descansoDeSerie(ej, serie)}
                            descanso={activa && enDescanso.inicio ? { inicio: enDescanso.inicio, fin: enDescanso.fin } : null}
                            onCambiar={(cambios) => dispatch({ type: 'actualizarSerie', exerciseIndex, setIndex, cambios })}
                            onAlternar={() => alternar(exerciseIndex, setIndex)}
                            onDescanso={() => empezarDescanso(exerciseIndex, setIndex, sesion)}
                            onQuitar={() => quitarSerie(exerciseIndex, setIndex)}
                          />
                          {conEsfuerzo ? (
                            <EsfuerzoSerie
                              rpe={serie.rpe ?? null}
                              rpeAnterior={anterior?.rpe ?? null}
                              modo={modoEsfuerzo}
                              rango={rangoEsfuerzo}
                              numeroSerie={calentamiento ? `${numero} de calentamiento` : numero}
                              abierta={esfuerzoAbierto === serie.id}
                              onAbrir={() => setEsfuerzoAbierto(serie.id)}
                              onCerrar={() => setEsfuerzoAbierto(null)}
                              onElegir={(rpe) => dispatch({ type: 'actualizarSerie', exerciseIndex, setIndex, cambios: { rpe } })}
                            />
                          ) : null}
                        </View>
                      );
                    })}
                    <View style={estilos.accionesEjercicio}>
                      <AccionTexto texto="+ Serie" etiqueta="Añadir serie" onPress={() => dispatch({ type: 'añadirSerie', exerciseIndex, id: crearId() })} />
                      {/* 13c-bis: en Lite no hay calentamiento que añadir. */}
                      {conCalentamiento ? (
                        <AccionTexto texto="+ Calentamiento" etiqueta="Añadir calentamiento" onPress={() => dispatch({ type: 'añadirSerie', exerciseIndex, id: crearId(), calentamiento: true })} />
                      ) : null}
                      <AccionTexto
                        texto={conCalentamiento ? 'Reemplazar' : 'Reemplazar ejercicio'}
                        etiqueta="Reemplazar ejercicio"
                        estilo={estilos.accionDerecha}
                        onPress={() => router.push({ pathname: '/elegir', params: { indice: String(exerciseIndex) } })}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          }}
          </ListaOrdenable>

          <AccionDiscontinua texto="+ Añadir ejercicio" onPress={() => router.push('/elegir')} />

          <View style={estilos.notas}>
            <Text style={estilos.etiqueta}>
              Notas <Text style={estilos.opcional}>(opcional)</Text>
            </Text>
            <TextInput
              style={estilos.areaNotas}
              value={sesion.notas ?? ''}
              onChangeText={(texto) => dispatch({ type: 'escribirNotas', texto })}
              multiline
              maxLength={MAX_NOTAS}
              placeholder="Cómo ha ido, qué cambiar la próxima vez…"
              placeholderTextColor={tokens.color.textMuted}
              accessibilityLabel="Notas de la sesión"
              selectionColor={tokens.color.accent}
            />
            <Text style={estilos.contador}>{(sesion.notas ?? '').length}/{MAX_NOTAS}</Text>
          </View>

          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <View style={estilos.terminar}>
            <Boton texto={guardando ? 'Guardando…' : 'Terminar sesión'} onPress={terminar} desactivado={guardando} tam="lg" estilo={estilos.botonTerminar} />
          </View>
          <View style={estilos.descartar}>
            <BotonEliminar texto="Descartar sesión" onPress={descartar} desactivado={guardando} />
          </View>
        </ScrollView>

        {enDescanso?.inicio ? <DescansoFlotante descanso={enDescanso} avisos={avisos} onCambiar={cambiarDescanso} onSaltar={saltarDescanso} /> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, paddingHorizontal: MAQUETA.margen },
  // El crono, en su píldora de cristal con borde verde (como la pastilla del descanso que cuenta). Sin ancho
  // mínimo: el de la web (110) es para su cifra de 24 px; con la de 16 sobraba hueco a los lados.
  crono: { alignItems: 'center', paddingVertical: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, ...estiloCristal() },
  cronoTexto: { ...fuenteMono, fontSize: tokens.letra.base, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
  titulos: { gap: 2, marginBottom: tokens.espacio.sm }, // + el hueco de la lista: 24, como la web
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  lugar: { marginTop: tokens.espacio.sm }, // el chip del lugar (bloque 19), bajo la fecha
  // 16 entre bloques, como la lista de tarjetas de la web; los de debajo de la lista suman su margen
  // para llegar a los 24 de la web entre secciones (y 40 antes de Terminar y de Descartar).
  contenido: { paddingHorizontal: MAQUETA.margen, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio['2xl'], gap: MAQUETA.tarjetas },
  notaAnterior: { padding: tokens.espacio.md, borderRadius: tokens.radio.md, ...estiloCristal() },
  notaAnteriorTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  notaAnteriorCuando: { color: tokens.color.textMuted },
  tarjeta: { padding: tokens.espacio.md, gap: tokens.espacio.sm, borderRadius: tokens.radio.lg, ...estiloCristal() },
  tarjetaBloqueada: { opacity: 0.6 },
  tarjetaCabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, marginLeft: -tokens.espacio.sm },
  tarjetaTitulo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 48 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: 2 },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cuentaCompleta: { color: tokens.color.accent },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  // Abierto: una línea separa la cabecera de las series.
  series: { gap: tokens.espacio.xs, marginTop: tokens.espacio.xs, paddingTop: tokens.espacio.md, borderTopWidth: 1, borderTopColor: tokens.color.border },
  columnas: { flexDirection: 'row', gap: tokens.espacio.sm, paddingHorizontal: 6, paddingBottom: tokens.espacio.xs },
  columna: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: tokens.color.textMuted, textAlign: 'center' },
  // "Calentamiento" y "Series" (13c): el estilo de las columnas, a la izquierda.
  grupo: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: tokens.color.textMuted, paddingHorizontal: 6, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio.xs },
  // A los dos lados; si no caben en una fila, se apilan.
  // "+ Serie" y "+ Calentamiento" a la izquierda y "Reemplazar" a la derecha; si no caben, bajan.
  accionesEjercicio: { flexDirection: 'row', flexWrap: 'wrap', marginTop: tokens.espacio.sm },
  accionDerecha: { marginLeft: 'auto' },
  accionTexto: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.espacio.sm },
  anadir: { flexGrow: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.border, marginTop: tokens.espacio.sm },
  anadirPulsado: { borderColor: tokens.color.borderAccent },
  anadirTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  anadirTextoPulsado: { color: tokens.color.accent },
  notas: { gap: tokens.espacio.xs, marginTop: tokens.espacio.sm },
  // Como la etiqueta de Campo, para que todas se vean iguales.
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcional: { color: tokens.color.textMuted, fontWeight: 'normal' },
  contador: { ...fuenteMono, alignSelf: 'flex-end', fontSize: tokens.letra.sm, color: tokens.color.textMuted, fontVariant: ['tabular-nums'] },
  areaNotas: {
    ...fuente(),
    minHeight: 88,
    padding: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
    textAlignVertical: 'top',
  },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error, padding: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.dangerFill },
  // Como en la web: la acción destructiva, discreta y a la derecha, al final.
  // "Terminar sesión", centrado y a su ancho (a todo el ancho competía con el resto), como la web.
  terminar: { alignItems: 'center', paddingTop: tokens.espacio.lg },
  botonTerminar: { minWidth: 200, maxWidth: 280 },
  // Separada del botón principal por una línea.
  descartar: { alignItems: 'flex-end', marginTop: tokens.espacio.lg, paddingTop: tokens.espacio.md, borderTopWidth: 1, borderTopColor: tokens.color.border },
});
