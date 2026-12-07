import { useState } from 'react';
import { LIMITES_MUSCULOS, alternarMusculo, estadoMusculo, etiquetaCorta, mapaLleno, mismosMusculos, resumenMusculos } from '@compartido/musculos.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Línea de resumen: "P Pecho · S Deltoides anterior, Tríceps" y el contador "3/5". La usan Pro
// (encima de los chips) y Lite (sola).
function Resumen({ musculos, opciones }) {
  const { primarios, secundarios } = resumenMusculos(musculos, opciones);
  const n = musculos.length;
  return (
    <div className={styles.resumen}>
      <span>
        {n === 0 ? (
          <span className={styles.textoApagado}>Sin músculos</span>
        ) : (
          <>
            <b className={styles.letra}>P</b> {primarios.join(', ') || '—'}
            {secundarios.length > 0 && <> · <b className={styles.letra}>S</b> {secundarios.join(', ')}</>}
          </>
        )}
      </span>
      <span className={`${styles.contadorMusculos} ${mapaLleno(musculos) ? styles.tope : ''}`}>
        {n}/{LIMITES_MUSCULOS.totalMax}
      </span>
    </div>
  );
}

// Músculos (bloque 13b, D2). Pro: chips por zona con toque cíclico (sin marcar → P → S → sin
// marcar); la lógica, con sus límites y avisos, es de compartido/musculos.js (la misma en la app).
// Lite: solo el resumen, sin editar.
export default function SeccionMusculos({ musculos, opciones, onChange, musculosPreset, grupo, lite }) {
  const [aviso, setAviso] = useState('');
  const delPreset = musculosPreset !== null && musculosPreset !== undefined;
  const cambiados = delPreset && !mismosMusculos(musculos, musculosPreset);

  if (lite) {
    return (
      <section className={styles.seccion} aria-labelledby="musculos-titulo">
        <div className={styles.cabSeccion}><h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2></div>
        <Resumen musculos={musculos} opciones={opciones} />
        <p className={styles.ayuda}>{delPreset && !cambiados ? 'Los del preset. ' : ''}En Pro puedes cambiarlos.</p>
      </section>
    );
  }

  const tocar = (musculo) => {
    const r = alternarMusculo(musculos, musculo);
    setAviso(r.aviso ?? '');
    if (!r.aviso) onChange(r.musculos);
  };

  // Los chips por zona, en el orden de la lista del servidor.
  const zonas = [];
  for (const o of opciones) {
    const zona = zonas.find((z) => z.nombre === o.zona);
    if (zona) zona.musculos.push(o);
    else zonas.push({ nombre: o.zona, musculos: [o] });
  }
  const lleno = mapaLleno(musculos);
  const TEXTO_ESTADO = { primario: 'primario', secundario: 'secundario' };

  return (
    <section className={styles.seccion} aria-labelledby="musculos-titulo">
      <div className={styles.cabSeccion}><h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2></div>
      <Resumen musculos={musculos} opciones={opciones} />
      {/* Siempre en el DOM (vacío si no hay aviso): aria-live solo anuncia cambios en una región
          que ya existía. */}
      <p className={styles.avisoVivo} role="status" aria-live="polite">{aviso}</p>
      {musculos.length === 0 && (
        <p className={styles.notaVacia}>
          Sin músculos, sus series cuentan en su grupo muscular ({grupo}). Añádelos para ver el volumen por músculo.
        </p>
      )}
      {zonas.map((zona) => (
        <div key={zona.nombre}>
          <h3 className={styles.micro}>{zona.nombre}</h3>
          <div className={styles.chips}>
            {zona.musculos.map((o) => {
              const estado = estadoMusculo(musculos, o.value);
              const bloqueado = lleno && !estado;
              return (
                <button
                  key={o.value}
                  type="button"
                  className={`${styles.chip} ${estado === 'primario' ? styles.chipP : ''} ${estado === 'secundario' ? styles.chipS : ''}`}
                  aria-label={`${o.label}: ${TEXTO_ESTADO[estado] ?? 'sin marcar'}`}
                  // aria-disabled y no disabled: el toque tiene que llegar para mostrar el aviso.
                  aria-disabled={bloqueado || undefined}
                  onClick={() => tocar(o.value)}
                >
                  <span className={styles.chipMarca} aria-hidden="true">{estado === 'primario' ? 'P' : estado === 'secundario' ? 'S' : ''}</span>
                  {etiquetaCorta(o.label)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className={styles.ayuda}>
        Toca un músculo: <b className={styles.letra}>P</b> primario (cada serie cuenta 1); otra vez, <b className={styles.letra}>S</b> secundario (cuenta 0,5); otra, lo quitas.
      </p>
      {cambiados && (
        <div className={styles.pie}>
          <span className={styles.textoApagado}>Cambiados respecto al preset</span>
          <button type="button" className={`${styles.enlace} ${styles.enlaceVerde}`} onClick={() => { setAviso(''); onChange(musculosPreset); }}>
            Volver a los del preset
          </button>
        </div>
      )}
    </section>
  );
}
