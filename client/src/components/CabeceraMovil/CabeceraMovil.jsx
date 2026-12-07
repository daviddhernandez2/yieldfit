import { useEffect, useState } from 'react';
import Logo from '@/components/Logo/Logo.jsx';
import PastillaModo from '@/components/PastillaModo/PastillaModo.jsx';
import styles from '@/components/CabeceraMovil/CabeceraMovil.module.css';

// Barra de arriba de la web en el móvil (bloque 13b; David, 2026-12-07): el logo en el centro con
// la pastilla del modo, como la CabeceraApp de iOS. Solo por debajo de 768 px; en escritorio el logo
// y la pastilla van en el Sidebar.
//
// Versión ligera de la de la app, a propósito: los botones de cada página siguen junto a su título
// y "Reportar un fallo" sigue flotando. Llevarlos a la cabecera, como en iOS, cambiaría todas las
// páginas y es otro paso.
//
// Fija arriba; arriba del todo sin fondo, y con cristal y una línea abajo en cuanto la página se
// desplaza (como la CabeceraApp).
export default function CabeceraMovil() {
  const [desplazado, setDesplazado] = useState(false);

  useEffect(() => {
    const mirar = () => setDesplazado(window.scrollY > 0);
    mirar();
    window.addEventListener('scroll', mirar, { passive: true });
    return () => window.removeEventListener('scroll', mirar);
  }, []);

  return (
    <header className={`${styles.cabecera} ${desplazado ? styles.desplazado : ''}`}>
      <div className={styles.centro}>
        <Logo width={104} />
        <PastillaModo />
      </div>
    </header>
  );
}
