import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import styles from '@/components/Hoja/Hoja.module.css';

// Hoja que sube desde abajo en el móvil (bloque 8c; la de Fuerza, 13e, es la misma idea con su
// propio código). En un portal, encima de todo, sobre el velo. Escape, la X o tocar fuera la
// cierran. Al abrirse, el foco va al título, para que un lector de pantalla sepa dónde está.
// Props: titulo, subtitulo (opcional), onCerrar, children y centrada: en escritorio (≥ 1024 px), un
// diálogo en el centro del ancho de ConfirmDialog en vez de la hoja desde abajo (bloque 16: "Mover
// a…" y "Gestionar carpetas" no tienen un botón bajo el que abrir un menú).
let siguienteId = 0;
export default function Hoja({ titulo, subtitulo, onCerrar, children, centrada = false }) {
  const tituloRef = useRef(null);
  const id = useRef(`hoja-${siguienteId++}`).current;
  // onCerrar suele llegar como función nueva en cada repintado. Si fuera dependencia del efecto,
  // el foco volvería al título cada vez (p. ej. mientras se escribe la nota). Se guarda en una ref
  // y el efecto corre una vez, al abrirse.
  const cerrarRef = useRef(onCerrar);
  useEffect(() => {
    cerrarRef.current = onCerrar;
  });
  useEffect(() => {
    tituloRef.current?.focus();
    const alPulsar = (e) => e.key === 'Escape' && cerrarRef.current();
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, []);

  return createPortal(
    <div className={`${styles.velo} ${centrada ? styles.centrada : ''}`} onClick={() => cerrarRef.current()}>
      <div className={styles.hoja} role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.stopPropagation()}>
        <div className={styles.cabecera}>
          <div className={styles.titulos}>
            <h2 id={id} ref={tituloRef} tabIndex={-1} className={styles.titulo}>
              {titulo}
            </h2>
            {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
          </div>
          <BotonIcono icono="cerrar" etiqueta="Cerrar" variante="sinFondo" onClick={onCerrar} />
        </div>
        <div className={styles.contenido}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
