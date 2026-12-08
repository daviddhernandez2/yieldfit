import { useEffect } from 'react';
import Button from '@/components/Button/Button.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import { textoCambio } from '@compartido/cambiosRutina.js';
import dialogo from '@/components/ConfirmDialog/ConfirmDialog.module.css';
import styles from '@/components/CambiosRutina/CambiosRutina.module.css';

// "¿Actualizar la rutina?" al terminar una sesión que difiere de su rutina (bloque 13c-bis, D9;
// diseño SesionActiva). Sale DESPUÉS de guardar: la sesión ya está a salvo, y aquí solo se decide
// qué pasa con la rutina. Mismo velo y caja que ConfirmDialog (sus estilos), más la lista.
// Props:
//  - nombreRutina; cambios: lo que devuelve cambiosRutina (compartido/), en su orden.
//  - onActualizar, onMantener. Cerrar (fondo o Escape) es mantener la original.
//  - ocupado: mientras se actualiza la rutina; error: si falló (la sesión sigue guardada).
export default function CambiosRutina({ nombreRutina, cambios, onActualizar, onMantener, ocupado = false, error = '' }) {
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !ocupado) onMantener();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onMantener, ocupado]);

  return (
    <div className={dialogo.backdrop} onClick={ocupado ? undefined : onMantener}>
      <div
        className={dialogo.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cambios-rutina-titulo"
        aria-busy={ocupado}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <p className={styles.guardada}>
            <Icono nombre="hecho" tam={14} />
            Sesión guardada
          </p>
          <h2 id="cambios-rutina-titulo" className={dialogo.title}>¿Actualizar la rutina?</h2>
        </div>
        <p className={styles.intro}>Hoy has hecho {nombreRutina} con estos cambios:</p>
        <ul className={styles.lista}>
          {cambios.map((c, i) => {
            const t = textoCambio(c);
            return (
              // Los nombres pueden repetirse (series y calentamiento del mismo ejercicio): la clave
              // es la posición, que no cambia mientras el diálogo está abierto.
              <li key={i} className={styles.fila} aria-label={t.hablado}>
                <span className={styles.que}>{t.que}</span>
                <span className={styles.como}>
                  {t.como}
                  {t.cifras && <> <span className={styles.cifras}>{t.cifras}</span></>}
                </span>
              </li>
            );
          })}
        </ul>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <GrupoBotones className={dialogo.actions}>
          <Button variant="outline" onClick={onMantener} disabled={ocupado}>
            Mantener la original
          </Button>
          <Button variant="primary" onClick={onActualizar} disabled={ocupado}>
            {ocupado ? 'Actualizando…' : 'Actualizar la rutina'}
          </Button>
        </GrupoBotones>
      </div>
    </div>
  );
}
