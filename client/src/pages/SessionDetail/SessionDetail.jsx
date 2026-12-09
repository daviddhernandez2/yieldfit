import { Fragment, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSession, deleteSession } from '@/api/sessions.js';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import DeleteButton from '@/components/DeleteButton/DeleteButton.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import MarcaPR from '@/components/MarcaPR/MarcaPR.jsx';
import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
// formatDuracion es la de compartido/formato.js: aquí había una copia sin el arreglo del 7b, y las
// sesiones de Strong sin duración salían como "NaNh NaN min".
import { formatKg, formatDuracion } from '@compartido/formato.js';
import { useAuth } from '@/hooks/useAuth.js';
import { seMuestra, valorEsfuerzo } from '@compartido/esfuerzo.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { esCalentamiento } from '@compartido/series.js';
import { numerosDeSerie, ordenarPorTipo } from '@compartido/sesionActiva.js';
import { formatFechaSesion, pesoTotal as calcularPesoTotal, totalSeries } from '@compartido/historial.js';
import Icono from '@/components/Icono/Icono.jsx';
import useLugares from '@/hooks/useLugares.js';
import { nombreDeLugar } from '@compartido/lugares.js';
import styles from '@/pages/SessionDetail/SessionDetail.module.css';

// Detalle de una sesión pasada. Solo lectura.
// Los datos vienen del backend con snapshots (nombreSnapshot del ejercicio),
// así que aunque el ejercicio original haya sido renombrado o borrado,
// el detalle sigue mostrando lo que hiciste ese día.
export default function SessionDetail() {
  // Esfuerzo por serie (bloque 5c): con "no mostrar" en Perfil no sale, aunque haya datos.
  const { user } = useAuth();
  // Con las preferencias efectivas: en Lite, el esfuerzo es siempre "no" (FIJAS_EN_LITE).
  const modoEsfuerzo = preferenciasEfectivas(user?.preferencias).esfuerzo;
  // En Lite el calentamiento no se ve (13c-bis); sigue guardado y cuenta en el total de series.
  const conCalentamiento = preferenciasEfectivas(user?.preferencias).tipoSerie;
  const navigate = useNavigate();
  const { id } = useParams();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // El lugar (bloque 19), en la línea de la fecha. La sesión guarda solo el id: el nombre sale de
  // la lista de lugares, que solo se pide con la preferencia encendida y si la sesión tiene uno.
  const conLugar = preferenciasEfectivas(user?.preferencias).lugar;
  const { lugares } = useLugares(conLugar && Boolean(session?.lugarId));
  const nombreLugar = conLugar ? nombreDeLugar(lugares, session?.lugarId) : null;

  useEffect(() => {
    const cargar = async () => {
      try {
        const response = await getSession(id);
        setSession(response.data.session);
      } catch (err) {
        const message = err.response?.data?.message || 'No se pudo cargar la sesión.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [id]);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteSession(id);
      navigate('/history');
    } catch (err) {
      const message = err.response?.data?.message || 'Error al eliminar la sesión.';
      setError(message);
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <p className={styles.feedback}>Cargando...</p>;
  if (error) return <p className={styles.feedbackError}>{error}</p>;
  if (!session) return null;

  const pesoTotal = calcularPesoTotal(session);
  const totalSets = totalSeries(session);

  return (
    <div className={styles.page}>
      {/* Header: botón atrás delante, título y fecha a la derecha del botón.
          Es un patrón más convencional para pantallas de detalle: la
          navegación queda pegada al inicio de la línea de lectura. */}
      <header className={styles.header}>
        <BotonIcono icono="atras" etiqueta="Volver al calendario" onClick={() => navigate('/history')} />
        <div className={styles.headerText}>
          <h1 className={styles.title}>{session.nombre}</h1>
          <p className={styles.subtitle}>
            {formatFechaSesion(session.fecha, { mesLargo: true })}
            {nombreLugar && (
              <>
                {' · '}
                <span className={styles.lugar}>
                  <Icono nombre="lugar" tam={14} />
                  {nombreLugar}
                </span>
              </>
            )}
          </p>
        </div>
        {/* Editar (bloque 13-4c): a la derecha, como "Editar inicio". `desdeDetalle` hace que la
            edición parta de lo guardado y no de un borrador viejo. replace: al guardar o cancelar
            se vuelve aquí, y "atrás" desde el detalle sigue llevando al historial. */}
        <BotonIcono
          icono="editar"
          etiqueta="Editar sesión"
          onClick={() => navigate(`/history/${id}/edit`, { replace: true, state: { desdeDetalle: true } })}
        />
      </header>

      <div className={styles.statsRow}>
        <div className={`${styles.statBox} glassCard`}>
          <span className={styles.statLabel}>Duración</span>
          <span className={styles.statValue}>{formatDuracion(session.duracionSegundos)}</span>
        </div>
        <div className={`${styles.statBox} glassCard`}>
          <span className={styles.statLabel}>Peso total</span>
          <span className={styles.statValue}>
            {pesoTotal.toLocaleString('es-ES')}
            <span className={styles.statUnidad}>kg</span>
          </span>
        </div>
        <div className={`${styles.statBox} glassCard`}>
          <span className={styles.statLabel}>Series</span>
          <span className={styles.statValue}>{totalSets}</span>
        </div>
      </div>

      {/* Notas del entreno (bloque 11d), si las hay: entre el resumen y los ejercicios. */}
      {session.notas && (
        <section className={`${styles.notas} glassCard`} aria-labelledby="notas-titulo">
          <h2 id="notas-titulo" className={styles.statLabel}>
            Notas
          </h2>
          <p className={styles.notasTexto}>{session.notas}</p>
        </section>
      )}

      <div className={styles.exercisesList}>
        {session.ejercicios.map((ej) => (
          <div key={ej._id} className={`${styles.exerciseCard} glassCard`}>
            {/* Récord (bloque 4b): la marca junto al nombre y el 1RM estimado que batió la
                marca anterior. Lo decide el servidor al guardar (esPR, prAnterior). */}
            <div className={styles.exerciseHeader}>
              {/* Miniatura (bloque 10), a 32 y solo imagen: la del snapshot, para que no cambie si
                  luego se edita o se borra el ejercicio. Las sesiones anteriores al bloque 10 no
                  tienen esos datos y muestran la Miniatura vacía. */}
              <Miniatura id={elegirPictograma({ presetId: ej.presetIdSnapshot, grupoMuscular: ej.grupoMuscularSnapshot })} tam={32} />
              <h2 className={styles.exerciseName}>{ej.nombreSnapshot}</h2>
              {ej.esPR && <MarcaPR />}
            </div>
            {ej.esPR && (
              <p className={styles.record}>
                Nuevo récord · 1RM estimado{' '}
                <span className={styles.recordCifra}>
                  {formatKg(ej.prAnterior)} → {formatKg(ej.mejor1RM)} kg
                </span>
              </p>
            )}

            <TablaSeries sets={conCalentamiento ? ej.sets : ej.sets.filter((s) => !esCalentamiento(s))} modoEsfuerzo={modoEsfuerzo} />
          </div>
        ))}
      </div>

      {/* Acción destructiva discreta al final, alineada a la derecha.
          Usa el DeleteButton estándar de la app en lugar del antiguo botón
          rojo grande, mucho más agresivo visualmente. */}
      <div className={styles.deleteWrapper}>
        <DeleteButton onClick={() => setConfirmOpen(true)} disabled={deleting}>
          Eliminar sesión
        </DeleteButton>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="¿Eliminar esta sesión?"
        message={`"${session.nombre}" del ${formatFechaSesion(session.fecha, { mesLargo: true })} se eliminará permanentemente.`}
        confirmLabel={deleting ? 'Eliminando...' : 'Eliminar'}
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

// Tabla de las series de un ejercicio. Con una columna más para el esfuerzo (bloque 5c) solo si
// alguna serie lo tiene y la preferencia no es "no mostrar"; "—" en las que no lo tienen.
// Calentamientos (13c): como en la sesión activa, en su grupo delante, con los rótulos
// "Calentamiento" y "Series" y cada grupo numerado por su cuenta. Sin calentamientos, como siempre.
// En Lite llegan ya sin ellos (13c-bis).
// Props: sets (las del ejercicio), modoEsfuerzo ('no' | 'rpe' | 'rir').
function TablaSeries({ sets: guardadas, modoEsfuerzo }) {
  const sets = ordenarPorTipo(guardadas);
  const numeros = numerosDeSerie(sets);
  const conGrupos = sets.some(esCalentamiento);
  const conEsfuerzo = seMuestra(modoEsfuerzo) && sets.some((s) => s.rpe != null);
  const fila = conEsfuerzo ? styles.conEsfuerzo : '';
  return (
    <div className={styles.setsTable}>
      <div className={`${styles.setsHeader} ${fila}`}>
        <span>Serie</span>
        <span>Peso (kg)</span>
        <span>Reps</span>
        {conEsfuerzo && <span>{modoEsfuerzo.toUpperCase()}</span>}
      </div>
      {sets.map((set, i) => (
        <Fragment key={set._id}>
        {conGrupos && i === 0 && <div className={styles.grupoSeries}>Calentamiento</div>}
        {conGrupos && i > 0 && !esCalentamiento(set) && esCalentamiento(sets[i - 1]) && <div className={styles.grupoSeries}>Series</div>}
        <div className={`${styles.setsRow} ${fila}`}>
          <span className={styles.setNum}>{numeros[i]}</span>
          <span className={styles.setValue}>{set.peso}</span>
          <span className={styles.setValue}>{set.reps}</span>
          {conEsfuerzo &&
            (set.rpe != null ? (
              <span className={styles.setValue}>{valorEsfuerzo(set.rpe, modoEsfuerzo)}</span>
            ) : (
              <span className={styles.sinEsfuerzo} aria-label="Sin esfuerzo">
                —
              </span>
            ))}
        </div>
        </Fragment>
      ))}
    </div>
  );
}
