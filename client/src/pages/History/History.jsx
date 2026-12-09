import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { listSessions } from '@/api/sessions.js';
import Button from '@/components/Button/Button.jsx';
import Calendario from '@/components/Calendario/Calendario.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import Proximos from '@/pages/History/Proximos.jsx';
import { useStartSession } from '@/hooks/useStartSession.js';
import { useAncho } from '@/hooks/useAncho.js';
import Icono from '@/components/Icono/Icono.jsx';
import { formatDuracion } from '@compartido/formato.js';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import MarcaPR from '@/components/MarcaPR/MarcaPR.jsx';
import AvisoRecords from '@/components/AvisoRecords/AvisoRecords.jsx';
import { listarNombres, recordsDeSesion } from '@compartido/records.js';
import { formatFechaSesion, pesoTotal } from '@compartido/historial.js';
import styles from '@/pages/History/History.module.css';

// Importar: el icono "importar" de compartido/iconos.js (lo usa también la cabecera de la app).
const IconUpload = () => <Icono nombre="importar" tam={16} />;

// Icono "download" para el botón de exportar. Placeholder en MVP.
const IconDownload = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const IconChevronRight = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// Pantalla Calendario (antes Historial; la ruta sigue siendo /history). Desde el 8c:
//   - Móvil (estrecha): de arriba abajo, Próximos, el calendario y las sesiones hechas. El día
//     tocado se abre en una hoja.
//   - Escritorio (propuesta C, desde ANCHO_DOS_COLUMNAS): dos columnas de tarjetas. A la izquierda,
//     el mes y Hechos; a la derecha, el día elegido (el calendario lo pinta ahí, en `panel`) y
//     Próximos. Las piezas son las mismas que en el móvil.
// Lista las sesiones completadas del usuario ordenadas por fecha descendente, de 20
// en 20: el botón "Cargar más" pide las siguientes (paginación por cursor, 0027).
// El borrado se hace desde el detalle de cada sesión, no desde esta lista.
// Ancho de la página a partir del cual va en dos columnas (mes de unos 540 px + día de 340 px).
// A 1280 px de pantalla la página mide unos 920; a 1024, unos 670 (una columna).
const ANCHO_DOS_COLUMNAS = 900;

