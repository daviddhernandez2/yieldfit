import { explicarMusculos } from '@compartido/acciones.js';
import { etiquetaCorta, mismosMusculos } from '@compartido/musculos.js';
import { PastillaMusculo } from '@/pages/ExerciseForm/SeccionMusculos.jsx';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Por qué estos músculos" (13b, revisión del 2026-12-07): de qué acciones articulares del preset
// sale su mapa (D2: la abducción del hombro da el deltoides lateral…). Solo en Pro y en ejercicios
// con preset. El servidor manda los ids (preset.acciones); qué da cada acción lo calcula
// explicarMusculos, de compartido/, con las mismas reglas que el mapa: lo que se lee aquí nunca lo
// contradice (lo vigila server/utils/fichaEjercicio.test.js en los 59 presets).
//   - acciones: { principales, secundarias, excepciones } del preset.
//   - musculos / musculosPreset: si el usuario ha cambiado el mapa, una nota dice que esto es el
//     del preset, como referencia.
//   - opciones: OPCIONES_MUSCULO del servidor, para los nombres.
const PLANO = (plano) => plano.charAt(0).toUpperCase() + plano.slice(1);

export default function PorQueMusculos({ acciones, musculos, musculosPreset, opciones }) {
  const { acciones: lista, quitados, excepciones } = explicarMusculos(acciones);
  const nombre = new Map(opciones.map((o) => [o.value, etiquetaCorta(o.label)]));
  const de = (musculo) => nombre.get(musculo) ?? musculo;
  const cambiados = !mismosMusculos(musculos, musculosPreset);

  return (
    <section className={styles.seccion} aria-labelledby="porque-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="porque-titulo" className={styles.tituloSeccion}>Por qué estos músculos</h2>
        <span className={styles.dato}>movimiento del preset</span>
      </div>
      <ol className={styles.acciones}>
        {lista.map((a) => (
          <li key={a.id}>
            <div className={styles.accionCab}>
              <span className={`${styles.rol} ${a.rol === 'principal' ? styles.rolPrincipal : ''}`}>
                {a.rol === 'principal' ? 'Principal' : 'Secundaria'}
              </span>
              <span className={styles.plano}>{PLANO(a.plano)}</span>
            </div>
            <b className={styles.accionNombre}>{a.nombre}</b>
            {a.da.length > 0 ? (
              <div className={styles.accionDa}>
                da {a.da.map((m) => <PastillaMusculo key={m.musculo} factor={m.factor}>{de(m.musculo)}</PastillaMusculo>)}
              </div>
            ) : (
              // Motor null (manguito rotador, iliopsoas) y sin asistentes que cuenten.
              <p className={styles.ayuda}>La hacen músculos que la app no cuenta por separado.</p>
            )}
          </li>
        ))}
      </ol>
      {quitados.map((m) => (
        <p key={m} className={styles.ayuda}>
          Fuera del mapa, <b>{de(m)}</b>: se acorta en una articulación mientras se alarga en la otra,
          así que apenas cambia de longitud.
        </p>
      ))}
      {excepciones.map((e) => (
        <p key={e.musculo} className={styles.ayuda}>
          <b>{de(e.musculo)}</b>: {e.factor === 1 ? 'primario' : 'secundario'} por un estudio ({e.ref}).
        </p>
      ))}
      <p className={styles.ayuda}>
        El primario es el motor de las acciones principales; los secundarios, sus ayudantes y el motor
        de las secundarias. Lo que solo sujeta no cuenta.
      </p>
      {cambiados && (
        <p className={styles.notaVacia}>Has cambiado los músculos: esto es lo que da el movimiento del preset, como referencia.</p>
      )}
    </section>
  );
}
