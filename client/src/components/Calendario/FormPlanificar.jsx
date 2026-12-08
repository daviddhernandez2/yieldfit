import { useEffect, useState } from 'react';
import { listWorkouts } from '@/api/workouts.js';
import { crearPlanificado } from '@/api/planificados.js';
import Button from '@/components/Button/Button.jsx';
import Input from '@/components/Input/Input.jsx';
import Interruptor from '@/components/Interruptor/Interruptor.jsx';
import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import Select from '@/components/Select/Select.jsx';
import SelectorPasos from '@/components/SelectorPasos/SelectorPasos.jsx';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import { diasRepetidos, fraseDias, MAX_NOTA_PLAN, SEMANAS_REPETIR } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import styles from '@/components/Calendario/Planificador.module.css';

// Planificar un día (bloque 8c, tarjeta Calendario): qué rutina, si se repite cada semana y durante
// cuántas, y una nota. Antes de crear, dice las fechas exactas ("Los jueves 10, 17, 24 y 31 de
// diciembre"). Va en la hoja del móvil y en el panel de escritorio.
//
// Props:
//   - dia: 'AAAA-MM-DD', de hoy en adelante.
//   - compacto: en el panel de escritorio, la rutina en un Select; en la hoja, una lista de opciones.
//   - onPlanificado(): después de crear (para volver a pedir el calendario y Próximos).
export default function FormPlanificar({ dia, compacto = false, onPlanificado }) {
  const [rutinas, setRutinas] = useState(null);
  const [errorRutinas, setErrorRutinas] = useState('');
  const [workoutId, setWorkoutId] = useState('');
  const [repetir, setRepetir] = useState(false);
  const [semanas, setSemanas] = useState(SEMANAS_REPETIR.porDefecto);
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let montado = true;
    listWorkouts()
      .then((res) => {
        if (!montado) return;
        setRutinas(res.data.workouts);
        // La primera, elegida: casi siempre hay pocas y así el botón ya sirve.
        setWorkoutId((actual) => actual || res.data.workouts[0]?._id || '');
      })
      .catch(() => montado && setErrorRutinas('No se han podido cargar tus rutinas.'));
    return () => {
      montado = false;
    };
  }, []);

  const dias = diasRepetidos(dia, repetir ? semanas : 1);

  const planificar = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    try {
      await crearPlanificado({ fecha: dia, workoutId, nota: nota.trim() || undefined, semanas: dias.length });
      onPlanificado();
    } catch (err) {
      setError(err.response?.data?.message || 'No se ha podido planificar.');
      setGuardando(false);
    }
  };

  if (errorRutinas) return <p className={styles.error}>{errorRutinas}</p>;
  if (!rutinas) {
    return (
      <ZonaCarga etiqueta="Cargando tus rutinas" className={styles.form}>
        <Esqueleto alto="48px" />
        <Esqueleto alto="48px" />
      </ZonaCarga>
    );
  }
  if (rutinas.length === 0) return <p className={styles.vacio}>Crea una rutina en Entrenar para poder planificarla.</p>;

  return (
    <form className={styles.form} onSubmit={planificar}>
      {compacto ? (
        <Select
          id={`planificar-rutina-${dia}`}
          label="Rutina"
          value={workoutId}
          onChange={(e) => setWorkoutId(e.target.value)}
          options={rutinas.map((r) => ({ value: r._id, label: r.nombre }))}
        />
      ) : (
        <div className={styles.opciones} role="radiogroup" aria-label="Rutina">
          {rutinas.map((r) => (
            <button
              key={r._id}
              type="button"
              role="radio"
              aria-checked={r._id === workoutId}
              className={`${styles.opcion} ${r._id === workoutId ? styles.opcionElegida : ''}`}
              onClick={() => setWorkoutId(r._id)}
            >
              <Miniatura id={pictogramaDeRutina(r.icono)} tam={32} />
              <span className={styles.opcionTexto}>
                <span className={styles.nombre}>{r.nombre}</span>
                <span className={styles.dato}>{contar(r.ejercicios.length, 'ejercicio', 'ejercicios')}</span>
              </span>
              <span className={styles.radio} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <Interruptor titulo="Repetir cada semana" activo={repetir} onCambiar={setRepetir} />
      {repetir && (
        <div className={styles.durante}>
          <SelectorPasos
            id={`planificar-semanas-${dia}`}
            etiqueta="Durante"
            valor={semanas}
            onCambiar={setSemanas}
            min={SEMANAS_REPETIR.min}
            max={SEMANAS_REPETIR.max}
            formato={(n) => `${n} semanas`}
            textoAccesible={(n) => `${n} semanas`}
            textoMenos="Una semana menos"
            textoMas="Una semana más"
          />
        </div>
      )}
      <p className={styles.fechas}>
        {fraseDias(dias)}
        {repetir && ' Luego, cada uno se mueve o se quita por separado.'}
      </p>

      <Input
        id={`planificar-nota-${dia}`}
        placeholder="Nota (opcional)"
        aria-label="Nota (opcional)"
        value={nota}
        maxLength={MAX_NOTA_PLAN}
        onChange={(e) => setNota(e.target.value)}
      />

      {error && <p className={styles.error}>{error}</p>}
      <Button type="submit" disabled={guardando || !workoutId}>
        {guardando ? 'Planificando…' : dias.length > 1 ? `Planificar ${dias.length} días` : 'Planificar'}
      </Button>
    </form>
  );
}
