import { useState } from 'react';
import Esqueleto from '@/components/Esqueleto/Esqueleto.jsx';
import { BANDA_VOLUMEN, estadoVolumen, formatSeries, geometriaRadar, textoAccesibleGrupo, textoEstadoVolumen } from '@compartido/volumen.js';
import styles from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// El radar por grupo muscular (bloque 13g, tarjeta Volumen de un vistazo): el primer vistazo de la
// sección. Un eje por grupo grande con la MEDIA por músculo (comparable con la referencia 10–20 aunque
// Piernas tenga 5 músculos y Pecho 1) y la franja 10–20 como anillo. La geometría sale de
// compartido/volumen.js (geometriaRadar), la misma que pinta la app: aquí solo se dibuja.
// SVG propio y no el RadarChart de Recharts: la app no puede usar Recharts y así las dos se ven igual.
// Tocar un grupo (o Intro/Espacio con el teclado) da su total debajo.
// Props: zonas (musculosPorZona) o null mientras carga, y semanas (las del periodo: con más de una,
// las cifras son media semanal).

// El lado del dibujo (viewBox) y lo que se deja alrededor para los nombres. El SVG se estira al ancho
// de la tarjeta, como mucho 340 px (CSS), así que las letras escalan poco.
const TAM = 300;
const MARGEN = 50;

export default function RadarGrupos({ zonas, semanas }) {
  // La zona elegida (su nombre), o null.
  const [elegida, setElegida] = useState(null);
  const zona = zonas?.find((z) => z.zona === elegida);
  const geo = zonas && geometriaRadar(zonas, TAM, MARGEN);
  const alternar = (nombre) => setElegida((e) => (e === nombre ? null : nombre));

  return (
    <section className={`${styles.tarjeta} glassCard`} aria-labelledby="volumen-radar">
      <div className={styles.cabecera}>
        <h2 id="volumen-radar" className={styles.etiqueta}>Por grupo muscular</h2>
        <span className={styles.dato}>Media por músculo</span>
      </div>

      {!geo ? (
        <Esqueleto alto="260px" forma="bloque" />
      ) : (
        <>
          <svg
            className={styles.radar}
            viewBox={`0 0 ${TAM} ${TAM}`}
            role="group"
            aria-label={`Series de media por músculo de cada grupo. Referencia: ${BANDA_VOLUMEN.min}–${BANDA_VOLUMEN.max}`}
          >
            <path className={styles.radarBanda} d={geo.banda} fillRule="evenodd" />
            {geo.anillos.map((a) => (
              <polygon key={a.valor} className={a.guia ? styles.radarGuia : styles.radarAnillo} points={a.puntos} />
            ))}
            {geo.ejes.map((e) => (
              <line key={e.zona} className={styles.radarAnillo} x1={geo.centro} y1={geo.centro} x2={e.fin[0]} y2={e.fin[1]} />
            ))}
            <polygon className={styles.radarPoligono} points={geo.poligono} />
            {geo.ejes.map((e) => (
              <circle
                key={e.zona}
                className={`${styles.radarPunto} ${styles[`punto_${e.estado}`]}`}
                cx={e.punto[0]}
                cy={e.punto[1]}
                r={e.zona === elegida ? 5 : 3.5}
              />
            ))}
            {geo.ejes.map((e, i) => {
              // En el eje de arriba, la cifra iría hacia el centro y pisaría un punto alto: se apilan
              // los dos hacia arriba (la cifra, pegada al borde; el nombre, encima).
              const arriba = e.etiqueta.ancla === 'middle' && e.etiqueta.y < geo.centro;
              const yNombre = arriba ? e.etiqueta.y - 14 : e.etiqueta.y - 2;
              const yCifra = arriba ? e.etiqueta.y : e.etiqueta.y + 12;
              return (
                <g
                  key={e.zona}
                  className={styles.radarEje}
                  role="button"
                  tabIndex={0}
                  aria-pressed={e.zona === elegida}
                  aria-label={textoAccesibleGrupo(zonas[i], semanas)}
                  onClick={() => alternar(e.zona)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      alternar(e.zona);
                    }
                  }}
                >
                  {/* Zona táctil de 48 px alrededor del nombre (invisible). */}
                  <circle cx={e.etiqueta.x} cy={(yNombre + yCifra) / 2} r={24} className={styles.radarToque} />
                  <text x={e.etiqueta.x} y={yNombre} textAnchor={e.etiqueta.ancla} className={`${styles.radarNombre} ${e.zona === elegida ? styles.radarNombreElegido : ''}`}>
                    {e.zona}
                  </text>
                  <text x={e.etiqueta.x} y={yCifra} textAnchor={e.etiqueta.ancla} className={styles.radarCifra}>
                    {formatSeries(e.media)}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className={styles.leyendaRadar} aria-hidden="true">
            <span>
              <i className={styles.muestraBanda} />
              Referencia {BANDA_VOLUMEN.min}–{BANDA_VOLUMEN.max}
            </span>
            <span>
              <i className={styles.muestraLinea} />
              {semanas > 1 ? 'Media semanal' : 'La semana'}
            </span>
          </div>

          <p className={styles.grupoElegido} aria-live="polite">
            {zona ? <TextoGrupo zona={zona} semanas={semanas} /> : 'Toca un grupo para ver su total.'}
          </p>
        </>
      )}
    </section>
  );
}

// "Piernas: 45 series en 5 músculos · 9 de media. Por debajo de la referencia."
function TextoGrupo({ zona, semanas }) {
  const varios = zona.filas.length > 1;
  return (
    <>
      <b>{zona.zona}</b>: <span className={styles.cifra}>{formatSeries(zona.total)}</span> {semanas > 1 ? 'series/sem' : 'series'} en {zona.filas.length}{' '}
      {varios ? 'músculos' : 'músculo'}
      {varios && (
        <>
          {' · '}
          <span className={styles.cifra}>{formatSeries(zona.media)}</span> de media
        </>
      )}
      . {estadoVolumen(zona.media) === 'sin' ? 'Sin series.' : `${textoEstadoVolumen(zona.media)}.`}
    </>
  );
}
