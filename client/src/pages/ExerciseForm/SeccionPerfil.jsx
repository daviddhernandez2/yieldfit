import { CURVA_PERFIL, VIEWBOX_CURVA } from '@compartido/curvasPerfil.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Perfil de resistencia" (bloque 13b, D11; design system, tarjeta Ejercicio, v3.1): solo en Pro y
// con la preferencia activa. Una lista de opciones de 72 px (dos columnas en escritorio): la curva
// en su recuadro, el nombre y lo que significa, y un círculo de radio. Es un grupo de radios, pero
// tocar la elegida la quita: "sin clasificar", que se guarda como null (DECISIONS 0072). Por eso son
// botones con role="radio" y no <input type="radio">, que no se pueden desmarcar.
// Las opciones y sus textos vienen del servidor (OPCIONES_PERFIL_RESISTENCIA); el nombre corto es
// el propio valor ("alargado" → "Alargado").
const nombre = (valor) => valor.charAt(0).toUpperCase() + valor.slice(1);

export default function SeccionPerfil({ valor, opciones, onChange }) {
  return (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="perfil-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="perfil-titulo" className={styles.tituloSeccion}>Perfil de resistencia</h2>
        {!valor && <span className={styles.ayuda}>sin clasificar</span>}
      </div>
      <div className={styles.perfiles} role="radiogroup" aria-labelledby="perfil-titulo">
        {opciones.map((o) => {
          const elegido = valor === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={elegido}
              className={`${styles.perfil} ${elegido ? styles.perfilElegido : ''}`}
              title={o.ayuda}
              onClick={() => onChange(elegido ? null : o.value)}
            >
              <span className={styles.curvaCaja} aria-hidden="true">
                <svg viewBox={VIEWBOX_CURVA} className={styles.curva}><path d={CURVA_PERFIL[o.value]} /></svg>
              </span>
              <span className={styles.perfilTexto}>
                <b>{nombre(o.value)}</b>
                <span>{o.label}</span>
              </span>
              <span className={styles.radio} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <p className={styles.ayuda}>Opcional. Toca el elegido otra vez para dejarlo sin clasificar. Describe al músculo primario.</p>
    </section>
  );
}
