import { useEffect, useState } from 'react';
import { createCarpeta, deleteCarpeta, listCarpetas, ordenarCarpetas, updateCarpeta } from '@/api/carpetas.js';

// Las carpetas de rutinas del usuario (bloque 16) y lo que se les puede hacer, como useLugares: se
// piden una vez al montar la pantalla y después la lista se actualiza con la respuesta de cada
// cambio, sin volver a pedirla.
//
// Devuelve { carpetas, error, crear, renombrar, ordenar, quitar }:
//   - carpetas: null mientras carga; luego [{ _id, nombre, orden }] en el orden del usuario.
//   - crear, renombrar y quitar devuelven la promesa: quien llama enseña su error (mensajeCarpeta)
//     donde corresponde (bajo el campo, en el diálogo…).
//   - ordenar(desde, hasta) mueve la carpeta en pantalla al momento (arrastrar no puede esperar a la
//     red) y, si el servidor no lo acepta, la deja como estaba y devuelve el error.

// El texto del error de una petición de carpetas: el del servidor (409 repetida, 400 nombre) o, sin
// respuesta, el de la conexión.
export const mensajeCarpeta = (err) => err.response?.data?.message ?? 'No se ha podido guardar. Revisa la conexión.';

export default function useCarpetas() {
  const [carpetas, setCarpetas] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let montado = true;
    listCarpetas()
      .then((r) => montado && setCarpetas(r.data.carpetas))
      .catch(() => montado && setError('No se han podido cargar tus carpetas. Revisa la conexión.'));
    return () => {
      montado = false;
    };
  }, []);

  const crear = async (nombre) => {
    const { data } = await createCarpeta(nombre);
    // El servidor la pone al final: aquí también.
    setCarpetas((c) => [...(c ?? []), data.carpeta]);
    return data.carpeta;
  };

  const renombrar = async (id, nombre) => {
    const { data } = await updateCarpeta(id, nombre);
    setCarpetas((c) => c.map((x) => (x._id === id ? data.carpeta : x)));
    return data.carpeta;
  };

  const ordenar = async (desde, hasta) => {
    const antes = carpetas;
    const nuevas = [...antes];
    nuevas.splice(hasta, 0, nuevas.splice(desde, 1)[0]);
    setCarpetas(nuevas);
    try {
      const { data } = await ordenarCarpetas(nuevas.map((c) => c._id));
      setCarpetas(data.carpetas);
      return null;
    } catch (err) {
      setCarpetas(antes);
      return mensajeCarpeta(err);
    }
  };

  const quitar = async (id) => {
    await deleteCarpeta(id);
    setCarpetas((c) => c.filter((x) => x._id !== id));
  };

  return { carpetas, error, crear, renombrar, ordenar, quitar };
}
