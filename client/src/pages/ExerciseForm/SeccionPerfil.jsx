import { CURVA_PERFIL, VIEWBOX_CURVA } from '@compartido/curvasPerfil.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Perfil de resistencia" (bloque 13b, D11): solo en Pro y con la preferencia activa. Cuatro
// opciones con su curva (2 × 2 en el móvil, 4 en fila en escritorio). Tocar la elegida la quita:
// "sin clasificar", que se guarda como null (DECISIONS 0072). Las opciones y sus textos vienen del
// servidor (OPCIONES_PERFIL_RESISTENCIA); el nombre corto es el propio valor ("alargado" → "Alargado").
const nombre = (valor) => valor.charAt(0).toUpperCase() + valor.slice(1);

export default function SeccionPerfil({ valor, opciones, onChange }) {
  return (
    <section className={styles.seccion} aria-labelledby="perfil-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="perfil-titulo" className={styles.tituloSeccion}>Perfil de resistencia</h2>
        {!valor && <span className={styles.dato}>sin clasificar</span>}
      </div>
      <div className={styles.perfiles}>
        {opciones.map((o) => {
          const elegido = valor === o.value;
          return (
            <button
              key={o.value}
              type="button"
              className={`${styles.perfil} ${elegido ? styles.perfilElegido : ''}`}
              aria-pressed={elegido}
              title={o.ayuda}
              onClick={() => onChange(elegido ? null : o.value)}
            >
              <svg viewBox={VIEWBOX_CURVA} aria-hidden="true" className={styles.curva}>
                <path d={CURVA_PERFIL[o.value]} />
              </svg>
              <b>{nombre(o.value)}</b>
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.ayuda}>Opcional. Toca el elegido otra vez para dejarlo sin clasificar. Describe al músculo primario.</p>
    </section>
  );
}
