import { useState } from 'react';
import { LIMITES_MUSCULOS, alternarMusculo, estadoMusculo, etiquetaCorta, mapaLleno, mismosMusculos, resumenMusculos } from '@compartido/musculos.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Una pastilla P/S: la letra dentro y el color de los chips (nunca solo el color). La usan el mapa y
// "Por qué estos músculos".
export function PastillaMusculo({ factor, children }) {
  const primario = factor === 1;
  return (
    <span className={`${styles.pastilla} ${primario ? styles.pastillaP : styles.pastillaS}`}>
      <span className={styles.pastillaLetra} aria-hidden="true">{primario ? 'P' : 'S'}</span>
      <span className={styles.oculto}>{primario ? 'Primario: ' : 'Secundario: '}</span>
      {children}
    </span>
  );
}

// El mapa en dos filas, Primarios y Secundarios (revisión del 2026-12-07). Pro y Lite.
function Mapa({ musculos, opciones }) {
  const { primarios, secundarios } = resumenMusculos(musculos, opciones);
  const fila = (titulo, nombres, factor) => (
    <div className={styles.mapaFila}>
      <span className={styles.mapaEtiqueta}>{titulo}</span>
      <div className={styles.pastillas}>
        {nombres.length === 0
          ? <span className={`${styles.pastilla} ${styles.pastillaVacia}`}>Ninguno</span>
          : nombres.map((n) => <PastillaMusculo key={n} factor={factor}>{n}</PastillaMusculo>)}
      </div>
    </div>
  );
  return (
    <div className={styles.mapa}>
      {fila('Primarios', primarios, 1)}
      {musculos.length > 0 && fila('Secundarios', secundarios, 0.5)}
    </div>
  );
}

const Contador = ({ musculos }) => (
  <span className={`${styles.contadorMusculos} ${mapaLleno(musculos) ? styles.tope : ''}`}>
    {musculos.length}/{LIMITES_MUSCULOS.totalMax}
  </span>
);

// Músculos (bloque 13b, D2; revisión del 2026-12-07). El mapa se lee en dos filas; en Pro, los
// chips por zona salen al tocar "Editar" (abiertos de entrada al crear: `editarDeEntrada`). El toque
// cíclico (sin marcar → P → S → sin marcar), con sus límites y avisos, es de compartido/musculos.js
// (el mismo en la app). Lite: solo el mapa, sin editar.
export default function SeccionMusculos({ musculos, opciones, onChange, musculosPreset, grupo, lite, editarDeEntrada = false }) {
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(editarDeEntrada);
  const delPreset = musculosPreset !== null && musculosPreset !== undefined;
  const cambiados = delPreset && !mismosMusculos(musculos, musculosPreset);

  if (lite) {
    return (
      <section className={styles.seccion} aria-labelledby="musculos-titulo">
        <div className={styles.cabSeccion}>
          <h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2>
          <Contador musculos={musculos} />
        </div>
        <Mapa musculos={musculos} opciones={opciones} />
        <p className={styles.ayuda}>{delPreset && !cambiados ? 'Los del preset. ' : ''}En Pro puedes cambiarlos y ver de qué movimiento salen.</p>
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
      <div className={styles.cabSeccion}>
        <h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2>
        <span className={styles.cabAcciones}>
          <Contador musculos={musculos} />
          {!editarDeEntrada && (
            <button
              type="button"
              className={`${styles.enlace} ${styles.enlaceVerde}`}
              aria-expanded={editando}
              aria-controls="musculos-editor"
              onClick={() => { setEditando((e) => !e); setAviso(''); }}
            >
              {editando ? 'Listo' : 'Editar'}
            </button>
          )}
        </span>
      </div>
      <Mapa musculos={musculos} opciones={opciones} />
      {/* Siempre en el DOM (vacío si no hay aviso): aria-live solo anuncia cambios en una región
          que ya existía. */}
      <p className={styles.avisoVivo} role="status" aria-live="polite">{aviso}</p>
      {musculos.length === 0 && (
        <p className={styles.notaVacia}>
          Sin músculos, sus series cuentan en su grupo muscular ({grupo}). Añádelos para ver el volumen por músculo.
        </p>
      )}
      {editando && (
        <div id="musculos-editor" className={styles.editor}>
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
        </div>
      )}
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
