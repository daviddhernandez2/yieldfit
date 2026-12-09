import Button from '@/components/Button/Button.jsx';
import MarcoWidget from '@/pages/Dashboard/widgets/MarcoWidget.jsx';
import Cargando from '@/pages/Dashboard/widgets/Cargando.jsx';
import { contar } from '@compartido/sesionActiva.js';
import { diaConSemana, textoCuando, textoDespues } from '@compartido/planificador.js';
import styles from '@/pages/Dashboard/widgets/Widget.module.css';

// Ejercicios que se listan en G (filas de 36 px); si hay más, "+N ejercicios".
const EN_G = 4;

const IconPlay = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l12.5-7.5z" />
  </svg>
);

// Próximo entrenamiento (bloque 8c, tarjeta Widget; antes "Empezar rutina", 9d): el siguiente
// entrenamiento del Calendario, de hoy en adelante. La rutina va en la pastilla y cuándo toca, en el
// dato ("Hoy" en verde o "Jue 10").
//   - P: "7 ejercicios" (o "· el jueves 10" si no es hoy) y el botón.
//   - M: los ejercicios en línea (dos líneas como mucho), el botón y, a su lado, lo que viene después.
//   - G: los ejercicios en filas con sus series (cuatro y "+N"), el botón y los dos siguientes.
//   - En curso (la sesión activa es de esa rutina): "Continuar" con contorno y el estado en verde.
//   - Sin nada planificado: "Nada planificado" y Planificar, que abre el Calendario en hoy.
// Si el próximo no es hoy, Empezar lo adelanta (lo hace el Dashboard: mueve el plan a hoy y empieza,
// con useStartSession, que pregunta antes si hay otra sesión en curso).
// Props: tamano, datos ({ hoy, lista, resumen }: los próximos y el resumen de la rutina del primero;
// undefined mientras carga), error, enCurso (minutos, o null), onEmpezar, onContinuar, onPlanificar.
export default function WidgetProximoEntrenamiento({ tamano, datos, error, enCurso, onEmpezar, onContinuar, onPlanificar, className = '' }) {
  const plan = datos?.lista[0];
  const resumen = datos?.resumen;
  const enMarcha = enCurso !== null && enCurso !== undefined;

  let cuerpo;
  if (error) cuerpo = <p className={styles.error}>No se ha podido cargar.</p>;
  else if (datos === undefined) cuerpo = <Cargando que="el próximo entrenamiento" />;
  else if (!plan) {
    cuerpo = (
      <>
        <p className={`${styles.pie} ${styles.pieRutina}`}>
          {tamano === 'P' ? 'Nada planificado' : 'Nada planificado. Elige qué entrenas y qué día en el Calendario.'}
        </p>
        <div className={styles.accionRutina}>
          <Button variant="outline" size="sm" onClick={onPlanificar}>
            Planificar
          </Button>
        </div>
      </>
    );
  } else if (!resumen) cuerpo = <p className={styles.mensaje}>Esta rutina ya no existe.</p>;
  else {
    const { ejercicios } = resumen;
    const esHoy = plan.fecha === datos.hoy;
    const boton = enMarcha ? (
      <Button variant="outline" size="sm" onClick={onContinuar}>
        Continuar
      </Button>
    ) : (
      <Button size="sm" onClick={onEmpezar} aria-label={esHoy ? `Empezar ${plan.nombre}` : `Empezar ${plan.nombre} hoy (estaba el ${diaConSemana(plan.fecha)})`}>
        <IconPlay />
        Empezar
      </Button>
    );
    const despues = textoDespues(datos.lista.slice(1, tamano === 'G' ? 3 : 2));
    cuerpo = (
      <>
        {tamano === 'P' && (
          <p className={`${styles.pie} ${styles.pieRutina}`}>
            {contar(ejercicios.length, 'ejercicio', 'ejercicios')}
            {esHoy ? '' : ` · el ${diaConSemana(plan.fecha)}`}
          </p>
        )}
        {tamano === 'M' && (
          <p className={`${styles.pie} ${styles.pieRutina} ${styles.dosLineas}`}>
            {contar(ejercicios.length, 'ejercicio', 'ejercicios')}: {ejercicios.map((ej) => ej.nombre).join(' · ')}
          </p>
        )}
        {tamano === 'G' && (
          <>
            <ul className={styles.lista}>
              {ejercicios.slice(0, EN_G).map((ej, i) => (
                <li key={`${ej.nombre}-${i}`} className={`${styles.fila} ${styles.filaRutina}`}>
                  <span className={styles.nombre}>{ej.nombre}</span>
                  <span className={styles.secundario}>{contar(ej.numSeries, 'serie', 'series')}</span>
                </li>
              ))}
            </ul>
            {ejercicios.length > EN_G && (
              <span className={styles.masEjercicios}>+{contar(ejercicios.length - EN_G, 'ejercicio', 'ejercicios')}</span>
            )}
          </>
        )}
        {/* En M, lo que viene después va al lado del botón; en G, debajo. */}
        <div className={`${styles.accionRutina} ${tamano === 'M' ? styles.accionConDespues : ''}`}>
          {boton}
          {tamano === 'M' && despues && <span className={styles.despues}>{despues}</span>}
        </div>
        {tamano === 'G' && despues && <span className={`${styles.despues} ${styles.despuesDebajo}`}>{despues}</span>}
      </>
    );
  }

  // El dato: "En curso · 24 min" o cuándo toca ("Hoy" en verde, "Jue 10").
  let dato = null;
  if (plan && resumen) {
    if (enMarcha) dato = <span className={styles.enCurso}>En curso · {enCurso} min</span>;
    else if (plan.fecha === datos.hoy) dato = <span className={styles.enCurso}>Hoy</span>;
    else dato = textoCuando(plan.fecha, datos.hoy);
  }
  return (
    <MarcoWidget
      etiqueta={plan && resumen ? plan.nombre : 'Próximo entrenamiento'}
      dato={dato}
      etiquetaAccesible={plan ? `Próximo entrenamiento: ${plan.nombre}` : 'Próximo entrenamiento'}
      className={className}
    >
      {cuerpo}
    </MarcoWidget>
  );
}
