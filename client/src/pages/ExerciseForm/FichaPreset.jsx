import { useState } from 'react';
import Icono from '@/components/Icono/Icono.jsx';
import { CURVA_PERFIL, VIEWBOX_CURVA } from '@compartido/curvasPerfil.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Cómo se hace" (bloque 13b, D12; revisión del 2026-12-07): la ficha del preset, de solo lectura.
// La escribe Yield Fit y llega en el detalle del ejercicio (GET /api/exercises/:id); aquí solo se
// pinta, con jerarquía: la variante en un recuadro, la técnica en pasos numerados, los errores con
// una ✕ y el perfil con su curva.
//   - Lite: variante y técnica. Pro: también errores, perfil y referencias.
//   - Sin "Ver menos": la pestaña Ficha ya la separa del resto.
//   - Se oculta sola si el tipo ya no es el del preset (la ficha describe otra cosa), con
//     "Mostrar" para verla igualmente. "Ocultar ficha" a mano es `fichaOculta`, un campo del
//     ejercicio: se guarda con el resto del formulario.
//   - perfilPreset: el perfil del preset, el que explica `ficha.perfil` (no el del ejercicio, que
//     el usuario puede haber cambiado: la curva contradiría el texto).
const nombre = (valor) => valor.charAt(0).toUpperCase() + valor.slice(1);

export default function FichaPreset({ ficha, lite, oculta, tipoDistinto, tipoPreset, tipoActual, perfilPreset, onOcultar }) {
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

      <div className={styles.variante}>
        <h3 className={styles.micro}>Variante que asume</h3>
        <p>{ficha.variante}</p>
      </div>

      <div>
        <h3 className={styles.micro}>Técnica clave</h3>
        <ol className={styles.pasos}>
          {ficha.tecnica.map((t, i) => (
            <li key={t}><span className={styles.paso} aria-hidden="true">{i + 1}</span><span>{t}</span></li>
          ))}
        </ol>
      </div>

      {!lite && (
        <>
          <div>
            <h3 className={styles.micro}>Errores comunes</h3>
            <ul className={styles.pasos}>
              {ficha.errores.map((t) => (
                <li key={t}><span className={styles.error} aria-hidden="true"><Icono nombre="cerrar" tam={12} /></span><span>{t}</span></li>
              ))}
            </ul>
          </div>
          {ficha.perfil && (
            <div>
              <h3 className={styles.micro}>Perfil de resistencia</h3>
              <div className={styles.perfilFicha}>
                {perfilPreset && (
                  <svg viewBox={VIEWBOX_CURVA} aria-hidden="true"><path d={CURVA_PERFIL[perfilPreset]} /></svg>
                )}
                <div>
                  {perfilPreset && <b>{nombre(perfilPreset)}</b>}
                  <p>{ficha.perfil}</p>
                </div>
              </div>
            </div>
          )}
          {ficha.referencias?.length > 0 && (
            <div>
              <h3 className={styles.micro}>Referencias</h3>
              <ul className={styles.referencias}>{ficha.referencias.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          )}
          <div className={styles.pieDerecha}>
            <button type="button" className={styles.enlace} onClick={() => onOcultar(true)}>Ocultar ficha</button>
          </div>
        </>
      )}
    </section>
  );
}
