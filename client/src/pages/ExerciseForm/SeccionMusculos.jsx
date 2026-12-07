import { useState } from 'react';
import Button from '@/components/Button/Button.jsx';
import { LIMITES_MUSCULOS, alternarMusculo, estadoMusculo, etiquetaCorta, mapaLleno, mismosMusculos } from '@compartido/musculos.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

const TEXTO_ESTADO = { primario: 'primario', secundario: 'secundario' };

// Un chip P/S: la letra dentro y nunca solo el color. Con onClick es un botón (el editor); sin él,
// un chip de solo lectura (el mapa).
function ChipMusculo({ label, estado, onClick, bloqueado }) {
  const clase = `${styles.chip} ${estado === 'primario' ? styles.chipP : ''} ${estado === 'secundario' ? styles.chipS : ''}`;
  const marca = <span className={styles.chipMarca} aria-hidden="true">{estado === 'primario' ? 'P' : estado === 'secundario' ? 'S' : ''}</span>;
  if (!onClick) {
    return <span className={`${clase} ${styles.chipFijo}`}>{marca}<span className={styles.oculto}>{TEXTO_ESTADO[estado]}: </span>{etiquetaCorta(label)}</span>;
  }
  return (
    <button
      type="button"
      className={clase}
      aria-label={`${label}: ${TEXTO_ESTADO[estado] ?? 'sin marcar'}`}
      // aria-disabled y no disabled: el toque tiene que llegar para mostrar el aviso.
      aria-disabled={bloqueado || undefined}
      onClick={onClick}
    >
      {marca}
      {etiquetaCorta(label)}
    </button>
  );
}

// El mapa: los propios chips P/S de los músculos marcados, en Primarios y Secundarios (v3.1: sin
// pastillas aparte que repitan lo mismo). Pro y Lite.
function Mapa({ musculos, opciones }) {
  const fila = (titulo, estado) => {
    const de = opciones.filter((o) => estadoMusculo(musculos, o.value) === estado);
    if (de.length === 0) return null;
    return (
      <div className={styles.mapaFila}>
        <h3 className={styles.metrica}>{titulo}</h3>
        <div className={styles.chips}>
          {de.map((o) => <ChipMusculo key={o.value} label={o.label} estado={estado} />)}
        </div>
      </div>
    );
  };
  return <div className={styles.mapa}>{fila('Primarios', 'primario')}{fila('Secundarios', 'secundario')}</div>;
}

const Contador = ({ musculos }) => (
  <span className={`${styles.contadorMusculos} ${mapaLleno(musculos) ? styles.tope : ''}`}>
    {musculos.length}/{LIMITES_MUSCULOS.totalMax}
  </span>
);

// Músculos (bloque 13b, D2; design system, tarjeta Ejercicio, v3.1). El mapa son los chips marcados;
// en Pro, "Editar" abre todos por zonas (abiertos de entrada al crear: `editarDeEntrada`). El toque
// cíclico (sin marcar → P → S → sin marcar), con sus límites y avisos, es de compartido/musculos.js
// (el mismo en la app). Lite: solo el mapa. De qué movimiento salen está en la Ficha ("Qué
// trabaja"): `conMovimiento` añade la línea que lo dice.
export default function SeccionMusculos({ musculos, opciones, onChange, musculosPreset, grupo, lite, editarDeEntrada = false, conMovimiento = false }) {
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(editarDeEntrada);
  const delPreset = musculosPreset !== null && musculosPreset !== undefined;
  const cambiados = delPreset && !mismosMusculos(musculos, musculosPreset);
  const vacio = musculos.length === 0 && (
    <p className={styles.nota}>
      Sin músculos, sus series cuentan en su grupo muscular ({grupo}). Añádelos para ver el volumen por músculo.
    </p>
  );

  if (lite) {
    return (
      <section className={`${styles.seccion} glassCard`} aria-labelledby="musculos-titulo">
        <div className={styles.cabSeccion}>
          <h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2>
          <Contador musculos={musculos} />
        </div>
        {vacio || <Mapa musculos={musculos} opciones={opciones} />}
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

  return (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="musculos-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="musculos-titulo" className={styles.tituloSeccion}>Músculos</h2>
        <span className={styles.cabAcciones}>
          <Contador musculos={musculos} />
          {!editarDeEntrada && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-expanded={editando}
              aria-controls="musculos-editor"
              onClick={() => { setEditando((e) => !e); setAviso(''); }}
            >
              {editando ? 'Listo' : 'Editar'}
            </Button>
          )}
        </span>
      </div>

      {editando ? (
        <div id="musculos-editor" className={styles.editor}>
          {zonas.map((zona) => (
            <div key={zona.nombre} className={styles.mapaFila}>
              <h3 className={styles.metrica}>{zona.nombre}</h3>
              <div className={styles.chips}>
                {zona.musculos.map((o) => {
                  const estado = estadoMusculo(musculos, o.value);
                  return (
                    <ChipMusculo
                      key={o.value}
                      label={o.label}
                      estado={estado}
                      bloqueado={lleno && !estado}
                      onClick={() => tocar(o.value)}
                    />
                  );
                })}
              </div>
            </div>
          ))}
          <p className={styles.ayuda}>
            Toca un músculo: P primario (cada serie cuenta 1); otra vez, S secundario (0,5); otra, lo quitas.
          </p>
        </div>
      ) : (
        vacio || <Mapa musculos={musculos} opciones={opciones} />
      )}

      {/* Siempre en el DOM (vacío si no hay aviso): aria-live solo anuncia cambios en una región
          que ya existía. */}
      <p className={styles.avisoVivo} role="status" aria-live="polite">{aviso}</p>
      {editando && vacio}

      {cambiados && (
        <div className={styles.filaEntre}>
          <span className={styles.ayuda}>Cambiados respecto al preset</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => { setAviso(''); onChange(musculosPreset); }}>
            Volver a los del preset
          </Button>
        </div>
      )}
      {conMovimiento && (
        <p className={styles.ayuda}>De qué movimiento salen los del preset: en la Ficha, «Qué trabaja».</p>
      )}
    </section>
  );
}
