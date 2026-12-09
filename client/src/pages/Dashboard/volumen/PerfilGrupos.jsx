import { Fragment, useState } from 'react';
import Esqueleto from '@/components/Esqueleto/Esqueleto.jsx';
import { nombrePerfil, repartoPorGrupo } from '@compartido/volumen.js';
import styles from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// Reparto por perfil de resistencia (13g, tarjeta Volumen de un vistazo): una barra al 100 % de
// "Todos" y otra por grupo grande, para ver si un grupo se entrena solo en una parte del recorrido.
// Antes era una sola barra de todo, que no decía de quién era cada parte. Los %, de
// compartido/volumen.js (repartoPorGrupo); tocar una fila los da en texto.
// Props: perfiles (los totales de la respuesta, o undefined mientras carga), zonas
// (musculosPorZona), rango (texto de las fechas con un rango, o null), semanas y conPerfil.

// Los segmentos van en el orden de la longitud del músculo: verdes de más a menos (alargado, medio,
// acortado), constante en gris y sin clasificar al final. Nunca rojo: no es una pérdida.
const TONOS = {
  alargado: 'var(--green-400)',
  medio: 'var(--green-600)',
  acortado: 'var(--green-800)',
  constante: 'var(--chart-neutral)',
  sinClasificar: 'var(--color-border-strong)',
};
const tono = (perfil) => ({ background: TONOS[perfil] ?? 'var(--chart-neutral)' });

export default function PerfilGrupos({ perfiles, zonas, rango, semanas, conPerfil }) {
  const [abierto, setAbierto] = useState(null);
  const grupos = perfiles && zonas ? repartoPorGrupo(zonas, perfiles) : null;
  const hayAlgo = grupos?.[0].filas.length > 0;

  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-perfiles">
      <div className={styles.cabecera}>
        <h2 id="volumen-perfiles" className={styles.etiqueta}>Reparto por perfil de resistencia</h2>
        <span className={styles.dato}>{rango ? `${semanas} semanas` : 'La semana'}</span>
      </div>
      {!conPerfil ? (
        <p className={styles.vacio}>Se ve si activas «Perfil de resistencia» en Perfil → Qué datos registrar.</p>
      ) : !grupos ? (
        <Esqueleto alto="200px" forma="bloque" />
      ) : !hayAlgo ? (
        <p className={styles.vacio}>Sin series en este periodo.</p>
      ) : (
        <>
          <ul className={styles.leyendaPerfiles} aria-hidden="true">
            {Object.keys(perfiles).map((p) => (
              <li key={p}>
                <i style={tono(p)} />
                {nombrePerfil(p)}
              </li>
            ))}
          </ul>
          <div className={styles.filasPerfil}>
            {grupos.map(({ grupo, filas }) => {
              const esAbierto = abierto === grupo;
              const texto = filas.map((f) => `${f.porcentaje} % ${f.nombre.toLowerCase()}`).join(', ');
              return (
                <Fragment key={grupo}>
                  <button
                    type="button"
                    className={`${styles.filaPerfil} ${grupo === 'Todos' ? styles.filaTodos : ''}`}
                    onClick={() => setAbierto(esAbierto ? null : grupo)}
                    aria-expanded={filas.length ? esAbierto : undefined}
                    aria-label={filas.length ? `${grupo}: ${texto}` : `${grupo}: sin series`}
                    disabled={!filas.length}
                  >
                    <span className={styles.grupoPerfil}>{grupo}</span>
                    {filas.length ? (
                      <span className={styles.apilada}>
                        {filas.map((f) => (
                          <i key={f.perfil} style={{ width: `${f.porcentaje}%`, ...tono(f.perfil) }} />
                        ))}
                      </span>
                    ) : (
                      <span className={styles.sinSeries}>—</span>
                    )}
                  </button>
                  {esAbierto && filas.length > 0 && (
                    <p className={styles.detallePerfil}>
                      {filas.map((f, i) => (
                        <Fragment key={f.perfil}>
                          {i > 0 && ' · '}
                          {f.nombre} <b>{f.porcentaje} %</b>
                        </Fragment>
                      ))}
                    </p>
                  )}
                </Fragment>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
