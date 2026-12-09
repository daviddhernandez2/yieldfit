import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { listExercises } from '@/api/exercises.js';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import {
  getWorkout,
  createWorkout,
  updateWorkout,
  deleteWorkout,
} from '@/api/workouts.js';
import Input from '@/components/Input/Input.jsx';
import Select from '@/components/Select/Select.jsx';
import useCarpetas from '@/hooks/useCarpetas.js';
import SelectorIcono from '@/components/SelectorIcono/SelectorIcono.jsx';
import { PICTOGRAMAS_ACTIVOS } from '@compartido/pictogramas.js';
import Button from '@/components/Button/Button.jsx';
import DeleteButton from '@/components/DeleteButton/DeleteButton.jsx';
import ExercisePicker from '@/components/ExercisePicker/ExercisePicker.jsx';
import NombreEjercicio from '@/components/NombreEjercicio/NombreEjercicio.jsx';
import SelectorPasos from '@/components/SelectorPasos/SelectorPasos.jsx';
import ListaOrdenable, { Asa } from '@/components/ListaOrdenable/ListaOrdenable.jsx';
import { moverElemento } from '@compartido/orden.js';
import { minutosYSegundos, duracionHablada } from '@compartido/tiempo.js';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import { useAvisoSalir } from '@/hooks/useAvisoSalir.js';
import { hayCambios } from '@compartido/cambios.js';
import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import { tipoDisponible } from '@compartido/opciones.js';
import Proximamente from '@/components/Proximamente/Proximamente.jsx';
import formulario from '@/styles/paginaFormulario.module.css';
import styles from '@/pages/WorkoutForm/WorkoutForm.module.css';
import { SERIES_POR_DEFECTO, DESCANSO_POR_DEFECTO, CALENTAMIENTOS_POR_DEFECTO, DESCANSO_CALENTAMIENTO_POR_DEFECTO } from '@compartido/porDefecto.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { useAuth } from '@/hooks/useAuth.js';

