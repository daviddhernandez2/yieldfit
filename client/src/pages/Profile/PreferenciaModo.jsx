import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import { useGuardarPreferencia } from '@/hooks/useGuardarPreferencia.js';
import Segmentado from '@/components/Segmentado/Segmentado.jsx';
import { MODO_POR_DEFECTO } from '@compartido/preferencias.js';
import styles from '@/pages/Profile/Profile.module.css';

// Modo de la interfaz, Lite o Pro (bloque 13b, D7; design system, tarjeta Perfil): un control
// segmentado bajo el nombre (David, 2026-12-07, en lugar de las dos píldoras) y una línea que
// explica el elegido. Se guarda al tocar. Cambiar de modo no borra
// nada: Lite oculta, no recorta (vision.md), y al volver a Pro todo está como estaba.
// Las opciones y sus textos vienen del servidor (OPCIONES_MODO en compartido/preferencias.js).
export default function PreferenciaModo() {
  const { opciones } = useOpcionesEjercicio();
  const { valor, cambiar, error } = useGuardarPreferencia('modo', MODO_POR_DEFECTO);
  if (!opciones?.modos) return null;
  const elegido = opciones.modos.find((o) => o.value === valor);
  return (
    <div className={styles.modo}>
      <Segmentado etiqueta="Modo" opciones={opciones.modos} valor={valor} onCambiar={cambiar} />
      {elegido?.ayuda && <p className={styles.ayudaPreferencia}>{elegido.ayuda}</p>}
      {error && <p className={styles.errorPreferencia} role="alert">{error}</p>}
    </div>
  );
}
