import { useEffect, useState } from 'react';
import { createLugar, deleteLugar, listLugares, updateLugar } from '@/api/lugares.js';

// Los lugares del usuario (bloque 19) y las tres cosas que se les pueden hacer. Cada pantalla que
// los usa los pide una vez al montarse (son como mucho 20, una petición pequeña) y después la lista
// se actualiza con la respuesta de cada cambio, sin volver a pedirla.
//
// `activo`: con la preferencia apagada no se piden (nada de lugares se ve).
// Devuelve { lugares, error, crear, renombrar, quitar }:
//   - lugares: null mientras carga; luego [{ _id, nombre }] por orden alfabético.
//   - crear, renombrar y quitar devuelven la promesa: quien llama enseña su error
//     (mensajeLugar) donde corresponde (bajo el campo, en el diálogo…).

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });

// El texto del error de una petición de lugares: el del servidor (409 repetido, 400 límite o nombre)
// o, sin respuesta, el de la conexión.
export const mensajeLugar = (err) => err.response?.data?.message ?? 'No se ha podido guardar. Revisa la conexión.';

export default function useLugares(activo = true) {
  const [lugares, setLugares] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activo) return undefined;
    let montado = true;
    listLugares()
      .then((r) => montado && setLugares(r.data.lugares))
      .catch(() => montado && setError('No se han podido cargar tus lugares. Revisa la conexión.'));
    return () => {
      montado = false;
    };
  }, [activo]);

  const crear = async (nombre) => {
    const { data } = await createLugar(nombre);
    setLugares((l) => [...(l ?? []), data.lugar].sort(porNombre));
    return data.lugar;
  };

  const renombrar = async (id, nombre) => {
    const { data } = await updateLugar(id, nombre);
    setLugares((l) => l.map((x) => (x._id === id ? data.lugar : x)).sort(porNombre));
    return data.lugar;
  };

  const quitar = async (id) => {
    await deleteLugar(id);
    setLugares((l) => l.filter((x) => x._id !== id));
  };

  return { lugares, error, crear, renombrar, quitar };
}
