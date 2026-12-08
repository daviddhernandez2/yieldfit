import { useEffect, useState } from 'react';
import { proximosPlanificados } from '@/api/planificados.js';
import { getTrainedDays } from '@/api/sessions.js';
import Button from '@/components/Button/Button.jsx';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import { claveDia } from '@compartido/calendario.js';
import { diaCorto, proximos } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import styles from '@/pages/History/Proximos.module.css';

// Cuántos se enseñan. Se piden uno más por si el de hoy ya está hecho (proximos lo quita).
const CUANTOS = 4;

const IconPlay = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l12.5-7.5z" />
  </svg>
);

// Lo próximo planificado (bloque 8c, tarjeta Calendario). El de hoy lleva Empezar; tocar cualquiera
// abre su día en el calendario. Lo ya hecho hoy no sale (compartido/planificador.js → proximos).
// En el móvil, encima del calendario y cada fila en su tarjeta; en escritorio (enTarjeta), en la
// columna derecha, como una tarjeta de widget con las filas dentro (propuesta C).
//
// Props: version (cambia cuando cambian los planes: se vuelven a pedir), onEmpezar(plan),
// onAbrir(dia) y enTarjeta.
export default function Proximos({ version = 0, onEmpezar, onAbrir, enTarjeta = false }) {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const hoy = claveDia(new Date());

  useEffect(() => {
    let montado = true;
    // Las sesiones de hoy, para saber si el plan de hoy ya está hecho. Los límites del día son los
    // de la zona del navegador, como en el calendario.
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + 1);
    Promise.all([
      proximosPlanificados(hoy, CUANTOS + 1),
      getTrainedDays({ desde: inicio.toISOString(), hasta: fin.toISOString() }),
    ])
      .then(([planes, dias]) => {
        if (!montado) return;
        const sesionesPorDia = Object.fromEntries(dias.data.dias.map((d) => [d.dia, d.sesiones]));
        setLista(proximos(planes.data.planificados, sesionesPorDia, hoy, CUANTOS));
        setError('');
      })
      .catch(() => montado && setError('No se han podido cargar los próximos entrenamientos.'));
    return () => {
      montado = false;
    };
  }, [hoy, version]);

  return (
    <section
      className={enTarjeta ? `${styles.proximos} ${styles.enTarjeta} glassCard` : styles.proximos}
      aria-labelledby="titulo-proximos"
    >
      <h2 id="titulo-proximos" className={enTarjeta ? styles.etiqueta : styles.titulo}>
        Próximos
      </h2>
      {error && <p className={styles.error}>{error}</p>}
      {!error && lista === null && (
        <ZonaCarga etiqueta="Cargando lo planificado" className={styles.lista}>
          {[0, 1].map((i) => (
            <div key={i} className={`${styles.fila} ${enTarjeta ? '' : 'glassCard'}`}>
              <Esqueleto ancho="36px" alto="36px" />
              <Esqueleto ancho="50%" alto="1rem" />
            </div>
          ))}
        </ZonaCarga>
      )}
      {lista?.length === 0 && (
        <p className={styles.vacio}>Nada planificado. Toca un día del calendario para planificarlo.</p>
      )}
      {lista?.length > 0 && (
        <ul className={styles.lista}>
          {lista.map((plan) => {
            const { semana, numero } = diaCorto(plan.fecha);
            const esHoy = plan.fecha === hoy;
            return (
              <li key={plan._id} className={`${styles.fila} ${enTarjeta ? '' : 'glassCard'} ${esHoy ? styles.hoy : ''}`}>
                <button type="button" className={styles.abrir} onClick={() => onAbrir(plan.fecha)}>
                  <span className={styles.fecha}>
                    <span className={styles.semana}>{esHoy ? 'Hoy' : semana}</span>
                    <span className={styles.numero}>{numero}</span>
                  </span>
                  <span className={styles.texto}>
                    <span className={styles.nombre}>{plan.nombre}</span>
                    <span className={styles.dato}>{contar(plan.numEjercicios, 'ejercicio', 'ejercicios')}</span>
                  </span>
                </button>
                {esHoy && (
                  <Button size="sm" onClick={() => onEmpezar(plan)} aria-label={`Empezar ${plan.nombre}`}>
                    <IconPlay />
                    Empezar
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
