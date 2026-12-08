import { useState } from 'react';
import { api } from '@/api/sesion.js';
import { ponerUsuario, useUsuario } from '@/datos/usuario.js';

// Guardar una preferencia al tocar, sin botón (bloque 13b), como useGuardarPreferencia en la web: se
// ve elegida al momento y, si el servidor falla, vuelve a lo que había y lo avisa.
//   const { valor, cambiar, error } = useGuardarPreferencia('modo', MODO_POR_DEFECTO);
// `valor` es lo GUARDADO (con su valor por defecto), no lo que se aplica en Lite: el Perfil enseña
// lo que el usuario eligió. Lo que se aplica en cada pantalla sale de preferenciasEfectivas.
export function useGuardarPreferencia(campo, porDefecto) {
  const usuario = useUsuario();
  const guardado = usuario?.preferencias?.[campo] ?? porDefecto;
  // Lo que se ve mientras se guarda (undefined: lo guardado).
  const [pendiente, setPendiente] = useState(undefined);
  const [error, setError] = useState('');

  const cambiar = async (nuevo) => {
    if (nuevo === guardado) return;
    setPendiente(nuevo);
    setError('');
    try {
      const r = await api.pedir('/auth/me/preferencias', { method: 'PUT', body: JSON.stringify({ [campo]: nuevo }) });
      if (!r.ok) throw new Error();
      ponerUsuario((await r.json()).user);
    } catch {
      setError('No se ha podido guardar. Inténtalo de nuevo.');
    } finally {
      setPendiente(undefined);
    }
  };

  return { valor: pendiente === undefined ? guardado : pendiente, cambiar, error };
}
