import { explicarMusculos } from '@compartido/acciones.js';
import { etiquetaCorta, mismosMusculos } from '@compartido/musculos.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Qué trabaja" (13b; design system, tarjeta Ejercicio, v3.1): los músculos del preset por acciones
// articulares (D2: la abducción del hombro da el deltoides lateral…). En la Ficha, solo en Pro y en
// ejercicios con preset. Una fila por acción: su nombre, su papel y su plano, y los músculos que da
// con su letra P/S. Es lectura: sin pastillas ni verde.
//
// El servidor manda los ids (preset.acciones); qué da cada acción lo calcula explicarMusculos, de
// compartido/, con las mismas reglas que el mapa: lo que se lee aquí nunca lo contradice (lo vigila
// server/utils/fichaEjercicio.test.js en los 59 presets).
//   - musculos / musculosPreset: si el usuario ha cambiado el mapa, una nota dice que esto es lo
//     del preset, como referencia.
//   - opciones: OPCIONES_MUSCULO del servidor, para los nombres.
export default function QueTrabaja({ acciones, musculos, musculosPreset, opciones }) {
  const { acciones: lista, quitados, excepciones } = explicarMusculos(acciones);
  const nombre = new Map(opciones.map((o) => [o.value, etiquetaCorta(o.label)]));
  const de = (musculo) => nombre.get(musculo) ?? musculo;
  const cambiados = !mismosMusculos(musculos, musculosPreset);

  return (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="trabaja-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="trabaja-titulo" className={styles.tituloSeccion}>Qué trabaja</h2>
        <span className={styles.ayuda}>por acciones articulares</span>
      </div>
      <ol className={styles.acciones}>
        {lista.map((a) => (
          <li key={a.id}>
            <b className={styles.accionNombre}>{a.nombre}</b>
            <span className={styles.accionMeta}>
              {a.rol === 'principal' ? 'Principal' : 'Secundaria'} · plano {a.plano}
            </span>
            {a.da.length > 0 ? (
              <span className={styles.accionMusculos}>
                {a.da.map((m) => (
                  <span key={m.musculo}>
                    <i aria-hidden="true">{m.factor === 1 ? 'P' : 'S'}</i>
                    <span className={styles.oculto}>{m.factor === 1 ? 'Primario: ' : 'Secundario: '}</span>
                    {de(m.musculo)}
                  </span>
                ))}
              </span>
            ) : (
              // Motor null (manguito rotador, iliopsoas) y sin asistentes que cuenten.
              <span className={styles.accionMeta}>La hacen músculos que la app no cuenta por separado.</span>
            )}
          </li>
        ))}
      </ol>
      {quitados.map((m) => (
        <p key={m} className={styles.ayuda}>
          Fuera del mapa, {de(m)}: se acorta en una articulación mientras se alarga en la otra, así que
          apenas cambia de longitud.
        </p>
      ))}
      {excepciones.map((e) => (
        <p key={e.musculo} className={styles.ayuda}>
          {de(e.musculo)}: {e.factor === 1 ? 'primario' : 'secundario'} por un estudio ({e.ref}).
        </p>
      ))}
      <p className={styles.ayuda}>
        El primario es el motor de las acciones principales; los secundarios, sus ayudantes y el motor
        de las secundarias. Lo que solo sujeta no cuenta.
      </p>
      {cambiados && (
        <p className={styles.nota}>Has cambiado los músculos: esto es lo que da el movimiento del preset, como referencia.</p>
      )}
    </section>
  );
}
