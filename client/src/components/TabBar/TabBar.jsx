import { NavLink, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from '@compartido/navegacion.js';
import Icono from '@/components/Icono/Icono.jsx';
import styles from '@/components/TabBar/TabBar.module.css';

// TabBar inferior para móvil. Solo visible por debajo de 768px (tarjeta TabBar del design system).
// Píldora flotante con desenfoque; cada item apila icono + label, los cinco del mismo ancho. La
// activa se marca con UNA píldora verde que se desliza de una pestaña a otra al cambiar (bloque 12c,
// igual que en la app): es un elemento aparte, por debajo de los items, movido con transform.
// La pestaña de la página actual: la de su sección (p. ej. /history/123 es Historial). -1 si no es
// de ninguna (Perfil > Developer): entonces no se marca ninguna.
const indiceActivo = (pathname) => NAV_ITEMS.findIndex(({ path }) => pathname === path || pathname.startsWith(`${path}/`));

export default function TabBar() {
  const { pathname } = useLocation();
  const activo = indiceActivo(pathname);
  return (
    <nav className={styles.tabbar}>
      {activo >= 0 && <span className={styles.pildora} style={{ '--posicion': activo }} aria-hidden="true" />}
      {NAV_ITEMS.map(({ path, label, icono }) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            `${styles.item} ${isActive ? styles.active : ''}`
          }
        >
          <Icono nombre={icono} />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}