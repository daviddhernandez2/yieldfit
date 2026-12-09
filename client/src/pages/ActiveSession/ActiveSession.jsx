import { Fragment, useCallback, useState, useEffect, useReducer, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readActiveSession, writeActiveSession, clearActiveSession } from "@/utils/activeSession.js";
import { ejerciciosBorradosConSeries, serieAnterior, avisoEjerciciosBorrados, contar, calcularResumen, construirEnvio, sesionReducer, numerosDeSerie, descansoDeSerie, seriesVisibles } from "@compartido/sesionActiva.js";
import { cambiosRutina, rutinaActualizada } from "@compartido/cambiosRutina.js";
import { esCalentamiento } from "@compartido/series.js";
import { preferenciasEfectivas } from "@compartido/preferencias.js";
import { createSession, getContexto, getPreviousNote } from "@/api/sessions.js";
import { panelDeEjercicio } from "@compartido/panelDatos.js";
import PanelDatos from "@/pages/ActiveSession/PanelDatos.jsx";
import { leerPanelAbierto, guardarPanelAbierto } from "@/utils/panelDatos.js";
import { recordsDeSesion } from "@compartido/records.js";
import { listExercises } from "@/api/exercises.js";
import { updateWorkout } from "@/api/workouts.js";
import CambiosRutina from "@/components/CambiosRutina/CambiosRutina.jsx";
import Button from "@/components/Button/Button.jsx";
import DeleteButton from "@/components/DeleteButton/DeleteButton.jsx";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog.jsx";
import Proximamente from "@/components/Proximamente/Proximamente.jsx";
import NombreEjercicio from "@/components/NombreEjercicio/NombreEjercicio.jsx";
import PictogramaEjercicio from "@/components/PictogramaEjercicio/PictogramaEjercicio.jsx";
import ListaOrdenable, { Asa } from "@/components/ListaOrdenable/ListaOrdenable.jsx";
import { abiertosTrasMover, alternarAbierto, indiceTrasMover } from "@compartido/orden.js";
import useOpcionesEjercicio from "@/hooks/useOpcionesEjercicio.js";
import styles from "@/pages/ActiveSession/ActiveSession.module.css";
import { formatCronometro, formatFechaRelativa } from "@compartido/formato.js";
import AreaTexto from "@/components/AreaTexto/AreaTexto.jsx";
import EsfuerzoSerie from "@/pages/ActiveSession/EsfuerzoSerie.jsx";
import { useAuth } from "@/hooks/useAuth.js";
import { seMuestra } from "@compartido/esfuerzo.js";
import SelectorLugar from "@/components/SelectorLugar/SelectorLugar.jsx";
import useLugares from "@/hooks/useLugares.js";
import { nombreDeLugar } from "@compartido/lugares.js";

// Formatea segundos como MM:SS. Sigue creciendo pasada la hora (65:30).
// Cronómetro y descanso: "07:05", y desde la hora "1:30:05" (compartido/formato.js, bloque 11d).
const formatTiempo = formatCronometro;

// Límite de las notas: el mismo que el modelo Session del servidor (bloque 11d).
const MAX_NOTAS = 500;

const IconChevronDown = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IconCheck = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconTrash = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </svg>
);

