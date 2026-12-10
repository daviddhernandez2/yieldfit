import { useState } from 'react';
import Esqueleto, { ZonaCarga } from '@/components/Esqueleto/Esqueleto.jsx';
import Hoja from '@/components/Hoja/Hoja.jsx';
import useEscritorio from '@/hooks/useEscritorio.js';
import {
  cambioTonelaje,
  formatKgTonelaje,
  resumenTonelajeEjercicio,
  sentidoTonelaje,
  textoAccesibleTonelaje,
  textoCambioTonelaje,
  textoFechasRango,
  textoFrenteAnterior,
  textoLunes,
} from '@compartido/volumen.js';
import styles from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// La tarjeta "Tonelaje por ejercicio" de la sección Volumen (bloque 13h, tarjeta Tonelaje del design
// system). El total del periodo con su cambio frente al periodo anterior del mismo largo, una fila
// por ejercicio con su cambio y, al tocarla, una hoja (diálogo en escritorio) con sus kg por semana.
// El cálculo lo hace el servidor (utils/volumen.js → calcularTonelaje); los textos y el %,
// compartido/volumen.js (los mismos que en la app).
// Props: filas (datos.tonelaje), total (datos.tonelajeTotal: { kg, anterior, semanas: [lunes] }),
// periodo (datos.periodo) y error. Sin datos todavía, el esqueleto.

const VISIBLES = 5;

// El cambio en su pastilla: verde si sube, rojo tonal si baja, gris si igual o nuevo (David).
function Cambio({ cambio }) {
  const sentido = sentidoTonelaje(cambio);
  return <span className={`${styles.cambioTonelaje} ${styles[`cambio_${sentido}`]}`}>{textoCambioTonelaje(cambio)}</span>;
}

