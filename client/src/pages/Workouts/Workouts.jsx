import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { copiaWorkout, listWorkouts, updateWorkout } from '@/api/workouts.js';
import { useStartSession } from '@/hooks/useStartSession.js';
import useCarpetas from '@/hooks/useCarpetas.js';
import WorkoutActionsModal from '@/components/WorkoutActionsModal/WorkoutActionsModal.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import GestionarCarpetas from '@/components/Carpetas/GestionarCarpetas.jsx';
import MoverACarpeta from '@/components/Carpetas/MoverACarpeta.jsx';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import { agruparPorCarpeta, alternarPlegada, nombrePlantilla, textoCabeceraCarpeta } from '@compartido/carpetas.js';
import { guardarPlegadas, leerPlegadas } from '@/utils/carpetasPlegadas.js';
import styles from '@/pages/Workouts/Workouts.module.css';

const IconPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const IconChevronRight = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// "Sin carpeta" también se puede plegar; se recuerda con este id, que nunca es el de una carpeta.
const ID_SIN_CARPETA = 'sin-carpeta';

// Pantalla principal de rutinas. Al pulsar una rutina se abre el modal
// de acciones (Editar / Iniciar, y Duplicar y "Mover a…"). El borrado se hace desde el formulario
// de edición, no desde esta lista, para reducir clicks accidentales.
//
// Carpetas (bloque 16, tarjeta Carpetas): con alguna, la lista va en secciones, una por carpeta en
// su orden y "Sin carpeta" al final (agruparPorCarpeta, en compartido/). Cada cabecera pliega su
// sección y este dispositivo lo recuerda. Sin ninguna carpeta, la lista es la de siempre. Las dos
// peticiones (rutinas y carpetas) van a la vez y la lista espera a las dos, para no pintarla
// primero sin secciones y luego con ellas.
export default function Workouts() {
  const navigate = useNavigate();
  const { start, conflicto, confirmarDescartar, cancelarConflicto, error: startError } =
    useStartSession();

  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [duplicando, setDuplicando] = useState(false);
  const [moviendo, setMoviendo] = useState(null);
  const [gestionando, setGestionando] = useState(false);
  const [plegadas, setPlegadas] = useState(leerPlegadas);
  const { carpetas, error: errorCarpetas, crear, renombrar, ordenar, quitar } = useCarpetas();

  useEffect(() => {
    const cargar = async () => {
      try {
        const response = await listWorkouts();
        setWorkouts(response.data.workouts);
      } catch (err) {
        const message = err.response?.data?.message || 'Error al cargar las rutinas.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const handleEdit = () => {
    if (!selected) return;
    navigate(`/workouts/${selected._id}/edit`);
    setSelected(null);
  };

  const handleStart = () => {
    if (!selected) return;
    const id = selected._id;
    setSelected(null);
    start(id);
  };

  // Duplicar: el servidor hace la copia entera y se abre su formulario para cambiarle el nombre.
  const handleDuplicar = async () => {
    setDuplicando(true);
    try {
      const { data } = await copiaWorkout(selected._id);
      navigate(`/workouts/${data.workout._id}/edit`);
    } catch (err) {
      setError(err.response?.data?.message || 'No se ha podido duplicar la rutina. Revisa la conexión.');
      setSelected(null);
      setDuplicando(false);
    }
  };

  const handleMover = () => {
    setMoviendo(selected);
    setSelected(null);
  };

  // Mover solo manda la carpeta (null = "Sin carpeta"); el servidor devuelve la rutina entera.
  const mover = async (carpetaId) => {
    const { data } = await updateWorkout(moviendo._id, { carpetaId });
    setWorkouts((lista) => lista.map((w) => (w._id === data.workout._id ? data.workout : w)));
  };

  const plegar = (id) => {
    const nuevas = alternarPlegada(plegadas, id);
    setPlegadas(nuevas);
    guardarPlegadas(nuevas);
  };

  // Al quitar una carpeta, sus rutinas ya no tienen carpeta (el servidor las desmarca); aquí igual,
  // para que "Sin carpeta" y las cuentas salgan bien sin volver a pedir la lista.
  const quitarCarpeta = async (id) => {
    await quitar(id);
    setWorkouts((lista) => lista.map((w) => (w.carpetaId === id ? { ...w, carpetaId: undefined } : w)));
  };

  const cuantas = (id) => workouts.filter((w) => w.carpetaId === id).length;
  // Si las carpetas no se pueden cargar, la lista sale igual, sin secciones.
  const listaCarpetas = carpetas ?? [];
  const cargando = loading || (carpetas === null && !errorCarpetas);
  const conCarpetas = listaCarpetas.length > 0;
  const secciones = agruparPorCarpeta(workouts, listaCarpetas);

  const tarjeta = (wo) => {
    const plantilla = nombrePlantilla(workouts, wo);
    return (
      <button key={wo._id} type="button" className={`${styles.card} glassCard`} onClick={() => setSelected(wo)}>
        {/* Icono de la rutina (bloque 10): Miniatura de 48, solo imagen (el botón es la tarjeta
            entera). Sin icono, la Miniatura vacía (el icono "entrenar" del menú). */}
        <Miniatura id={pictogramaDeRutina(wo.icono)} tam={48} />
        <span className={styles.cardTexto}>
          <span className={styles.cardName}>{wo.nombre}</span>
          {/* Una copia dice de qué rutina salió; si la plantilla se borró, la línea no sale. */}
          {plantilla && <small className={styles.cardPlantilla}>de {plantilla}</small>}
        </span>
        <span className={styles.chevron}>
          <IconChevronRight />
        </span>
      </button>
    );
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Entrenamiento</h1>
        <button
          type="button"
          className={styles.newButton}
          onClick={() => navigate('/workouts/new')}
          aria-label="Nuevo entrenamiento"
        >
          <IconPlus />
          <span className={styles.newButtonLabel}>Nuevo entrenamiento</span>
        </button>
      </header>

      {/* Mientras llegan las rutinas: tres tarjetas con icono y nombre. */}
      {cargando && (
        <ZonaCarga etiqueta="Cargando tus rutinas" className={styles.list}>
          {[45, 35, 52].map((ancho) => (
            <div key={ancho} className={`${styles.card} glassCard`}>
              <Esqueleto forma="bloque" ancho="48px" alto="48px" />
              <Esqueleto ancho={`${ancho}%`} alto="1rem" />
              <span />
            </div>
          ))}
        </ZonaCarga>
      )}

      {(error || startError) && (
        <p className={styles.feedbackError}>{error || startError}</p>
      )}

      {!cargando && !error && workouts.length === 0 && !conCarpetas && (
        <div className={styles.emptyState}>
          <p>Aún no tienes rutinas.</p>
          <p className={styles.emptyHint}>Crea tu primera para empezar a entrenar.</p>
        </div>
      )}

      {!cargando && !error && (workouts.length > 0 || conCarpetas) && (
        <div className={styles.secciones}>
          {secciones.map(({ carpeta, rutinas }) => {
            if (!conCarpetas) {
              return (
                <div key="todas" className={styles.list}>
                  {rutinas.map(tarjeta)}
                </div>
              );
            }
            const id = carpeta?._id ?? ID_SIN_CARPETA;
            const nombre = carpeta?.nombre ?? 'Sin carpeta';
            const plegada = plegadas.includes(String(id));
            return (
              <section key={id} className={styles.seccion}>
                {/* Toda la cabecera pliega y despliega; el lector dice "Gimnasio, 3 rutinas, abierta". */}
                <button
                  type="button"
                  className={styles.cabeceraCarpeta}
                  onClick={() => plegar(id)}
                  aria-label={textoCabeceraCarpeta(nombre, rutinas.length, plegada)}
                >
                  <Icono nombre="abajo" tam={16} className={`${styles.flecha} ${plegada ? styles.plegada : ''}`} />
                  <span className={styles.nombreCarpeta}>{nombre}</span>
                  <span className={styles.cuentaCarpeta}>{rutinas.length}</span>
                </button>
                {!plegada &&
                  (rutinas.length > 0 ? (
                    <div className={styles.list}>{rutinas.map(tarjeta)}</div>
                  ) : (
                    <p className={styles.sinRutinas}>Sin rutinas</p>
                  ))}
              </section>
            );
          })}

          {/* Con las carpetas sin cargar no se ofrece gestionarlas: se vería la lista vacía. */}
          {carpetas && (
            <button type="button" className={styles.gestionar} onClick={() => setGestionando(true)}>
              <Icono nombre="carpeta" tam={20} />
              Gestionar carpetas
            </button>
          )}
        </div>
      )}

      <WorkoutActionsModal
        open={Boolean(selected)}
        workout={selected}
        onEdit={handleEdit}
        onStart={handleStart}
        onDuplicar={handleDuplicar}
        onMover={carpetas ? handleMover : undefined}
        ocupado={duplicando}
        onClose={() => !duplicando && setSelected(null)}
      />

      {moviendo && (
        <MoverACarpeta
          rutina={moviendo}
          carpetas={listaCarpetas}
          cuantas={cuantas}
          onMover={mover}
          onCrear={crear}
          onCerrar={() => setMoviendo(null)}
        />
      )}

      {gestionando && (
        <GestionarCarpetas
          carpetas={listaCarpetas}
          cuantas={cuantas}
          crear={crear}
          renombrar={renombrar}
          ordenar={ordenar}
          quitar={quitarCarpeta}
          onCerrar={() => setGestionando(false)}
        />
      )}

      <ConfirmDialog
        open={conflicto}
        title="¿Descartar la sesión activa?"
        message="Tienes una sesión de entrenamiento sin terminar. Si continúas, la perderás."
        confirmLabel="Descartar y empezar nueva"
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={confirmarDescartar}
        onCancel={cancelarConflicto}
      />
    </div>
  );
}