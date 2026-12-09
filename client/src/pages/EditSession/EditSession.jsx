import { Fragment, useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getSession, updateSession } from "@/api/sessions.js";
import { leerEdicion, escribirEdicion, borrarEdicion } from "@/utils/edicionSesion.js";
import { sesionReducer, numerosDeSerie, seriesVisibles, contar } from "@compartido/sesionActiva.js";
import {
  sesionDesdeGuardada,
  construirEdicion,
  partesDeFecha,
  leerFecha,
  horasYMinutos,
  leerDuracion,
} from "@compartido/edicionSesion.js";
import { esCalentamiento } from "@compartido/series.js";
import { preferenciasEfectivas } from "@compartido/preferencias.js";
import { seMuestra } from "@compartido/esfuerzo.js";
import { indiceTrasMover } from "@compartido/orden.js";
import { useAuth } from "@/hooks/useAuth.js";
import { useAvisoSalir } from "@/hooks/useAvisoSalir.js";
import useOpcionesEjercicio from "@/hooks/useOpcionesEjercicio.js";
import BotonIcono from "@/components/BotonIcono/BotonIcono.jsx";
import Button from "@/components/Button/Button.jsx";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog.jsx";
import Input from "@/components/Input/Input.jsx";
import AreaTexto from "@/components/AreaTexto/AreaTexto.jsx";
import Proximamente from "@/components/Proximamente/Proximamente.jsx";
import NombreEjercicio from "@/components/NombreEjercicio/NombreEjercicio.jsx";
import PictogramaEjercicio from "@/components/PictogramaEjercicio/PictogramaEjercicio.jsx";
import ListaOrdenable, { Asa } from "@/components/ListaOrdenable/ListaOrdenable.jsx";
import Icono from "@/components/Icono/Icono.jsx";
import EsfuerzoSerie from "@/pages/ActiveSession/EsfuerzoSerie.jsx";
import SelectorLugar from "@/components/SelectorLugar/SelectorLugar.jsx";
import useLugares from "@/hooks/useLugares.js";
import activa from "@/pages/ActiveSession/ActiveSession.module.css";
import styles from "@/pages/EditSession/EditSession.module.css";

// Editar una sesión del historial (bloque 13-4c, D8; tarjeta EditarSesion del design system), en
// /history/:id/edit. Es la sesión activa en "modo edición": las mismas tarjetas y el mismo reducer
// (compartido/sesionActiva.js), con estas diferencias:
//   - Sin crono, sin check ni descanso: en el historial todo está hecho.
//   - Fecha, hora y duración se escriben; la columna Tipo (solo Pro) cambia serie ↔ calentamiento.
//   - "Guardar cambios" manda PUT /api/sessions/:id; el servidor rehace el 1RM y los récords.
//
// El borrador vive en localStorage (utils/edicionSesion.js) porque reemplazar y añadir ejercicios
// son otra página (ReplaceExercise, la misma que en la sesión activa): al volver se sigue donde
// estaba. Al entrar desde el detalle (`desdeDetalle`) se descarta cualquier borrador viejo y se
// parte de lo guardado en el servidor.

const MAX_NOTAS = 500;

// El campo de fecha del navegador habla en "aaaa-mm-dd"; partesDeFecha, en "dd/mm/aaaa".
const aCampoFecha = (fecha) => fecha.split("/").reverse().join("-");
const hoyCampoFecha = () => aCampoFecha(partesDeFecha(Date.now()).fecha);

// Los campos numéricos de la web (type="number") no aceptan "82,5", que es como compartido
// guarda el peso para el teclado del móvil: aquí van con punto. Al guardar se leen los dos.
const conPunto = (sesion) => ({
  ...sesion,
  ejercicios: sesion.ejercicios.map((ej) => ({
    ...ej,
    sets: ej.sets.map((s) => ({ ...s, peso: String(s.peso).replace(",", "."), reps: String(s.reps).replace(",", ".") })),
  })),
});

const IconChevronDown = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </svg>
);

