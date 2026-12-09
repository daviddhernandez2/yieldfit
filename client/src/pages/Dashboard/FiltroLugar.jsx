import SelectorLugar from '@/components/SelectorLugar/SelectorLugar.jsx';
import { nombreDeLugar } from '@compartido/lugares.js';
import styles from '@/pages/Dashboard/FiltroLugar.module.css';

// El filtro por lugar de Volumen y Fuerza (bloque 19, tarjeta Lugar): bajo el periodo, el chip del
// lugar en su forma de filtro ("Todos los lugares" o el elegido, en verde). Lo arma el Dashboard
// (filtroLugar: { lugares, valor, onElegir }, o null con la preferencia apagada) y no se pinta sin
// ningún lugar. Los récords no se filtran: son tuyos en cualquier sitio (lo hace el servidor).
export default function FiltroLugar({ filtro }) {
  if (!filtro?.lugares?.length) return null;
  return (
    <div className={styles.filtro}>
      <SelectorLugar filtro lugares={filtro.lugares} valor={filtro.valor} onElegir={filtro.onElegir} titulo="Filtrar por lugar" />
    </div>
  );
}

// El final de la línea del periodo con un lugar elegido: " · solo en Casa", en verde.
export function SoloEn({ filtro }) {
  const nombre = nombreDeLugar(filtro?.lugares, filtro?.valor);
  if (!nombre) return null;
  return (
    <>
      {' · '}
      <span className={styles.soloEn}>solo en {nombre}</span>
    </>
  );
}
