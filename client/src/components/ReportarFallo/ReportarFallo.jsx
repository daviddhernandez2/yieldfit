import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useActiveSession } from '@/hooks/useActiveSession.js';
import { hayBotonReemplazar, hayMiniSession } from '@/utils/barrasInferiores.js';
import Icono from '@/components/Icono/Icono.jsx';
import FormularioReporte from '@/components/ReportarFallo/FormularioReporte.jsx';
import styles from '@/components/ReportarFallo/ReportarFallo.module.css';

// El bicho es el icono "reportar" de compartido/iconos.js (lo usa también la cabecera de la app).
const IconoBicho = () => <Icono nombre="reportar" tam={20} />;

// Botón para reportar un fallo (bloque 11b, paso 11b.2), en todas las pantallas con sesión.
// Dos sitios, según `ubicacion`:
//   - "flotante" (en Layout): solo en el móvil. Círculo abajo a la derecha, por encima de las
//     barras (opción C): justo encima de la barra de menú, y sube cuando aparece la MiniSession
//     o el botón "Reemplazar". Sus alturas, en variables.css (--reportar-*).
//   - "barraLateral" (en Sidebar): solo en escritorio, debajo del menú (bloque 9d: la píldora
//     flotante de la esquina tapaba la última tarjeta al bajar del todo).
// La pantalla (ruta) se toma al abrir el formulario: es donde estaba el usuario al pulsar.
export default function ReportarFallo({ ubicacion = 'flotante' }) {
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  const session = useActiveSession();
  const elevado = hayMiniSession(session, pathname) || hayBotonReemplazar(pathname);

  const clase =
    ubicacion === 'barraLateral' ? styles.enBarraLateral : `${styles.boton} ${elevado ? styles.elevado : ''}`;

  return (
    <>
      <button
        type="button"
        className={clase}
        onClick={() => setAbierto(true)}
        aria-label="Reportar un fallo"
        aria-haspopup="dialog"
      >
        <IconoBicho />
        {ubicacion === 'barraLateral' && (
          <span className={styles.texto} aria-hidden="true">
            Reportar un fallo
          </span>
        )}
      </button>
      {/* La hoja se pinta al final del documento (portal), no junto al botón: el botón de la
          barra lateral está dentro de un elemento sticky, que crea su propio contexto de
          apilamiento, y la hoja quedaba por debajo del contenido de la página (bloque 11d). */}
      {abierto && createPortal(<FormularioReporte ruta={pathname} onCerrar={() => setAbierto(false)} />, document.body)}
    </>
  );
}