// Carga: el borrador si es de esta sesión, o la sesión del servidor. El editor se monta cuando
// ya hay algo que editar, así sus campos arrancan con los valores buenos.
export default function EditSession() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [borrador, setBorrador] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const guardado = !location.state?.desdeDetalle && leerEdicion(id);
    if (guardado) {
      setBorrador(guardado);
      return;
    }
    let montado = true;
    getSession(id)
      .then((res) => {
        if (!montado) return;
        const sesion = conPunto(sesionDesdeGuardada(res.data.session, () => crypto.randomUUID()));
        const nuevo = { sesionId: id, inicial: sesion, sesion };
        escribirEdicion(nuevo);
        setBorrador(nuevo);
        // Sin la marca: recargar la página ya no descarta lo editado.
        navigate(location.pathname, { replace: true, state: null });
      })
      .catch((err) => {
        if (montado) setError(err.response?.status === 404 ? "Esta sesión ya no existe." : "No se ha podido cargar la sesión. Revisa la conexión.");
      });
    return () => {
      montado = false;
    };
    // Solo al entrar o si cambia la sesión.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) {
    return (
      <div className={activa.page}>
        <header className={styles.cabecera}>
          <BotonIcono icono="cerrar" etiqueta="Cancelar" onClick={() => navigate(`/history/${id}`, { replace: true })} />
          <span className={styles.titulo}>Editar sesión</span>
        </header>
        <div className={activa.errorBanner} role="alert">{error}</div>
      </div>
    );
  }
  if (!borrador) return null;
  return <Editor id={id} borrador={borrador} abrir={location.state?.abrir ?? 0} />;
}

