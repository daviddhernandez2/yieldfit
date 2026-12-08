import { useState } from 'react';
import Button from '@/components/Button/Button.jsx';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// "Cómo se hace" (bloque 13b, D12; design system, tarjeta Ejercicio, v3.1): la ficha del preset, de
// solo lectura. La escribe Yield Fit y llega en el detalle del ejercicio (GET /api/exercises/:id).
// Se pinta como texto, sin recuadros ni colores de más: la variante como párrafo, la técnica
// numerada en gris, los errores con un guion (el rojo es para errores de la app, no para "errores
// comunes") y el porqué del perfil del preset.
//   - Lite: variante y técnica. Pro: también errores, perfil, referencias y "Ocultar ficha".
//   - Se oculta sola si el tipo ya no es el del preset (la ficha describe otra cosa), con
//     "Mostrar" para verla igualmente. "Ocultar ficha" a mano es `fichaOculta`, un campo del
//     ejercicio: se guarda con el resto del formulario.
//   - perfilPreset: el perfil del preset, el que explica `ficha.perfil` (no el del ejercicio, que
//     el usuario puede haber cambiado).
export default function FichaPreset({ ficha, lite, oculta, tipoDistinto, tipoPreset, tipoActual, perfilPreset, onOcultar }) {
  const [verAunAsi, setVerAunAsi] = useState(false);

  if ((tipoDistinto && !verAunAsi) || oculta) {
    const motivo = tipoDistinto && !verAunAsi
      ? `La ficha es de la versión de «${tipoPreset}» y este ejercicio ahora es de «${tipoActual}».`
      : 'Ficha oculta. Vuelve a mostrarla cuando quieras.';
    const mostrar = () => (tipoDistinto && !verAunAsi ? setVerAunAsi(true) : onOcultar(false));
    return (
      <section className={`${styles.seccion} glassCard`} aria-labelledby="ficha-titulo">
        <div className={styles.cabSeccion}>
          <h2 id="ficha-titulo" className={styles.tituloSeccion}>Cómo se hace</h2>
          <Button type="button" variant="ghost" size="sm" onClick={mostrar}>Mostrar</Button>
        </div>
        <p className={styles.ayuda}>{motivo}</p>
      </section>
    );
  }

  return (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="ficha-titulo">
      <div className={styles.cabSeccion}>
        <h2 id="ficha-titulo" className={styles.tituloSeccion}>Cómo se hace</h2>
      </div>

      <p className={styles.variante}>{ficha.variante}</p>

      <div>
        <h3 className={styles.metrica}>Técnica</h3>
        <ol className={styles.lista}>
          {ficha.tecnica.map((t, i) => (
            <li key={t}><span className={styles.marcaLista} aria-hidden="true">{i + 1}</span><span>{t}</span></li>
          ))}
        </ol>
      </div>

      {!lite && (
        <>
          <div>
            <h3 className={styles.metrica}>Errores comunes</h3>
            <ul className={styles.lista}>
              {ficha.errores.map((t) => (
                <li key={t}><span className={styles.marcaLista} aria-hidden="true">—</span><span>{t}</span></li>
              ))}
            </ul>
          </div>
          {ficha.perfil && (
            <div>
              <h3 className={styles.metrica}>{perfilPreset ? `Por qué es ${perfilPreset}` : 'Perfil de resistencia'}</h3>
              <p className={styles.ayuda}>{ficha.perfil}</p>
            </div>
          )}
          {ficha.referencias?.length > 0 && (
            <div>
              <h3 className={styles.metrica}>Referencias</h3>
              <ul className={styles.referencias}>{ficha.referencias.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          )}
          <div className={styles.pieDerecha}>
            <Button type="button" variant="ghost" size="sm" onClick={() => onOcultar(true)}>Ocultar ficha</Button>
          </div>
        </>
      )}
    </section>
  );
}