export default function Tonelaje({ filas, total, periodo, error }) {
  const [todos, setTodos] = useState(false);
  // El ejercicio abierto en la hoja (su id): se busca en las filas de cada respuesta, así que al
  // cambiar de periodo la hoja enseña los datos nuevos o se cierra si ya no está.
  const [abierto, setAbierto] = useState(null);
  const visibles = filas && (todos ? filas : filas.slice(0, VISIBLES));
  const semanas = periodo?.semanas ?? 1;
  const fila = abierto && filas?.find((f) => f.exerciseId === abierto);

  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-tonelaje">
      <div className={styles.cabecera}>
        <h2 id="volumen-tonelaje" className={styles.etiqueta}>Tonelaje por ejercicio</h2>
        {periodo && <span className={styles.dato}>{textoFechasRango(periodo.inicio, periodo.fin)}</span>}
      </div>
      {error && <p className={styles.error}>No se ha podido cargar el tonelaje.</p>}
      {!error && !filas && (
        <ZonaCarga etiqueta="Cargando el tonelaje">
          <Esqueleto alto="64px" />
          {Array.from({ length: 4 }, (_, i) => (
            <Esqueleto key={i} alto="32px" />
          ))}
        </ZonaCarga>
      )}
      {filas && filas.length === 0 && <p className={styles.vacio}>Sin series en este periodo.</p>}
      {visibles && visibles.length > 0 && (
        <>
          {total && (
            <div className={styles.totalTonelaje}>
              <p className={styles.cifraTonelaje}>
                {formatKgTonelaje(total.kg)}
                <small>kg movidos</small>
              </p>
              <p className={styles.frenteTonelaje}>
                {total.anterior > 0 && <Cambio cambio={cambioTonelaje(total.kg, total.anterior)} />}
                {textoFrenteAnterior(total.anterior, semanas)}
              </p>
            </div>
          )}
          <div className={styles.columnasTonelaje} aria-hidden="true">
            <span>Ejercicio</span>
            <span>kg</span>
            <span>cambio</span>
          </div>
          <ul className={styles.tonelaje}>
            {visibles.map((f) => (
              <li key={f.exerciseId}>
                <button type="button" className={styles.filaTonelaje} onClick={() => setAbierto(f.exerciseId)} aria-label={textoAccesibleTonelaje(f, semanas)}>
                  <span className={styles.tonelajeNombre}>{f.nombre}</span>
                  <span className={styles.kg}>
                    {formatKgTonelaje(f.kg)} <small>kg</small>
                  </span>
                  <span className={styles.celdaCambio}>
                    <Cambio cambio={cambioTonelaje(f.kg, f.anterior)} />
                  </span>
                  <span className={styles.barraTonelaje} aria-hidden="true">
                    <i style={{ width: `${(f.kg / filas[0].kg) * 100}%` }} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {filas && filas.length > VISIBLES && (
        <button type="button" className={styles.verMas} onClick={() => setTodos((t) => !t)}>
          {todos ? 'Ver menos' : `Ver los ${filas.length} ejercicios`}
        </button>
      )}
      {fila && total?.semanas && <HojaEjercicio fila={fila} lunes={total.semanas} periodo={periodo} onCerrar={() => setAbierto(null)} />}
    </section>
  );
}

// La hoja de un ejercicio: sus kg por semana del periodo (verde) y del anterior con el que se compara
// (verde oscuro), y tres datos. Las semanas en que no se hizo, una raya gris.
function HojaEjercicio({ fila, lunes, periodo, onCerrar }) {
  const escritorio = useEscritorio();
  const semanas = periodo.semanas;
  const porSemana = fila.semanas;
  const max = Math.max(...porSemana, 1);
  const primeraDelPeriodo = porSemana.length - semanas;
  const { media, mejor, lunesMejor } = resumenTonelajeEjercicio(fila, semanas, lunes);
  const cambio = cambioTonelaje(fila.kg, fila.anterior);
  return (
    <Hoja
      titulo={fila.nombre}
      subtitulo={`kg por semana · ${porSemana.length} semanas hasta el ${textoLunes(periodo.fin)}`}
      onCerrar={onCerrar}
      centrada={escritorio}
    >
      <div
        className={`${styles.barras} ${styles.barrasTonelaje} ${porSemana.length > 52 ? styles.barrasFinas : porSemana.length > 12 ? styles.barrasMedias : ''}`}
        role="img"
        aria-label={`${fila.nombre}: kg por semana en ${porSemana.length} semanas: ${porSemana.map(formatKgTonelaje).join(', ')}`}
      >
        {porSemana.map((kg, i) => (
          <span
            key={lunes[i] ?? i}
            className={`${styles.columnaBarra} ${kg === 0 ? styles.columnaCero : i >= primeraDelPeriodo ? styles.columnaActual : ''}`}
          >
            <i style={{ height: `${(kg / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className={styles.fechasBarras}>
        <span>{lunes[0] && textoLunes(lunes[0])}</span>
        <span>{lunes.at(-1) && textoLunes(lunes.at(-1))}</span>
      </div>
      <div className={styles.leyendaTonelaje}>
        <span>
          <i className={styles.muestraPeriodo} />
          El periodo
        </span>
        <span>
          <i className={styles.muestraAntes} />
          Antes
        </span>
      </div>
      <div className={styles.datosTonelaje}>
        <div>
          <small>El periodo</small>
          <b>{formatKgTonelaje(fila.kg)}</b>
          <span>{cambio === null ? 'nuevo' : `${textoCambioTonelaje(cambio)} frente al anterior`}</span>
        </div>
        <div>
          <small>Media</small>
          <b>{formatKgTonelaje(media)}</b>
          <span>kg por semana</span>
        </div>
        <div>
          <small>Mejor semana</small>
          <b>{formatKgTonelaje(mejor)}</b>
          <span>{lunesMejor ? `la del ${textoLunes(lunesMejor)}` : '—'}</span>
        </div>
      </div>
      <p className={styles.pieTonelaje}>
        Peso × repeticiones, sin calentamientos. Dos mancuernas de 30 kg cuentan 60; en dominadas y fondos se suma tu peso corporal.
      </p>
    </Hoja>
  );
}
