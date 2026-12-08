import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth.js';
import { OPCIONES_MODO, preferenciasEfectivas } from '@compartido/preferencias.js';
import styles from '@/components/PastillaModo/PastillaModo.module.css';

// Pastilla con el modo actual, Lite o Pro, junto al logo (bloque 13b; David, 2026-12-07). Dice en
// qué modo estás sin entrar al perfil, y lleva a él, que es donde se cambia. Pro va en verde y
// Lite en gris: el verde es "todo activado", no "mejor".
export default function PastillaModo() {
  const { user } = useAuth();
  if (!user) return null;
  const modo = preferenciasEfectivas(user.preferencias).modo;
  const texto = OPCIONES_MODO.find((o) => o.value === modo)?.label ?? modo;
  return (
    <Link
      to="/profile"
      className={`${styles.pastilla} ${modo === 'pro' ? styles.pro : ''}`}
      aria-label={`Modo ${texto}. Cambiarlo en el perfil`}
    >
      {texto}
    </Link>
  );
}