function Editor({ id, borrador, abrir }) {
  const navigate = useNavigate();
  const [sesion, dispatch] = useReducer(sesionReducer, borrador.sesion);
  const { opciones } = useOpcionesEjercicio();
  const { user } = useAuth();
  const prefs = preferenciasEfectivas(user?.preferencias);
  // En Lite no hay columna Tipo ni calentamientos a la vista; se conservan al guardar.
  const conCalentamiento = prefs.tipoSerie;
  const rangoEsfuerzo = opciones?.esfuerzo?.rpe ?? null;
  const conEsfuerzo = seMuestra(prefs.esfuerzo) && rangoEsfuerzo !== null;
  const [esfuerzoAbierto, setEsfuerzoAbierto] = useState(null);
  const cerrarEsfuerzo = useCallback(() => setEsfuerzoAbierto(null), []);
  const [expandedIndex, setExpandedIndex] = useState(abrir);
  // El lugar (bloque 19): el mismo chip que en la sesión en curso, con la preferencia encendida.
  // Apagada no se ve, y al guardar se envía el que ya tenía (construirEdicion), sin cambiarlo.
  const { lugares, crear: crearLugar } = useLugares(prefs.lugar);

  // Los campos de cuándo y cuánto son texto: lo que se escribe puede estar a medias o mal. Solo
  // cuando se lee bien pasa a la sesión (editarDatos); si no, el aviso de abajo y no se guarda.
  const [campos, setCampos] = useState(() => {
    const { fecha, hora } = partesDeFecha(sesion.startTime);
    const { horas, minutos } = horasYMinutos(sesion.duracionSegundos);
    return { fecha: aCampoFecha(fecha), hora, horas: String(horas), minutos: String(minutos) };
  });
  const [errorCampos, setErrorCampos] = useState("");

  const [errorGuardar, setErrorGuardar] = useState("");
  const [guardando, setGuardando] = useState(false);
  // Candado contra el doble envío, como en la sesión activa: el estado tarda un repintado.
  const enviando = useRef(false);

  // Cambios = la sesión ya no es la que llegó del servidor (o la de los campos, a medias).
  const conCambios = JSON.stringify(sesion) !== JSON.stringify(borrador.inicial) || errorCampos !== "";
  const aviso = useAvisoSalir(conCambios);

  useEffect(() => {
    escribirEdicion({ ...borrador, sesion });
  }, [borrador, sesion]);

  const cambiarCampo = (nombre, valor) => {
    const nuevos = { ...campos, [nombre]: valor };
    setCampos(nuevos);
    const fecha = leerFecha(nuevos.fecha, nuevos.hora);
    const duracion = leerDuracion(nuevos.horas, nuevos.minutos);
    setErrorCampos(fecha.error ?? duracion.error ?? "");
    if (!fecha.error && !duracion.error) {
      dispatch({ type: "editarDatos", startTime: fecha.ms, duracionSegundos: duracion.segundos });
    }
  };

  const updateSet = (exerciseIndex, setIndex, cambios) => dispatch({ type: "actualizarSerie", exerciseIndex, setIndex, cambios });

  const handleMoverEjercicio = (desde, hasta) => {
    dispatch({ type: "moverEjercicio", desde, hasta });
    setExpandedIndex((i) => indiceTrasMover(i, desde, hasta));
  };

  // Reemplazar y añadir: la misma página que en la sesión activa, que lee y escribe el borrador.
  // No es "salir": el aviso de cambios no debe saltar.
  const irA = (ruta) => {
    aviso.permitirSalida();
    navigate(ruta);
  };

  const salir = () => navigate(`/history/${id}`, { replace: true });

  const handleGuardar = async () => {
    setErrorGuardar("");
    if (errorCampos) return;
    const datos = construirEdicion(sesion);
    if (datos.ejercicios.length === 0) {
      setErrorGuardar("Deja al menos una serie con repeticiones.");
      return;
    }
    if (enviando.current) return;
    enviando.current = true;
    setGuardando(true);
    try {
      await updateSession(id, datos);
      borrarEdicion();
      aviso.permitirSalida();
      // El detalle se carga de nuevo: 1RM, récords y peso corporal los ha rehecho el servidor.
      salir();
    } catch (err) {
      const data = err.response?.data;
      // Sin respuesta = sin conexión: el borrador sigue en este navegador.
      setErrorGuardar(
        !err.response
          ? "Sin conexión: no se ha guardado. Tus cambios siguen aquí."
          : data?.details?.[0] || data?.message || "No se ha podido guardar. Inténtalo de nuevo.",
      );
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  };

  return (
    <div className={activa.page}>
      <header className={styles.cabecera}>
        {/* Cancelar: si hay cambios, pregunta el aviso de salir (useAvisoSalir), como un formulario. */}
        <BotonIcono icono="cerrar" etiqueta="Cancelar" onClick={salir} />
        <span className={styles.titulo}>Editar sesión</span>
      </header>
      <h1 className={activa.title}>{sesion.nombre}</h1>
      {prefs.lugar && lugares && (
        <div className={activa.lugar}>
          <SelectorLugar
            lugares={lugares}
            valor={sesion.lugarId}
            titulo="¿Dónde entrenaste?"
            onElegir={(lugarId) => dispatch({ type: "elegirLugar", lugarId })}
            onCrear={crearLugar}
          />
        </div>
      )}

      {/* Cuándo y cuánto: Fecha y Hora en una fila, Duración debajo; desde 600 px, todo en una. */}
      <div className={styles.cuando}>
        <Input
          id="edicion-fecha"
          label="Fecha"
          type="date"
          max={hoyCampoFecha()}
          value={campos.fecha}
          onChange={(e) => cambiarCampo("fecha", e.target.value)}
        />
        <Input id="edicion-hora" label="Hora" type="time" value={campos.hora} onChange={(e) => cambiarCampo("hora", e.target.value)} />
        <div className={styles.duracion} role="group" aria-labelledby="edicion-duracion">
          <span id="edicion-duracion" className={styles.etiqueta}>Duración</span>
          <div className={styles.duracionCampos}>
            <CampoSufijo sufijo="h" etiqueta="Horas" valor={campos.horas} onCambio={(v) => cambiarCampo("horas", v)} max={23} />
            <CampoSufijo sufijo="min" etiqueta="Minutos" valor={campos.minutos} onCambio={(v) => cambiarCampo("minutos", v)} max={59} />
          </div>
        </div>
      </div>
      {errorCampos && <p className={styles.aviso} role="alert">{errorCampos}</p>}

      <ListaOrdenable
        ids={sesion.ejercicios.map((ej) => ej.exerciseId)}
        nombreDe={(eid) => sesion.ejercicios.find((ej) => ej.exerciseId === eid)?.exerciseNombre ?? ""}
        onMover={handleMoverEjercicio}
        className={activa.exercisesList}
      >
        {(eid, asa) => {
          const exerciseIndex = sesion.ejercicios.findIndex((e) => e.exerciseId === eid);
          const ej = sesion.ejercicios[exerciseIndex];
          const isExpanded = expandedIndex === exerciseIndex;
          const visibles = seriesVisibles(ej, conCalentamiento);

          // Cardio (0030): se ve y se guarda tal cual, pero no se edita.
          if (ej.bloqueado) {
            return (
              <div key={ej.exerciseId} className={`${activa.exerciseCard} ${activa.exerciseCardBloqueado} glassCard`}>
                <div className={activa.cabeceraFila}>
                  <Asa {...asa} />
                  <PictogramaEjercicio nombre={ej.exerciseNombre} presetId={ej.presetId} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} tam={48} />
                  <div className={activa.exerciseHeader}>
                    <NombreEjercicio className={activa.exerciseName} nombre={ej.exerciseNombre} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} />
                    <Proximamente />
                  </div>
                </div>
              </div>
            );
          }

          const conGrupos = visibles.some(({ set }) => esCalentamiento(set));
          const numeros = numerosDeSerie(visibles.map(({ set }) => set));

          return (
            <div key={ej.exerciseId} className={`${activa.exerciseCard} glassCard ${isExpanded ? activa.exerciseCardCompleted : ""}`}>
              <div className={activa.cabeceraFila}>
                <Asa {...asa} />
                <PictogramaEjercicio nombre={ej.exerciseNombre} presetId={ej.presetId} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} tam={48} />
                <button type="button" className={activa.exerciseHeader} onClick={() => setExpandedIndex(exerciseIndex)}>
                  <NombreEjercicio className={activa.exerciseName} nombre={ej.exerciseNombre} grupoMuscular={ej.grupoMuscular} tipo={ej.tipo} opciones={opciones} />
                  <span className={activa.exerciseMeta}>{contar(visibles.length, "serie", "series")}</span>
                  <span className={`${activa.chevron} ${isExpanded ? activa.chevronOpen : ""}`}>
                    <IconChevronDown />
                  </span>
                </button>
              </div>

              {isExpanded && (
                <div className={activa.exerciseBody}>
                  <div className={`${styles.columnas} ${conCalentamiento ? styles.conTipo : ""}`}>
                    <span>#</span>
                    <span>Peso (kg)</span>
                    <span>Reps</span>
                    {conCalentamiento && <span>Tipo</span>}
                    <span></span>
                  </div>

                  {visibles.map(({ set, setIndex }, posicion) => {
                    const calentamiento = esCalentamiento(set);
                    const rotulo = !conGrupos
                      ? null
                      : posicion === 0
                        ? "Calentamiento"
                        : !calentamiento && esCalentamiento(visibles[posicion - 1].set)
                          ? "Series"
                          : null;
                    const deLaSerie = calentamiento ? `del calentamiento ${numeros[posicion]}` : `de la serie ${numeros[posicion]}`;

                    return (
                      <Fragment key={set.id}>
                        {rotulo && <div className={activa.grupoSeries}>{rotulo}</div>}
                        <div className={`${styles.columnas} ${styles.fila} ${conCalentamiento ? styles.conTipo : ""}`}>
                          <span className={activa.setIndex}>{numeros[posicion]}</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            min="0"
                            className={activa.setInput}
                            value={set.peso}
                            onChange={(e) => updateSet(exerciseIndex, setIndex, { peso: e.target.value })}
                            placeholder="—"
                            aria-label={`Peso ${deLaSerie}`}
                          />
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            className={activa.setInput}
                            value={set.reps}
                            onChange={(e) => updateSet(exerciseIndex, setIndex, { reps: e.target.value })}
                            placeholder="—"
                            aria-label={`Repeticiones ${deLaSerie}`}
                          />
                          {/* Tipo (solo Pro): un toque lo cambia y la serie pasa a su grupo. */}
                          {conCalentamiento && (
                            <button
                              type="button"
                              className={`${styles.tipo} ${calentamiento ? styles.tipoCalentamiento : ""}`}
                              onClick={() => dispatch({ type: "cambiarTipoSerie", exerciseIndex, setIndex })}
                              aria-label={calentamiento ? "Tipo: calentamiento. Toca para pasarla a serie" : "Tipo: serie. Toca para pasarla a calentamiento"}
                            >
                              {calentamiento ? "Calent." : "Serie"}
                              <Icono nombre="abajo" tam={12} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => dispatch({ type: "quitarSerie", exerciseIndex, setIndex })}
                            className={activa.deleteSetButton}
                            aria-label={`Quitar ${calentamiento ? "el calentamiento" : "la serie"} ${numeros[posicion]}`}
                          >
                            <IconTrash />
                          </button>
                        </div>
                        {conEsfuerzo && (
                          <EsfuerzoSerie
                            rpe={set.rpe ?? null}
                            rpeAnterior={null}
                            modo={prefs.esfuerzo}
                            rango={rangoEsfuerzo}
                            numeroSerie={calentamiento ? `${numeros[posicion]} de calentamiento` : numeros[posicion]}
                            abierta={esfuerzoAbierto === set.id}
                            onAbrir={() => setEsfuerzoAbierto(set.id)}
                            onCerrar={cerrarEsfuerzo}
                            onElegir={(rpe) => updateSet(exerciseIndex, setIndex, { rpe })}
                          />
                        )}
                      </Fragment>
                    );
                  })}

                  <div className={activa.accionesEjercicio}>
                    <button type="button" className={activa.accionEjercicio} onClick={() => dispatch({ type: "añadirSerie", exerciseIndex, id: crypto.randomUUID() })}>
                      + Serie
                    </button>
                    {conCalentamiento && (
                      <button
                        type="button"
                        className={activa.accionEjercicio}
                        onClick={() => dispatch({ type: "añadirSerie", exerciseIndex, id: crypto.randomUUID(), calentamiento: true })}
                      >
                        + Calentamiento
                      </button>
                    )}
                    <button
                      type="button"
                      className={activa.accionEjercicio}
                      onClick={() => irA(`/history/${id}/edit/replace/${exerciseIndex}`)}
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

      <button type="button" className={`${activa.accionEjercicio} ${activa.nuevoEjercicio}`} onClick={() => irA(`/history/${id}/edit/add`)}>
        + Añadir ejercicio
      </button>

      <AreaTexto
        id="notas-edicion"
        label="Notas"
        opcional
        rows={3}
        maxLength={MAX_NOTAS}
        placeholder="Cómo ha ido, qué cambiar la próxima vez…"
        value={sesion.notas ?? ""}
        onChange={(e) => dispatch({ type: "escribirNotas", texto: e.target.value })}
      />

      {errorGuardar && <p className={styles.aviso} role="alert">{errorGuardar}</p>}

      <div className={activa.terminarWrapper}>
        <Button variant="primary" onClick={handleGuardar} disabled={guardando || Boolean(errorCampos)}>
          {guardando ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>

      <ConfirmDialog {...aviso.dialogo} />
    </div>
  );
}

// Un campo numérico de la duración con su unidad ("h", "min") en gris dentro, a la derecha.
function CampoSufijo({ sufijo, etiqueta, valor, onCambio, max }) {
  return (
    <div className={styles.conSufijo}>
      <Input
        id={`edicion-${sufijo}`}
        type="number"
        inputMode="numeric"
        min="0"
        max={max}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        aria-label={`Duración: ${etiqueta.toLowerCase()}`}
      />
      <span className={styles.sufijo} aria-hidden="true">{sufijo}</span>
    </div>
  );
}
