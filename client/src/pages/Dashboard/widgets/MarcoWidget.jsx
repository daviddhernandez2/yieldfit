import styles from '@/pages/Dashboard/widgets/Widget.module.css';

// Marco común de todos los widgets (bloque 9d): la anatomía de la tarjeta Widget del design
// system. Pinta la tarjeta, la cabecera de 20 px (etiqueta y dato secundario) y el contenido
// alineado arriba, 16 px por debajo. Cada widget solo pone su contenido.
//
// Props:
//   - etiqueta: texto de la izquierda de la cabecera, dentro de una pastilla.
//   - dato: lo de la derecha (una fecha, "1RM estimado", un botón…). Opcional.
//   - etiquetaAccesible: nombre de la región (por defecto, la etiqueta).
//   - onClick: si se pasa, la tarjeta entera es un botón (Última sesión).
//   - menu (bloque 20): el menú del rango, a la derecha de la cabecera, tras el dato. Con onClick
//     (Peso corporal), un menú no puede ir dentro de un botón: la tarjeta pasa a ser una sección y
//     el botón es el contenido, estirado con ::after para cubrir toda la tarjeta; el menú queda por
//     encima y se toca aparte.
export default function MarcoWidget({ etiqueta, dato, etiquetaAccesible, onClick, menu = null, className = '', children }) {
  // Dentro de un botón solo valen elementos en línea (span); en una sección, div.
  const Bloque = onClick ? 'span' : 'div';
  const contenido = (
    <>
      <Bloque className={styles.cabecera}>
        <span className={styles.etiqueta} title={etiqueta}>
          {etiqueta}
        </span>
        {(dato || menu) && (
          <span className={styles.dato}>
            {dato}
            {menu && <span className={styles.menuCabecera}>{menu}</span>}
          </span>
        )}
      </Bloque>
      {/* data-contenido: el modo edición del Dashboard atenúa esto, y no la cabecera. */}
      <Bloque className={styles.contenido} data-contenido>
        {children}
      </Bloque>
    </>
  );
  if (onClick && menu) {
    return (
      <section className={`${styles.widget} ${styles.widgetEstirado} glassCard ${className}`} aria-label={etiquetaAccesible ?? etiqueta}>
        <div className={styles.cabecera}>
          <span className={styles.etiqueta} title={etiqueta}>
            {etiqueta}
          </span>
          <span className={styles.dato}>
            {dato}
            <span className={styles.menuCabecera}>{menu}</span>
          </span>
        </div>
        <button type="button" className={`${styles.contenido} ${styles.contenidoBoton}`} onClick={onClick} aria-label={etiquetaAccesible ?? etiqueta} data-contenido>
          {children}
        </button>
      </section>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        className={`${styles.widget} ${styles.widgetBoton} glassCard ${className}`}
        onClick={onClick}
        aria-label={etiquetaAccesible ?? etiqueta}
      >
        {contenido}
      </button>
    );
  }
  return (
    <section className={`${styles.widget} glassCard ${className}`} aria-label={etiquetaAccesible ?? etiqueta}>
      {contenido}
    </section>
  );
}
