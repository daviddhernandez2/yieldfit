import { useEffect, useState } from 'react';
import { ICONO_MARCA as m, INTRO } from '@compartido/marca.js';
import styles from '@/components/Intro/Intro.module.css';

// Intro cinemática mínima: fondo negro con el símbolo de la marca centrado.
// Fade-in del símbolo al aparecer y fade-out al terminar, sin efectos de
// canvas ni animaciones extra. Se muestra solo antes del login si no hay
// sesión iniciada.
export default function Intro({ onFinish }) {
    const [saliendo, setSaliendo] = useState(false);

    useEffect(() => {
        // Duración total ~2s. A los 1.5s empieza el fade-out del intro,
        // a los 2s desmontamos para dar paso a Welcome.
        const timerSalir = setTimeout(() => setSaliendo(true), INTRO.salida);
        const timerFin = setTimeout(() => onFinish(), INTRO.fin);
        return () => {
            clearTimeout(timerSalir);
            clearTimeout(timerFin);
        };
    }, [onFinish]);

    return (
        <div className={`${styles.intro} ${saliendo ? styles.saliendo : ''}`} aria-hidden="true">
            {/* El contorno de luz (9e) lo pinta el CSS encima del icono, con el radio de su baldosa
                pasado a píxeles: el SVG no puede usar un degradado de CSS en el trazo. */}
            <div
                className={styles.logoWrapper}
                style={{ '--radio-baldosa': `${(m.fondo.radio * INTRO.lado) / m.lado}px`, '--ancho-contorno': `${m.contorno.ancho}px` }}
            >
                {/* El icono de la marca: los mismos datos que la intro de la app (compartido/marca.js). */}
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={m.viewBox}
                    width={INTRO.lado}
                    height={INTRO.lado}
                    aria-label="Yield Fit"
                >
                    <defs>
                        <linearGradient id="introSymbolGrad" x1={m.degradado.x1} y1={m.degradado.y1} x2={m.degradado.x2} y2={m.degradado.y2} gradientUnits="userSpaceOnUse">
                            {m.degradado.paradas.map((p) => (
                                <stop key={p.offset} offset={p.offset} stopColor={p.color} />
                            ))}
                        </linearGradient>
                    </defs>
                    <rect fill={m.fondo.color} width={m.lado} height={m.lado} rx={m.fondo.radio} ry={m.fondo.radio} />
                    <g>
                        <path fill={m.trazo.color} d={m.trazo.d} />
                        <polygon fill="url(#introSymbolGrad)" points={m.pata.puntos} />
                    </g>
                </svg>
            </div>
        </div>
    );
}