export default function History() {
  const navigate = useNavigate();
  const location = useLocation();

  // Récords del entreno que se acaba de terminar (bloque 4b): llegan de ActiveSession en el
  // estado de la navegación. Se copian aquí y se borran de ese estado (replace), para que no
  // vuelvan a salir al recargar la página ni al volver atrás desde el detalle de una sesión.
  // Igual con abrirDia (8c): el botón Planificar del widget Próximo entrenamiento abre aquí el día
  // de hoy. Se lee una vez al montar, como los récords.
  const [avisoRecords, setAvisoRecords] = useState(() => location.state?.records ?? []);
  useEffect(() => {
    if (location.state?.records || location.state?.abrirDia) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const [sessions, setSessions] = useState([]);
  // Cursor de la página siguiente; null cuando ya están todas.
  const [siguienteCursor, setSiguienteCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState('');
  // Error al cargar más, separado de `error`: no debe ocultar las sesiones ya cargadas.
  const [errorMas, setErrorMas] = useState('');

  // Planificador (bloque 8c). version sube cada vez que se planifica, mueve o quita algo, para que
  // Próximos y el calendario vuelvan a pedir lo suyo. pedido abre un día del calendario desde Próximos.
  const [version, setVersion] = useState(0);
  const [pedido, setPedido] = useState(() => (location.state?.abrirDia ? { dia: location.state.abrirDia, n: 1 } : null));
  const subirVersion = () => setVersion((v) => v + 1);
  const abrirDia = (dia) => setPedido((actual) => ({ dia, n: (actual?.n ?? 0) + 1 }));
  // Empezar la rutina de un plan de hoy: igual que desde Rutinas (con el aviso si ya hay una sesión
  // en marcha). El plan queda hecho solo, al guardar la sesión de esa rutina hoy.
  const { start, conflicto, confirmarDescartar, cancelarConflicto, error: errorEmpezar } = useStartSession();
  const empezar = (plan) => start(plan.workoutId);

  // Dos columnas o una, según el ancho de la página. `panel` es el hueco de la columna derecha
  // donde el calendario pinta el día; se guarda en estado (ref de función) para que el calendario
  // se vuelva a pintar cuando exista.
  const paginaRef = useRef(null);
  const ancha = useAncho(paginaRef) >= ANCHO_DOS_COLUMNAS;
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const response = await listSessions();
        setSessions(response.data.sessions);
        setSiguienteCursor(response.data.siguienteCursor);
      } catch (err) {
        const message = err.response?.data?.message || 'Error al cargar el historial.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const cargarMas = async () => {
    setErrorMas('');
    setCargandoMas(true);
    try {
      const response = await listSessions({ cursor: siguienteCursor });
      // Se añaden al final: son más antiguas que las que ya se ven.
      setSessions((actuales) => [...actuales, ...response.data.sessions]);
      setSiguienteCursor(response.data.siguienteCursor);
    } catch (err) {
      setErrorMas(err.response?.data?.message || 'No se han podido cargar más sesiones.');
    } finally {
      setCargandoMas(false);
    }
  };

  // Las sesiones hechas (la lista de siempre, paginada). En escritorio van dentro de la tarjeta
  // Hechos; en el móvil, cada una en su tarjeta.
  const hechos = () => (
    <>
      {sessions.length === 0 && (
        <div className={styles.emptyState}>
          <p>Aún no has terminado ninguna sesión.</p>
          <p className={styles.emptyHint}>
            Empieza una desde la sección de Entrenamiento.
          </p>
        </div>
      )}

      {sessions.length > 0 && (
        <div className={styles.list}>
          {sessions.map((sesion) => {
            // Récords de la sesión (bloque 4b): la marca junto al nombre y, debajo, en qué
            // ejercicios. Los marca el servidor; aquí solo se leen.
            const records = recordsDeSesion(sesion);
            return (
            <button
              type="button"
              key={sesion._id}
              className={`${styles.card} glassCard`}
              onClick={() => navigate(`/history/${sesion._id}`)}
            >
              <div className={styles.cardText}>
                <span className={styles.cardTitulo}>
                  <span className={styles.cardName}>{sesion.nombre}</span>
                  {records.length > 0 && <MarcaPR />}
                  {sesion.notas && (
                    // El icono es decorativo (Icono); el texto lo da el span: "Con notas".
                    <span className={styles.iconoNota} role="img" aria-label="Con notas" title="Con notas">
                      <Icono nombre="nota" tam={14} />
                    </span>
                  )}
                </span>
                <span className={styles.cardDate}>{formatFechaSesion(sesion.fecha)}</span>
              </div>
              <div className={styles.cardStats}>
                <span className={styles.stat}>
                  {formatDuracion(sesion.duracionSegundos)}
                </span>
                <span className={styles.stat}>
                  {pesoTotal(sesion).toLocaleString('es-ES')} kg
                </span>
              </div>
              <span className={styles.chevron}>
                <IconChevronRight />
              </span>
              {/* En una fila propia, a todo el ancho de la tarjeta: al lado de las cifras no
                  cabía ni un nombre en el móvil. */}
              {records.length > 0 && (
                <span className={styles.cardRecords}>
                  {records.length === 1 ? 'Récord en ' : 'Récords en '}
                  {listarNombres(records.map((r) => r.nombre))}
                </span>
              )}
            </button>
            );
          })}
        </div>
      )}

      {errorMas && <p className={styles.feedbackError}>{errorMas}</p>}

      {siguienteCursor && (
        <div className={styles.cargarMas}>
          <Button variant="outline" onClick={cargarMas} disabled={cargandoMas}>
            {cargandoMas ? 'Cargando...' : 'Cargar más'}
          </Button>
        </div>
      )}
    </>
  );

  return (
    <div className={styles.page} ref={paginaRef}>
      {/* Header con título y, a la derecha, importar (bloque 7b) y exportar (sigue en
          "Próximamente"). Importar se ve siempre, también con el historial vacío, y lleva texto
          también en el móvil: una flecha sola es ambigua (diseño de la tarjeta Importar).
          Exportar se queda en icono en el móvil mientras siga sin hacer. */}
      <header className={styles.header}>
        <h1 className={styles.title}>Calendario</h1>
        <div className={styles.acciones}>
          <button type="button" className={styles.exportButton} onClick={() => navigate('/history/importar')}>
            <IconUpload />
            <span>Importar</span>
          </button>
          {sessions.length > 0 && (
          <button
            type="button"
            className={styles.exportButton}
            disabled
            title="Próximamente"
            aria-label="Exportar datos"
          >
            <IconDownload />
            <span className={styles.exportButtonLabel}>Exportar datos</span>
          </button>
          )}
        </div>
      </header>

      {avisoRecords.length > 0 && (
        <AvisoRecords records={avisoRecords} onCerrar={() => setAvisoRecords([])} />
      )}

      {errorEmpezar && <p className={styles.feedbackError}>{errorEmpezar}</p>}

      {/* Próximos, el calendario y Hechos (bloques 8, 8b y 8c). Se ven también sin sesiones: se
          puede planificar antes de haber entrenado. */}
      {!loading && !error &&
        (ancha ? (
          <div className={styles.columnas}>
            <div className={styles.columna}>
              <Calendario version={version} onCambio={subirVersion} onEmpezar={empezar} pedido={pedido} panel={panel} />
              <section className={`${styles.tarjetaHechos} glassCard`} aria-labelledby="titulo-hechos">
                <h2 id="titulo-hechos" className={styles.etiqueta}>
                  Hechos
                </h2>
                {hechos()}
              </section>
            </div>
            <div className={styles.columna}>
              <div ref={setPanel} />
              <Proximos version={version} onEmpezar={empezar} onAbrir={abrirDia} enTarjeta />
            </div>
          </div>
        ) : (
          <>
            <Proximos version={version} onEmpezar={empezar} onAbrir={abrirDia} />
            <Calendario version={version} onCambio={subirVersion} onEmpezar={empezar} pedido={pedido} />
            {sessions.length > 0 && <h2 className={styles.subtitulo}>Hechos</h2>}
            {hechos()}
          </>
        ))}

      {/* Mientras llegan las sesiones: cuatro tarjetas con la forma de las de verdad. */}
      {loading && (
        <ZonaCarga etiqueta="Cargando el historial" className={styles.list}>
          {[40, 34, 46, 38].map((ancho) => (
            <div key={ancho} className={`${styles.card} glassCard`}>
              <div className={styles.cardText}>
                <Esqueleto ancho={`${ancho}%`} alto="1rem" />
                <Esqueleto ancho="60%" alto="0.75rem" />
              </div>
              <Esqueleto ancho="64px" />
            </div>
          ))}
        </ZonaCarga>
      )}

      {error && <p className={styles.feedbackError}>{error}</p>}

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