import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth.js';

// Guardar una preferencia al tocar, sin botón (bloque 5c; desde el 13b, todas las de D7). Se ve
// elegida al momento y, si el servidor falla, vuelve a lo que había y lo avisa.
//   const { valor, cambiar, error } = useGuardarPreferencia('modo');
// `valor` es lo GUARDADO (con su valor por defecto), no lo que se ve en Lite: el perfil enseña lo
// que el usuario eligió. Lo que se aplica en cada pantalla sale de preferenciasEfectivas.
export function useGuardarPreferencia(campo, porDefecto) {
  const { user, cambiarPreferencias } = useAuth();
  const guardado = user.preferencias?.[campo] ?? porDefecto;
  // Lo que se ve mientras se guarda (undefined: lo guardado).
  const [pendiente, setPendiente] = useState(undefined);
  const [error, setError] = useState('');

  const cambiar = async (nuevo) => {
    if (nuevo === guardado) return;
    setPendiente(nuevo);
    setError('');
    try {
      await cambiarPreferencias({ [campo]: nuevo });
    } catch {
      setError('No se ha podido guardar. Inténtalo de nuevo.');
    } finally {
      setPendiente(undefined);
    }
  };

  return { valor: pendiente === undefined ? guardado : pendiente, cambiar, error };
}