// Pantalla principal de la sesión activa.
// Estructura:
//  - session: la sesión tal como se guarda en localStorage. Se cambia solo con
//    dispatch (useReducer); los cambios posibles están en compartido/sesionActiva.js.
//  - restTimer: descanso actual (no persiste); recuerda el ejercicio y el id de la serie
//    y el timestamp exacto en que se marcó completada. Se calcula por
//    diferencia de tiempos para ser preciso aunque el navegador se pause.
//  - abiertos: las posiciones de los ejercicios abiertos (varios a la vez, 13f).
export default function ActiveSession() {
  const navigate = useNavigate();
  const location = useLocation();

  // La sesión se cambia con acciones (dispatch) y no con setSession: todos los cambios
  // posibles están en compartido/sesionActiva.js, probados sin React (0031).
  const [session, dispatch] = useReducer(sesionReducer, null);
  // Solo para los textos de grupo y tipo bajo cada nombre ("Máquinas" con tilde). Si no
  // llegan (sin cobertura), NombreEjercicio muestra el valor guardado.
  const { opciones } = useOpcionesEjercicio();
  // El nombre de un músculo ("Pecho") para el panel de datos; sin opciones, el valor tal cual.
  const etiquetaMusculo = (valor) => opciones?.musculos?.find((m) => m.value === valor)?.label ?? valor;
  // Al volver de añadir ejercicios (bloque 11d) se abre el primero añadido; si no, el primero. Se
  // pueden abrir varios a la vez (13f): cada uno se abre y se cierra por su cuenta.
  const [abiertos, setAbiertos] = useState(() => [location.state?.abrir ?? 0]);
  // Esfuerzo por serie (bloque 5c): se ve solo con RPE o RIR elegido en Perfil, y con el rango que
  // manda el servidor. `esfuerzoAbierto` es el id de la serie con los valores abiertos: uno solo,
  // así que abrir otra cierra la anterior.
  const { user } = useAuth();
  // Con las preferencias efectivas: en Lite, el esfuerzo es siempre "no" (FIJAS_EN_LITE).
  const modoEsfuerzo = preferenciasEfectivas(user?.preferencias).esfuerzo;
  const rangoEsfuerzo = opciones?.esfuerzo?.rpe ?? null;
  const conEsfuerzo = seMuestra(modoEsfuerzo) && rangoEsfuerzo !== null;
  const [esfuerzoAbierto, setEsfuerzoAbierto] = useState(null);
  // Calentamientos (13c-bis): vienen de la rutina y se añaden con "+ Calentamiento". En Lite no se
  // ven en ningún sitio (seriesVisibles), aunque sigan en la sesión.
  const conCalentamiento = preferenciasEfectivas(user?.preferencias).tipoSerie;
  const cerrarEsfuerzo = useCallback(() => setEsfuerzoAbierto(null), []);
  // El descanso en marcha: { exerciseIndex, setId, completedAt }. La serie va por su id y no por su
  // posición: un calentamiento añadido (13c-bis) mueve las series de detrás.
  const [restTimer, setRestTimer] = useState(null);
  // Si el panel de datos (13f) está abierto: uno para todos los ejercicios, y se recuerda en este
  // dispositivo. En Lite, el panel enseña solo el récord y el peso que lo bate.
  const [panelAbierto, setPanelAbierto] = useState(leerPanelAbierto);
  const alternarPanel = () =>
    setPanelAbierto((abierto) => {
      guardarPanelAbierto(!abierto);
      return !abierto;
    });
  const lite = preferenciasEfectivas(user?.preferencias).modo === "lite";
  // El lugar del entrenamiento (bloque 19), solo con la preferencia encendida (en Lite, siempre
  // apagada). Al empezar llega el de la última sesión con el contexto (guardarContexto).
  const conLugar = preferenciasEfectivas(user?.preferencias).lugar;
  const { lugares, crear: crearLugar } = useLugares(conLugar);
  // Un lugar que ya no existe (se quitó en otro dispositivo después de la última sesión) cuenta
  // como ninguno: si se enviara, el servidor rechazaría la sesión.
  const lugarPerdido = Boolean(lugares && session?.lugarId && !nombreDeLugar(lugares, session.lugarId));
  useEffect(() => {
    if (lugarPerdido) dispatch({ type: "elegirLugar", lugarId: null });
  }, [lugarPerdido]);
  // Si la nota de la última vez se ve entera o recortada a 2 líneas (bloque 11d).
  const [notaAbierta, setNotaAbierta] = useState(false);
  const [confirmTerminar, setConfirmTerminar] = useState(false);
  const [confirmDescartar, setConfirmDescartar] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Candado contra el doble envío: el estado `submitting` tarda un repintado en llegar, y dos
  // toques seguidos en "Terminar y guardar" pasaban los dos y guardaban la sesión dos veces
  // (2026-11-30, con Render despertando). La ref cambia en el acto.
  const enviando = useRef(false);
  // Ejercicios con series hechas que ya no existen: se calculan al pulsar
  // "Terminar sesión" y no se envían al guardar.
  const [borrados, setBorrados] = useState([]);
  // Tras guardar, si la sesión difiere de su rutina (13c-bis, D9): { lista, ejercicios, records }.
  // La sesión ya está guardada; solo queda decidir si la rutina cambia.
  const [cambiosPendientes, setCambiosPendientes] = useState(null);
  const [actualizando, setActualizando] = useState(false);
  const [errorRutina, setErrorRutina] = useState("");

  const [, setTick] = useState(0);

  useEffect(() => {
    const activa = readActiveSession();
    if (!activa) {
      navigate("/workouts", { replace: true });
      return;
    }
    dispatch({ type: "cargar", sesion: activa });
  }, [navigate]);

  useEffect(() => {
    if (!session) return;
    const intervalo = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(intervalo);
  }, [session]);

  useEffect(() => {
    if (session) writeActiveSession(session);
  }, [session]);

  // La vez anterior y los datos del panel (13f): se piden UNA vez por sesión activa
  // (GET /api/sessions/contexto) y se guardan dentro de ella (y por tanto en localStorage). Si
  // falla (p. ej. sin cobertura), el entreno sigue igual, sin "anterior" ni panel, y se reintenta
  // la próxima vez que se abra la sesión. También cubre las sesiones empezadas antes del 13f:
  // tienen `anteriores` pero no `contexto`.
  const faltaContexto = Boolean(session) && !session.contexto;
  useEffect(() => {
    if (!faltaContexto) return;
    let montado = true;
    // Los bloqueados (cardio) no tienen series en la sesión: no necesitan "anterior".
    const ids = session.ejercicios.filter((ej) => !ej.bloqueado).map((ej) => ej.exerciseId);
    if (ids.length === 0) return;
    getContexto(ids)
      .then((response) => {
        if (montado) dispatch({ type: "guardarContexto", contexto: response.data });
      })
      .catch(() => {
        // Sin "anterior" ni panel no se rompe nada: se ignora a propósito.
      });
    return () => {
      montado = false;
    };
    // Solo depende de si faltan: `session` cambia con cada tecla y no debe repetir la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaContexto]);

  // "La nota de la última vez" (bloque 11d): igual que la serie anterior, se pide una vez y se
  // guarda en la sesión (y en localStorage), así se sigue viendo al recargar sin cobertura.
  // Sin rutina (no debería pasar) no hay nada que buscar. Si falla, se reintenta al reabrir.
  const faltaNotaAnterior = Boolean(session?.workoutId) && session.notaAnterior === undefined;
  useEffect(() => {
    if (!faltaNotaAnterior) return;
    let montado = true;
    getPreviousNote(session.workoutId)
      .then((response) => {
        if (montado) dispatch({ type: "guardarNotaAnterior", notaAnterior: response.data.notaAnterior });
      })
      .catch(() => {
        // Sin la nota no se rompe nada: se ignora a propósito.
      });
    return () => {
      montado = false;
    };
    // Mismo motivo que arriba: solo depende de si falta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaNotaAnterior]);

  if (!session) return null;

  const elapsedSeconds = Math.floor((Date.now() - session.startTime) / 1000);

  const updateSet = (exerciseIndex, setIndex, cambios) => {
    dispatch({ type: "actualizarSerie", exerciseIndex, setIndex, cambios });
  };

  // Toggle de completada.
  //   - El cambio de la sesión (y el atajo de repetir al marcar) lo hace el reducer.
  //   - Aquí solo queda el timer de descanso, que es estado de la pantalla, no de la
  //     sesión: si marca, arranca; si desmarca, se limpia si era el de esa serie.
  const handleToggleCompletada = (exerciseIndex, setIndex) => {
    const set = session.ejercicios[exerciseIndex].sets[setIndex];
    const ahora = Date.now();

    // `ahora`: la hora de completarla (completadaEn, 13c), que pone la pantalla y no el reducer.
    dispatch({ type: "alternarCompletada", exerciseIndex, setIndex, ahora });

    if (!set.completada) {
      setRestTimer({ exerciseIndex, setId: set.id, completedAt: ahora });
    } else if (restTimer && restTimer.setId === set.id) {
      setRestTimer(null);
    }
  };

  // Reactivar el timer de una serie ya completada (nuevo comportamiento del PDF).
  // Útil cuando el usuario quiere volver a cronometrar el mismo descanso sin
  // desmarcar la serie. Reinicia el completedAt al momento actual.
  const handleReiniciarDescanso = (exerciseIndex, setIndex) => {
    setRestTimer({ exerciseIndex, setId: session.ejercicios[exerciseIndex].sets[setIndex].id, completedAt: Date.now() });
  };

  // El id se genera aquí y no en el reducer, que tiene que ser puro (mismo resultado para
  // la misma acción). Es el id local estable que usa React como key de la fila.
  // `calentamiento` (13c-bis): "+ Calentamiento" la pone al final del calentamiento.
  const handleAñadirSerie = (exerciseIndex, calentamiento = false) => {
    dispatch({ type: "añadirSerie", exerciseIndex, id: crypto.randomUUID(), calentamiento });
  };

  const handleQuitarSerie = (exerciseIndex, setIndex) => {
    const { id } = session.ejercicios[exerciseIndex].sets[setIndex];
    dispatch({ type: "quitarSerie", exerciseIndex, setIndex });

    if (restTimer && restTimer.setId === id) {
      setRestTimer(null);
    }
  };

  // Arrastrar un ejercicio (bloque 9b): el reducer cambia el orden; el temporizador y el
  // ejercicio abierto señalan por posición, así que se recolocan para seguir al mismo.
  const handleMoverEjercicio = (desde, hasta) => {
    dispatch({ type: "moverEjercicio", desde, hasta });
    setRestTimer((t) => t && { ...t, exerciseIndex: indiceTrasMover(t.exerciseIndex, desde, hasta) });
    setAbiertos((actuales) => abiertosTrasMover(actuales, desde, hasta));
  };

  const handleToggleExpand = (index) => {
    setAbiertos((actuales) => alternarAbierto(actuales, index));
  };

  const resumen = calcularResumen(session);

  // Ids de los ejercicios que no se enviarán al guardar.
  const idsBorrados = new Set(borrados.map((ej) => ej.exerciseId));
  // Resumen de lo que de verdad se va a guardar (sin los ejercicios borrados).
  const resumenAGuardar = calcularResumen({
    ...session,
    ejercicios: session.ejercicios.filter((ej) => !idsBorrados.has(ej.exerciseId)),
  });

  // Antes de abrir el diálogo se comprueba qué ejercicios siguen existiendo, para
  // que el aviso de lo que no se guardará aparezca ANTES de guardar.
  const handleAbrirTerminar = async () => {
    setErrorMessage("");
    if (resumen.setsCompletados === 0) {
      setErrorMessage(
        "No has completado ninguna serie. Marca alguna antes de terminar.",
      );
      return;
    }

    let idsExistentes;
    try {
      const res = await listExercises();
      idsExistentes = new Set(res.data.exercises.map((ex) => ex._id));
    } catch {
      setErrorMessage(
        "No se han podido comprobar tus ejercicios. Revisa la conexión e inténtalo de nuevo. La sesión sigue guardada en este dispositivo.",
      );
      return;
    }

    const nuevosBorrados = ejerciciosBorradosConSeries(session, idsExistentes);
    const quedaAlgo = session.ejercicios.some(
      (ej) => ej.sets.some((s) => s.completada) && idsExistentes.has(ej.exerciseId),
    );
    if (!quedaAlgo) {
      setErrorMessage(
        `${avisoEjerciciosBorrados(nuevosBorrados)} No queda ninguna serie que guardar: descarta la sesión.`,
      );
      return;
    }

    setBorrados(nuevosBorrados);
    setConfirmTerminar(true);
  };

  const handleConfirmTerminar = async () => {
    if (enviando.current) return;
    enviando.current = true;
    setSubmitting(true);
    try {
      // Lo que se envía, igual que en la app móvil (compartido/sesionActiva.js).
      const payload = construirEnvio(session, { idsBorrados, ahora: Date.now(), conLugar });

      const { data } = await createSession(payload);
      // Cambios respecto a la rutina (13c-bis), sin los ejercicios que ya no existen: se calculan
      // antes de borrar la sesión de este dispositivo.
      const sinBorrados = { ...session, ejercicios: session.ejercicios.filter((ej) => !idsBorrados.has(ej.exerciseId)) };
      const lista = cambiosRutina(sinBorrados, { conCalentamiento });
      clearActiveSession();
      // Récords del entreno (bloque 4b): el servidor los marca al guardar y vienen en la
      // respuesta. Viajan al Historial en el estado de la navegación, que los muestra en un aviso.
      const records = recordsDeSesion(data.session);
      if (lista.length > 0) {
        setConfirmTerminar(false);
        setCambiosPendientes({ lista, ejercicios: rutinaActualizada(sinBorrados, { conCalentamiento }), records });
        return;
      }
      navigate("/history", { state: { records } });
    } catch (err) {
      const data = err.response?.data;
      const message =
        data?.details?.[0] || data?.message || "Error al guardar la sesión.";
      setErrorMessage(message);
      setConfirmTerminar(false);
    } finally {
      enviando.current = false;
      setSubmitting(false);
    }
  };

  // "Actualizar la rutina": solo los ejercicios; el nombre y el icono no cambian. Si falla, la
  // sesión sigue guardada y se puede reintentar o mantener la original.
  const handleActualizarRutina = async () => {
    setActualizando(true);
    setErrorRutina("");
    try {
      await updateWorkout(session.workoutId, { ejercicios: cambiosPendientes.ejercicios });
      navigate("/history", { state: { records: cambiosPendientes.records } });
    } catch (err) {
      setErrorRutina(
        err.response?.status === 404
          ? "Esa rutina ya no existe. La sesión está guardada."
          : "No se ha podido actualizar la rutina. La sesión está guardada; inténtalo de nuevo.",
      );
      setActualizando(false);
    }
  };

  const handleMantenerRutina = () => {
    navigate("/history", { state: { records: cambiosPendientes.records } });
  };

  // Descartar la sesión: abandona el entrenamiento en curso sin guardarlo.
  // Pensado para cuando el usuario arranca una rutina por error. No llama a
  // la API porque la sesión aún no existe en el backend: solo vive en
  // localStorage. clearActiveSession dispara además el evento que hace
  // desaparecer la MiniSession del resto de la app.
  const handleConfirmDescartar = () => {
    clearActiveSession();
    navigate("/workouts");
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{session.nombre}</h1>
          <p className={styles.subtitle}>
            {new Date(session.startTime).toLocaleDateString("es-ES", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          {conLugar && lugares && (
            <div className={styles.lugar}>
              <SelectorLugar
                lugares={lugares}
                valor={session.lugarId}
                ultimoId={session.ultimoLugarId}
                onElegir={(lugarId) => dispatch({ type: "elegirLugar", lugarId })}
                onCrear={crearLugar}
              />
            </div>
          )}
        </div>
        <div className={styles.chrono}>{formatTiempo(elapsedSeconds)}</div>
      </header>

      {/* Nota de la sesión anterior de esta rutina (bloque 11d): bajo la cabecera, a todo el
          ancho (al lado del cronómetro quedaba en una columna estrecha), y como mucho en 2
          líneas para que sea discreta. Al tocarla se ve entera. */}
      {session.notaAnterior && (
        <button
          type="button"
          className={`${styles.notaAnterior} ${notaAbierta ? styles.notaAbierta : ""}`}
          aria-expanded={notaAbierta}
          onClick={() => setNotaAbierta((abierta) => !abierta)}
        >
          <span className={styles.notaAnteriorCuando}>
            La última vez ({formatFechaRelativa(session.notaAnterior.fecha)}):
          </span>{" "}
          «{session.notaAnterior.texto}»
        </button>
      )}

      {/* Los ejercicios se reordenan arrastrando desde el asa ⋮⋮ (bloque 9b). */}
      <ListaOrdenable
        ids={session.ejercicios.map((ej) => ej.exerciseId)}
        nombreDe={(id) => session.ejercicios.find((ej) => ej.exerciseId === id)?.exerciseNombre ?? ""}
        onMover={handleMoverEjercicio}
        className={styles.exercisesList}
      >
        {(id, asa) => {
          const exerciseIndex = session.ejercicios.findIndex((e) => e.exerciseId === id);
          const ej = session.ejercicios[exerciseIndex];
          const isExpanded = abiertos.includes(exerciseIndex);
          // El panel de datos (13f), solo del que está abierto: null sin contexto o en cardio.
          const panel = isExpanded ? panelDeEjercicio(session, exerciseIndex) : null;
          // En Lite, el calentamiento no se ve ni cuenta en "2/4" (13c-bis).
          const visibles = seriesVisibles(ej, conCalentamiento);
          const setsCompletados = visibles.filter(({ set }) => set.completada).length;

          // Ejercicio bloqueado (cardio, 0030): se ve en la sesión pero no se abre ni se
          // registra. No tiene series, así que tampoco cuenta ni se envía al guardar.
          if (ej.bloqueado) {
            return (
              <div
                key={ej.exerciseId}
                className={`${styles.exerciseCard} ${styles.exerciseCardBloqueado} glassCard`}
              >
                <div className={styles.cabeceraFila}>
                  <Asa {...asa} />
                  <PictogramaEjercicio nombre={ej.exerciseNombre} presetId={ej.presetId} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} tam={48} />
                  <div className={styles.exerciseHeader}>
                    <NombreEjercicio className={styles.exerciseName} nombre={ej.exerciseNombre} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} />
                    <Proximamente />
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div
              key={ej.exerciseId}
              className={`${styles.exerciseCard} glassCard ${setsCompletados === visibles.length && visibles.length > 0 ? styles.exerciseCardCompleted : ""}`}
            >
              {/* El asa y el pictograma (bloque 10, botón de ver en grande) van fuera del botón de
                  abrir/cerrar: no se pueden anidar botones. */}
              <div className={styles.cabeceraFila}>
                <Asa {...asa} />
                <PictogramaEjercicio nombre={ej.exerciseNombre} presetId={ej.presetId} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} tam={48} />
                <button
                  type="button"
                  className={styles.exerciseHeader}
                  onClick={() => handleToggleExpand(exerciseIndex)}
                  aria-expanded={isExpanded}
                >
                  <NombreEjercicio className={styles.exerciseName} nombre={ej.exerciseNombre} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} />
                  <span className={styles.exerciseMeta}>
                    {setsCompletados}/{visibles.length}
                  </span>
                  <span
                    className={`${styles.chevron} ${isExpanded ? styles.chevronOpen : ""}`}
                  >
                    <IconChevronDown />
                  </span>
                </button>
              </div>

              {isExpanded && (
                <div className={styles.exerciseBody}>
                  {panel && (
                    <PanelDatos
                      panel={panel}
                      lite={lite}
                      abierto={panelAbierto}
                      onAlternar={alternarPanel}
                      etiquetaMusculo={etiquetaMusculo}
                    />
                  )}
                  <div className={styles.setsHeader}>
                    <span>#</span>
                    <span>Peso (kg)</span>
                    <span>Reps</span>
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                  {visibles.map(({ set, setIndex }, posicion) => {
                    const timerActivoEnEsta = restTimer && restTimer.setId === set.id;
                    const calentamiento = esCalentamiento(set);
                    // Rótulos de grupo (13c): solo si se ve algún calentamiento, que va siempre
                    // delante. "Series" antes de la primera normal. setIndex es la posición real en
                    // la sesión (la de las acciones); posicion, la de lo que se ve.
                    const conGrupos = visibles.some(({ set: s }) => esCalentamiento(s));
                    const rotulo = !conGrupos
                      ? null
                      : posicion === 0
                        ? "Calentamiento"
                        : !calentamiento && esCalentamiento(visibles[posicion - 1].set)
                          ? "Series"
                          : null;

                    return (
                      <Fragment key={set.id}>
                      {rotulo && <div className={styles.grupoSeries}>{rotulo}</div>}
                      <SetRow
                        numero={numerosDeSerie(visibles.map(({ set: s }) => s))[posicion]}
                        calentamiento={calentamiento}
                        set={set}
                        anterior={serieAnterior(session, exerciseIndex, setIndex)}
                        descansoSegundos={descansoDeSerie(ej, set)}
                        timerActivo={timerActivoEnEsta ? restTimer : null}
                        onChangePeso={(v) =>
                          updateSet(exerciseIndex, setIndex, { peso: v })
                        }
                        onChangeReps={(v) =>
                          updateSet(exerciseIndex, setIndex, { reps: v })
                        }
                        onToggleCompletada={() =>
                          handleToggleCompletada(exerciseIndex, setIndex)
                        }
                        onReiniciarDescanso={() =>
                          handleReiniciarDescanso(exerciseIndex, setIndex)
                        }
                        onQuitar={() =>
                          handleQuitarSerie(exerciseIndex, setIndex)
                        }
                        esfuerzo={
                          conEsfuerzo && {
                            modo: modoEsfuerzo,
                            rango: rangoEsfuerzo,
                            abierta: esfuerzoAbierto === set.id,
                            onAbrir: () => setEsfuerzoAbierto(set.id),
                            onCerrar: cerrarEsfuerzo,
                            onElegir: (rpe) => updateSet(exerciseIndex, setIndex, { rpe }),
                          }
                        }
                      />
                      </Fragment>
                    );
                  })}

                  <div className={styles.accionesEjercicio}>
                    <button
                      type="button"
                      className={styles.accionEjercicio}
                      onClick={() => handleAñadirSerie(exerciseIndex)}
                    >
                      + Serie
                    </button>
                    {/* 13c-bis: en Lite no hay calentamiento que añadir. */}
                    {conCalentamiento && (
                      <button
                        type="button"
                        className={styles.accionEjercicio}
                        onClick={() => handleAñadirSerie(exerciseIndex, true)}
                      >
                        + Calentamiento
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.accionEjercicio}
                      // Página propia (en el iPhone no cabía una ventana): lee la
                      // sesión de localStorage, la cambia y vuelve aquí (0032).
                      onClick={() => navigate(`/sessions/active/replace/${exerciseIndex}`)}
                      aria-label="Reemplazar ejercicio"
                    >
                      {conCalentamiento ? "Reemplazar" : "Reemplazar ejercicio"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        }}
      </ListaOrdenable>

      {/* Añadir ejercicios a la sesión en curso (bloque 11d): la misma página que reemplazar,
          sin índice. Entran al final y solo en esta sesión; la rutina no cambia. */}
      <button
        type="button"
        className={`${styles.accionEjercicio} ${styles.nuevoEjercicio}`}
        onClick={() => navigate("/sessions/active/add")}
      >
        + Añadir ejercicio
      </button>

      {/* Notas (bloque 11d): encima de "Terminar sesión" y no en el diálogo de terminar, para
          poder escribirlas durante el entreno y porque en el iPhone el teclado tapa un diálogo.
          Se guardan con la sesión en localStorage mientras se escribe. */}
      <AreaTexto
        id="notas-sesion"
        label="Notas"
        opcional
        rows={3}
        maxLength={MAX_NOTAS}
        placeholder="Cómo ha ido, qué cambiar la próxima vez…"
        value={session.notas ?? ""}
        onChange={(e) => dispatch({ type: "escribirNotas", texto: e.target.value })}
      />

      {errorMessage && (
        <div className={styles.errorBanner} role="alert">
          {errorMessage}
        </div>
      )}

      <div className={styles.terminarWrapper}>
        <Button variant="primary" onClick={handleAbrirTerminar}>
          Terminar sesión
        </Button>
      </div>

      {/* Acción destructiva discreta al final, alineada a la derecha.
          Mismo patrón que SessionDetail y ExerciseForm: DeleteButton estándar
          en lugar de un botón rojo grande. Permite abandonar una sesión
          arrancada por error sin tener que completarla para salir de ella. */}
      <div className={styles.deleteWrapper}>
        <DeleteButton
          onClick={() => setConfirmDescartar(true)}
          disabled={submitting}
        >
          Descartar sesión
        </DeleteButton>
      </div>

      <ConfirmDialog
        open={confirmTerminar}
        title="¿Terminar la sesión?"
        message={
          `Resumen: ${contar(resumenAGuardar.ejerciciosCompletados, "ejercicio", "ejercicios")} · ` +
          `${contar(resumenAGuardar.setsCompletados, "serie", "series")} · ` +
          `${formatTiempo(elapsedSeconds)}. Se guardará en el historial.` +
          (borrados.length > 0 ? ` ${avisoEjerciciosBorrados(borrados)}` : "")
        }
        confirmLabel={submitting ? "Guardando..." : "Terminar y guardar"}
        ocupado={submitting}
        cancelLabel="Cancelar"
        confirmVariant="primary"
        onConfirm={handleConfirmTerminar}
        onCancel={() => setConfirmTerminar(false)}
      />

      {cambiosPendientes && (
        <CambiosRutina
          nombreRutina={session.nombre}
          cambios={cambiosPendientes.lista}
          onActualizar={handleActualizarRutina}
          onMantener={handleMantenerRutina}
          ocupado={actualizando}
          error={errorRutina}
        />
      )}

      {/* Diálogo de descarte. Verbo intencionadamente distinto al de
          SessionDetail ("Eliminar"): allí se borra un registro histórico ya
          guardado en la base de datos; aquí se tira un entrenamiento que
          nunca llegó a guardarse. */}
      <ConfirmDialog
        open={confirmDescartar}
        title="¿Descartar esta sesión?"
        message="Se perderá todo lo que hayas registrado en este entrenamiento. Esta acción no se puede deshacer."
        confirmLabel="Descartar"
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={handleConfirmDescartar}
        onCancel={() => setConfirmDescartar(false)}
      />
    </div>
  );
}

// Fila de serie individual.
//   - Cuando está completada, tiene borde verde persistente.
//   - El pill del descanso es siempre visible si hay descanso configurado:
//     verde cuando esta serie está contando atrás, gris cuando no.
//   - Cuando el timer de descanso está activo, además muestra una barra
//     inferior de progreso que se llena de izquierda a derecha.
function SetRow({
  numero,
  calentamiento,
  set,
  anterior,
  descansoSegundos,
  timerActivo,
  onChangePeso,
  onChangeReps,
  onToggleCompletada,
  onReiniciarDescanso,
  onQuitar,
  esfuerzo,
}) {
  // Cálculo puro del tiempo de descanso.
  //   - Si esta serie tiene el timer activo → cuenta atrás en curso.
  //   - Si no, y hay descanso configurado, mostramos el descanso total como
  //     referencia estática. Así el usuario ve siempre cuánto descanso toca
  //     entre serie y serie sin tener que abrir la rutina.
  let progresoPct = 0;
  let tiempoLabel = null;
  let timerCorriendo = false;

  if (timerActivo && descansoSegundos > 0) {
    const elapsed = (Date.now() - timerActivo.completedAt) / 1000;
    const restante = Math.max(0, descansoSegundos - elapsed);
    progresoPct = Math.min(100, (elapsed / descansoSegundos) * 100);
    tiempoLabel = formatTiempo(Math.ceil(restante));
    timerCorriendo = restante > 0;
  } else if (descansoSegundos > 0) {
    tiempoLabel = formatTiempo(descansoSegundos);
  }

  // Cómo se nombra la serie para el lector de pantalla: "de la serie 2" o "del calentamiento 1".
  const deLaSerie = calentamiento ? `del calentamiento ${numero}` : `de la serie ${numero}`;

  // Click sobre la fila cuando ya está completada → reactivar el timer
  // de descanso. No dispara si el click viene de los inputs o botones.
  const handleRowClick = (e) => {
    if (!set.completada) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") return;
    if (e.target.closest("button")) return;
    onReiniciarDescanso();
  };

  return (
    // Envoltorio de la fila (bloque 11d): la barra del descanso va aquí y no dentro de la fila,
    // que es una retícula. En el iPhone (WebKit), un hijo con position: absolute dentro de una
    // retícula no se pintaba donde tocaba y la barra no se veía.
    <>
    <div className={styles.filaSerie}>
      <div
        className={`${styles.setRow} ${set.completada ? styles.setRowCompleted : ""}`}
        onClick={handleRowClick}
      >
        {/* El número dentro de su grupo (13c). Desde el 13c-bis no se toca: el tipo viene de la
            rutina o de "+ Calentamiento". */}
        <span className={styles.setIndex}>{numero}</span>
        <input
          type="number"
          inputMode="decimal"
          step="0.5"
          min="0"
          className={styles.setInput}
          value={set.peso}
          onChange={(e) => onChangePeso(e.target.value)}
          // Vacío, muestra en gris lo de la vez anterior (setInput::placeholder usa el
          // color de texto secundario, para no confundirlo con un valor escrito).
          placeholder={anterior?.peso != null ? String(anterior.peso) : "—"}
          aria-label={
            anterior?.peso != null
              ? `Peso ${deLaSerie}. La vez anterior: ${anterior.peso} kg`
              : `Peso ${deLaSerie}`
          }
        />
        <input
          type="number"
          inputMode="numeric"
          min="0"
          className={styles.setInput}
          value={set.reps}
          onChange={(e) => onChangeReps(e.target.value)}
          placeholder={anterior?.reps != null ? String(anterior.reps) : "—"}
          aria-label={
            anterior?.reps != null
              ? `Repeticiones ${deLaSerie}. La vez anterior: ${anterior.reps}`
              : `Repeticiones ${deLaSerie}`
          }
        />
        {/* Pill de descanso: siempre visible si hay descanso configurado.
            - En serie completada + timer activo: cuenta atrás en verde brillante.
            - En el resto: descanso total en gris como referencia. */}
        {tiempoLabel ? (
          <span
            className={`${styles.restPill} ${timerCorriendo ? styles.restPillActive : ""}`}
            aria-hidden="true"
          >
            {tiempoLabel}
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onToggleCompletada}
          className={`${styles.completeButton} ${set.completada ? styles.completed : ""}`}
          aria-label={
            set.completada
              ? "Desmarcar como completada"
              : "Marcar como completada"
          }
        >
          {set.completada ? (
            <IconCheck />
          ) : (
            <span className={styles.circle}></span>
          )}
        </button>
        <button
          type="button"
          onClick={onQuitar}
          className={styles.deleteSetButton}
          aria-label="Quitar serie"
        >
          <IconTrash />
        </button>
      </div>

      {/* Barra de progreso animada del timer de descanso. Se dibuja como borde inferior de
          la fila y se rellena de izquierda a derecha con scaleX (no con width): WebKit la
          anima mejor y no obliga a recalcular el diseño de la página cada segundo. */}
      {timerActivo && (
        <div className={styles.timerTrack} aria-hidden="true">
          <div
            className={styles.timerFill}
            style={{ transform: `scaleX(${progresoPct / 100})` }}
          />
        </div>
      )}
      </div>
      {/* Esfuerzo (bloque 5c): fuera de la fila, así la barra del descanso sigue pegada a ella y,
          con "no mostrar", la fila queda exactamente como antes. */}
      {esfuerzo && (
        <EsfuerzoSerie
          rpe={set.rpe ?? null}
          rpeAnterior={anterior?.rpe ?? null}
          numeroSerie={calentamiento ? `${numero} de calentamiento` : numero}
          {...esfuerzo}
        />
      )}
    </>
  );
}
