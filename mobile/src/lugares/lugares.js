import { useEffect, useState } from 'react';
import { api } from '@/api/sesion.js';

// Los lugares del entrenamiento en la app (bloque 19), como client/src/api/lugares.js y
// hooks/useLugares.js en la web. Cada usuario tiene los suyos (como mucho 20) y la sesión guarda
// solo el id: renombrar uno cambia el nombre en todo el historial.

const SIN_CONEXION = 'No se ha podido guardar. Revisa la conexión.';
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });

// Una petición que cambia algo: devuelve el cuerpo (null si es 204) o lanza un Error con el texto
// del servidor (409 repetido, 400 límite o nombre) o, sin respuesta, el de la conexión.
const enviar = async (ruta, metodo, cuerpo) => {
  let r;
  try {
    r = await api.pedir(ruta, { method: metodo, ...(cuerpo && { body: JSON.stringify(cuerpo) }) });
  } catch {
    throw new Error(SIN_CONEXION);
  }
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message ?? SIN_CONEXION);
  return datos;
};

// La lista y las tres cosas que se le pueden hacer. Se pide al montarse y cada vez que cambia
// `version` (Inicio la sube al volver a la pestaña: los lugares se pueden cambiar en Perfil);
// después se actualiza con la respuesta de cada cambio, sin volver a pedirla.
// `activo`: con la preferencia apagada no se piden (nada de lugares se ve).
// Devuelve { lugares (null mientras carga), crear, renombrar, quitar }; los tres lanzan el Error
// con el texto para enseñar.
export function useLugares(activo = true, version = 0) {
  const [lugares, setLugares] = useState(null);

  useEffect(() => {
    if (!activo) return undefined;
    let montado = true;
    api
      .pedir('/lugares')
      .then(async (r) => r.ok && montado && setLugares((await r.json()).lugares))
      .catch(() => {});
    return () => {
      montado = false;
    };
  }, [activo, version]);

  const crear = async (nombre) => {
    const { lugar } = await enviar('/lugares', 'POST', { nombre });
    setLugares((l) => [...(l ?? []), lugar].sort(porNombre));
    return lugar;
  };

  const renombrar = async (id, nombre) => {
    const { lugar } = await enviar(`/lugares/${id}`, 'PATCH', { nombre });
    setLugares((l) => l.map((x) => (x._id === id ? lugar : x)).sort(porNombre));
    return lugar;
  };

  const quitar = async (id) => {
    await enviar(`/lugares/${id}`, 'DELETE');
    setLugares((l) => l.filter((x) => x._id !== id));
  };

  return { lugares, crear, renombrar, quitar };
}