const IconClose = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// Formulario unificado para crear y editar rutinas.
// El modo se detecta por la presencia del :id en la URL. Si existe, precarga
// la rutina; si no, arranca en blanco. Ya NO gestiona el arranque de sesión
// activa: esa acción vive en el modal de Workouts, más natural para el usuario
// y evitando duplicar lógica de conflicto.
export default function WorkoutForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [nombre, setNombre] = useState('');
  const [ejercicios, setEjercicios] = useState([]);
  // Calentamiento (13c-bis): en Lite no se ve, pero los que tenga la rutina viajan en `ejercicios`
  // tal cual llegaron y se guardan igual.
  const { user } = useAuth();
  const conCalentamiento = preferenciasEfectivas(user?.preferencias).tipoSerie;
  // Clave del icono ("empuje") o null: sin icono (bloque 10).
  const [icono, setIcono] = useState(null);
  // Carpeta (bloque 16): su id o '' ("Sin carpeta", lo que entiende el <select>).
  const [carpetaId, setCarpetaId] = useState('');
  const { carpetas } = useCarpetas();
  // En una copia, el nombre de su plantilla para la nota bajo el campo; null si no es una copia o
  // si la plantilla ya no está.
  const [plantilla, setPlantilla] = useState(null);

  const [catalogo, setCatalogo] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Grupos musculares para los chips de filtro, tal como los define el servidor.
  const { opciones, error: errorOpciones } = useOpcionesEjercicio();

  // Aviso al salir con cambios sin guardar (11b.7). Foto del estado inicial: vacío al crear;
  // al editar, null hasta que llega la rutina del servidor (sin foto no hay nada que perder).
  const [inicial, setInicial] = useState(isEditMode ? null : { nombre: '', icono: null, carpetaId: '', ejercicios: [] });
  const aviso = useAvisoSalir(hayCambios(inicial, { nombre, icono, carpetaId, ejercicios }));

  // El campo Carpeta solo sale con alguna carpeta (sin ninguna, el formulario es el de siempre) y
  // solo entonces se envía: si las carpetas no han cargado, guardar no puede sacar la rutina de la
  // suya. Una carpeta quitada en otro dispositivo cuenta como "Sin carpeta".
  const conCarpetas = (carpetas?.length ?? 0) > 0;
  const carpetaElegida = carpetas?.some((c) => c._id === carpetaId) ? carpetaId : '';

  useEffect(() => {
    const cargar = async () => {
      try {
        const promesas = [listExercises()];
        if (isEditMode) promesas.push(getWorkout(id));
        const [catRes, woRes] = await Promise.all(promesas);

        setCatalogo(catRes.data.exercises);

        if (isEditMode) {
          const wo = woRes.data.workout;
          setNombre(wo.nombre);
          setIcono(wo.icono ?? null);
          setCarpetaId(wo.carpetaId ?? '');
          setEjercicios(wo.ejercicios);
          setInicial({ nombre: wo.nombre, icono: wo.icono ?? null, carpetaId: wo.carpetaId ?? '', ejercicios: wo.ejercicios });
          // Una copia (Duplicar): se pide su plantilla solo para nombrarla en la nota. Si ya no
          // está, no hay nota.
          if (wo.plantillaId) {
            getWorkout(wo.plantillaId)
              .then((r) => setPlantilla(r.data.workout.nombre))
              .catch(() => setPlantilla(null));
          }
        }
      } catch {
        if (isEditMode) navigate('/workouts', { replace: true });
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [id, isEditMode, navigate]);

  const catalogoById = useMemo(() => {
    return new Map(catalogo.map((ex) => [ex._id, ex]));
  }, [catalogo]);

  const exerciseIdsAñadidos = useMemo(() => {
    return new Set(ejercicios.map((ej) => ej.exerciseId));
  }, [ejercicios]);

  const handleToggleExercise = (exerciseId) => {
    if (exerciseIdsAñadidos.has(exerciseId)) {
      setEjercicios((prev) => prev.filter((ej) => ej.exerciseId !== exerciseId));
    } else {
      setEjercicios((prev) => [
        ...prev,
        {
          exerciseId,
          numSeries: SERIES_POR_DEFECTO,
          descansoSegundos: DESCANSO_POR_DEFECTO,
          numCalentamientos: CALENTAMIENTOS_POR_DEFECTO,
          descansoCalentamientoSegundos: DESCANSO_CALENTAMIENTO_POR_DEFECTO,
        },
      ]);
    }
  };

  const handleQuitarEjercicio = (exerciseId) => {
    setEjercicios((prev) => prev.filter((ej) => ej.exerciseId !== exerciseId));
  };

  const handleUpdateEjercicio = (exerciseId, campo, valor) => {
    setEjercicios((prev) =>
      prev.map((ej) =>
        ej.exerciseId === exerciseId ? { ...ej, [campo]: Number(valor) } : ej
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nombre.trim()) {
      setErrorMessage('El nombre de la rutina es obligatorio.');
      return;
    }
    if (ejercicios.length === 0) {
      setErrorMessage('Añade al menos un ejercicio a la rutina.');
      return;
    }

    setSubmitting(true);
    try {
      // icono: null quita el que hubiera (el servidor lo trata como "sin icono").
      const payload = { nombre: nombre.trim(), icono, ejercicios };
      // null = "Sin carpeta": el servidor la quita.
      if (conCarpetas) payload.carpetaId = carpetaElegida || null;
      if (isEditMode) {
        await updateWorkout(id, payload);
      } else {
        await createWorkout(payload);
      }
      aviso.permitirSalida(); // guardado: salir no pierde nada
      navigate('/workouts');
    } catch (err) {
      const data = err.response?.data;
      const message = data?.details?.[0] || data?.message || 'Error al guardar la rutina.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteWorkout(id);
      aviso.permitirSalida();
      navigate('/workouts');
    } catch (err) {
      const message = err.response?.data?.message || 'Error al eliminar la rutina.';
      setErrorMessage(message);
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (errorOpciones) {
    return <p className={formulario.feedback}>{errorOpciones}</p>;
  }

  if (loading || !opciones) {
    return <p className={formulario.feedback}>Cargando...</p>;
  }

  return (
    <div className={formulario.page}>
      {/* Header: botón atrás delante del título, mismo patrón que
          SessionDetail y ExerciseForm. */}
      <header className={formulario.header}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de rutinas" onClick={() => navigate('/workouts')} />
        <h1 className={formulario.title}>
          {isEditMode ? 'Editar rutina' : 'Nueva rutina'}
        </h1>
      </header>

      <form className={formulario.form} onSubmit={handleSubmit} noValidate>
        <Input
          id="nombre"
          label="Nombre"
          type="text"
          placeholder="Ej. Push, Día de empuje..."
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          autoFocus={!isEditMode}
        />

        {(conCarpetas || plantilla) && (
          <div>
            {conCarpetas && (
              <Select
                id="carpeta"
                label="Carpeta"
                value={carpetaElegida}
                onChange={(e) => setCarpetaId(e.target.value)}
                options={[...carpetas.map((c) => ({ value: c._id, label: c.nombre })), { value: '', label: 'Sin carpeta' }]}
              />
            )}
            {plantilla && (
              <p className={styles.notaCopia}>
                Copia de «{plantilla}». Si cambias {plantilla}, esta rutina no cambia.
              </p>
            )}
          </div>
        )}

        {/* Oculto mientras los pictogramas estén apagados: todas las opciones serían la misma pesa. El
            icono que ya tenga la rutina se conserva al guardar. */}
        {PICTOGRAMAS_ACTIVOS && <SelectorIcono valor={icono} onCambiar={setIcono} />}

        {ejercicios.length > 0 && (
          <section className={formulario.section}>
            <h2 className={formulario.sectionTitle}>
              Ejercicios añadidos ({ejercicios.length})
            </h2>
            {/* El orden de la lista es el de la rutina: se cambia arrastrando desde el asa
                ⋮⋮ (bloque 9b). El servidor reasigna `orden` según la posición al guardar. */}
            <ListaOrdenable
              ids={ejercicios.map((ej) => ej.exerciseId)}
              nombreDe={(id) => catalogoById.get(id)?.nombre ?? 'Ejercicio'}
              onMover={(desde, hasta) => setEjercicios((prev) => moverElemento(prev, desde, hasta))}
              className={styles.addedList}
            >
              {(id, asa) => {
                const ej = ejercicios.find((e) => e.exerciseId === id);
                const exercise = catalogoById.get(ej.exerciseId);
                return (
                  <div className={`${styles.addedItem} glassCard`}>
                    <div className={styles.addedItemHeader}>
                      <Asa {...asa} />
                      <NombreEjercicio
                        className={styles.addedItemName}
                        nombre={exercise?.nombre || 'Ejercicio'}
                        grupoMuscular={exercise?.grupoMuscular}
                        tipo={exercise?.tipo}
                        opciones={opciones}
                      />
                      {/* Un cardio que ya estaba en la rutina se queda (y se guarda), pero
                          en la sesión activa saldrá bloqueado. */}
                      {exercise && !tipoDisponible(opciones, exercise.tipo) && <Proximamente />}
                      <button
                        type="button"
                        onClick={() => handleQuitarEjercicio(ej.exerciseId)}
                        className={styles.removeButton}
                        aria-label="Quitar ejercicio"
                      >
                        <IconClose />
                      </button>
                    </div>
                    <div className={styles.addedItemControls}>
                      {/* Selectores por pasos (bloque 9b): límites del modelo Workout. */}
                      <SelectorPasos
                        id={`series-${ej.exerciseId}`}
                        etiqueta="Series"
                        valor={ej.numSeries}
                        onCambiar={(v) => handleUpdateEjercicio(ej.exerciseId, 'numSeries', v)}
                        min={1}
                        max={20}
                        textoAccesible={(v) => `${v} ${v === 1 ? 'serie' : 'series'}`}
                        textoMenos="Una serie menos"
                        textoMas="Una serie más"
                      />
                      {/* El descanso se ve en minutos (1:30) y se guarda en segundos (90). */}
                      <SelectorPasos
                        id={`descanso-${ej.exerciseId}`}
                        etiqueta="Descanso"
                        valor={ej.descansoSegundos}
                        onCambiar={(v) => handleUpdateEjercicio(ej.exerciseId, 'descansoSegundos', v)}
                        paso={15}
                        min={0}
                        max={900}
                        formato={minutosYSegundos}
                        textoAccesible={duracionHablada}
                        textoMenos="Quitar 15 segundos"
                        textoMas="Añadir 15 segundos"
                      />
                      {/* Calentamiento (13c-bis): cuántos y su propio descanso, que solo aparece con
                          1 o más. La línea separa las filas para que cada "Descanso" se lea con lo de
                          su izquierda. En Lite no se ve. */}
                      {conCalentamiento && (
                        <>
                          <hr className={styles.separadorControles} />
                          <SelectorPasos
                            id={`calentamiento-${ej.exerciseId}`}
                            etiqueta="Calentamiento"
                            valor={ej.numCalentamientos ?? CALENTAMIENTOS_POR_DEFECTO}
                            onCambiar={(v) => handleUpdateEjercicio(ej.exerciseId, 'numCalentamientos', v)}
                            min={0}
                            max={10}
                            textoAccesible={(v) => `${v} ${v === 1 ? 'serie' : 'series'} de calentamiento`}
                            textoMenos="Un calentamiento menos"
                            textoMas="Un calentamiento más"
                          />
                          {(ej.numCalentamientos ?? 0) > 0 ? (
                            <SelectorPasos
                              id={`descanso-calentamiento-${ej.exerciseId}`}
                              etiqueta="Descanso"
                              valor={ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO}
                              onCambiar={(v) => handleUpdateEjercicio(ej.exerciseId, 'descansoCalentamientoSegundos', v)}
                              paso={15}
                              min={0}
                              max={900}
                              formato={minutosYSegundos}
                              textoAccesible={(v) => `Descanso del calentamiento: ${duracionHablada(v)}`}
                              textoMenos="Quitar 15 segundos al calentamiento"
                              textoMas="Añadir 15 segundos al calentamiento"
                            />
                          ) : (
                            <span />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              }}
            </ListaOrdenable>
          </section>
        )}

        <section className={formulario.section}>
          <h2 className={formulario.sectionTitle}>Añadir desde tu catálogo</h2>

          {/* Buscador, chips y lista viven en ExercisePicker (compartido con la sesión
              activa). Pulsar un ejercicio lo añade o lo quita de la rutina. */}
          <ExercisePicker
            ejercicios={catalogo}
            opciones={opciones}
            seleccionados={exerciseIdsAñadidos}
            onElegir={handleToggleExercise}
            // Creado desde el buscador: entra en el catálogo y se añade a la rutina.
            onCreado={(ex) => {
              setCatalogo((prev) => [...prev, ex]);
              handleToggleExercise(ex._id);
            }}
          />
        </section>

        {errorMessage && (
          <div className={formulario.errorBanner} role="alert">
            {errorMessage}
          </div>
        )}

        {/* Botón principal centrado y con ancho contenido, coherente con
            ExerciseForm. Sin fullWidth para no dominar la pantalla. */}
        <div className={formulario.submitWrapper}>
          <Button
            type="submit"
            variant="primary"
            disabled={submitting || !nombre.trim() || ejercicios.length === 0}
          >
            {submitting ? 'Guardando...' : isEditMode ? 'Guardar cambios' : 'Crear rutina'}
          </Button>
        </div>
      </form>

      {/* Zona de eliminación (solo en modo edición). DeleteButton estándar
          discreto, alineado a la derecha, mismo patrón que ExerciseForm. */}
      {isEditMode && (
        <div className={formulario.deleteWrapper}>
          <DeleteButton
            onClick={() => setConfirmOpen(true)}
            disabled={submitting || deleting}
          >
            Eliminar rutina
          </DeleteButton>
        </div>
      )}

      <ConfirmDialog {...aviso.dialogo} />
      <ConfirmDialog
        open={confirmOpen}
        title="¿Eliminar esta rutina?"
        message="Las sesiones que la usen no se verán afectadas. Esta acción no se puede deshacer."
        confirmLabel={deleting ? 'Eliminando...' : 'Eliminar'}
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}