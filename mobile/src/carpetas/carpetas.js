import { useEffect, useState } from 'react';
import { api } from '@/api/sesion.js';
import { enviar } from '@/api/enviar.js';

// Las carpetas de rutinas en la app (bloque 16), como client/src/api/carpetas.js y
// hooks/useCarpetas.js en la web. Un nivel, sin límite y en el orden que elige el usuario. La
// rutina guarda el id de su carpeta: renombrar una no toca ninguna rutina.
//
// Se piden al montarse y cada vez que cambia `version` (Entrenar la sube al volver a la pestaña);
// después la lista se actualiza con la respuesta de cada cambio, sin volver a pedirla.
// Devuelve { carpetas (null mientras carga o si no se pudieron pedir), crear, renombrar, ordenar,
// quitar }. crear, renombrar y quitar lanzan el Error con el texto para enseñar; ordenar mueve la
// carpeta al momento y, si el servidor no lo acepta, la devuelve a su sitio y da el texto del error.
export function useCarpetas(version = 0) {
  const [carpetas, setCarpetas] = useState(null);

  useEffect(() => {
    let montado = true;
    api
      .pedir('/carpetas')
      .then(async (r) => r.ok && montado && setCarpetas((await r.json()).carpetas))
      .catch(() => {});
    return () => {
      montado = false;
    };
  }, [version]);

  const crear = async (nombre) => {
    const { carpeta } = await enviar('/carpetas', 'POST', { nombre });
    setCarpetas((c) => [...(c ?? []), carpeta]); // el servidor la pone al final
    return carpeta;
  };

  const renombrar = async (id, nombre) => {
    const { carpeta } = await enviar(`/carpetas/${id}`, 'PATCH', { nombre });
    setCarpetas((c) => c.map((x) => (x._id === id ? carpeta : x)));
    return carpeta;
  };

  const ordenar = async (desde, hasta) => {
    const antes = carpetas;
    const nuevas = [...antes];
    nuevas.splice(hasta, 0, nuevas.splice(desde, 1)[0]);
    setCarpetas(nuevas);
    try {
      const datos = await enviar('/carpetas/orden', 'PUT', { ids: nuevas.map((c) => c._id) });
      setCarpetas(datos.carpetas);
      return null;
    } catch (e) {
      setCarpetas(antes);
      return e.message;
    }
  };

  const quitar = async (id) => {
    await enviar(`/carpetas/${id}`, 'DELETE');
    setCarpetas((c) => c.filter((x) => x._id !== id));
  };

  return { carpetas, crear, renombrar, ordenar, quitar };
}
