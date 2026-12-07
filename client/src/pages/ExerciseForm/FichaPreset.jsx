import { useState } from 'react';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Cómo se hace" (bloque 13b, D12): la ficha del preset, de solo lectura. La escribe Yield Fit y
// llega en el detalle del ejercicio (GET /api/exercises/:id); aquí solo se pinta.
//   - Lite: variante y técnica. Pro: también errores, perfil y referencias.
//   - "Ver menos" la pliega a la variante (estado de la pantalla, no se guarda).
//   - Se oculta sola si el tipo ya no es el del preset (la ficha describe otra cosa), con
//     "Mostrar" para verla igualmente. "Ocultar ficha" a mano es `fichaOculta`, un campo del
//     ejercicio: se guarda con el resto del formulario.
export default function FichaPreset({ ficha, lite, oculta, tipoDistinto, tipoPreset, tipoActual, onOcultar }) {
  const [plegada, setPlegada] = useState(false);
  const [verAunAsi, setVerAunAsi] = useState(false);

  if ((tipoDistinto && !verAunAsi) || oculta) {
    const motivo = tipoDistinto && !verAunAsi
      ? `La ficha es de la versión de «${tipoPreset}» y este ejercicio ahora es de «${tipoActual}».`
      : 'Ficha oculta. Vuelve a mostrarla cuando quieras.';
    const mostrar = () => (tipoDistinto && !verAunAsi ? setVerAunAsi(true) : onOcultar(false));
    return (
      <section className={styles.seccion} aria-labelledby="ficha-titulo">
        <div className={styles.cabSeccion}>
          <h2 id="ficha-titulo" className={styles.tituloSeccion}>Cómo se hace</h2>
          <button type="button" className={`${styles.enlace} ${styles.enlaceVerde}`} onClick={mostrar}>Mostrar</button>
        </div>
        <p className={styles.ayuda}>{motivo}</p>
      </section>
    );
  }

  return (
    <section className={styles.seccion} aria-labelledby="ficha-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="ficha-titulo" className={styles.tituloSeccion}>Cómo se hace</h2>
        <span className={styles.dato}>ficha de Yield Fit</span>
      </div>
      <div className={styles.ficha}>
        <h3 className={styles.micro}>Variante</h3>
        <p>{ficha.variante}</p>
        {!plegada && (
          <>
            <h3 className={styles.micro}>Técnica clave</h3>
            <ul>{ficha.tecnica.map((t) => <li key={t}>{t}</li>)}</ul>
            {!lite && (
              <>
                <h3 className={styles.micro}>Errores comunes</h3>
                <ul>{ficha.errores.map((t) => <li key={t}>{t}</li>)}</ul>
                {ficha.perfil && (
                  <>
                    <h3 className={styles.micro}>Perfil de resistencia</h3>
                    <p>{ficha.perfil}</p>
                  </>
                )}
                {ficha.referencias?.length > 0 && (
                  <>
                    <h3 className={styles.micro}>Referencias</h3>
                    <ul className={styles.referencias}>{ficha.referencias.map((r) => <li key={r}>{r}</li>)}</ul>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
      <div className={styles.pie}>
        <button type="button" className={styles.enlace} onClick={() => setPlegada((p) => !p)} aria-expanded={!plegada}>
          {plegada ? 'Ver más' : 'Ver menos'}
        </button>
        <button type="button" className={styles.enlace} onClick={() => onOcultar(true)}>Ocultar ficha</button>
      </div>
    </section>
  );
}
