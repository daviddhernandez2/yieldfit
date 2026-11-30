import { useEffect, useState } from 'react';
import { api } from '@/api/sesion.js';

// Opciones de ejercicio del servidor (GET /api/exercises/opciones): grupos, tipos (y cuáles están
// disponibles) y el rango del esfuerzo. Como en la web (hooks/useOpcionesEjercicio.js), se piden
// una vez y se comparten; si fallan, se olvidan para reintentarlo la próxima vez.
let peticion = null;

export const cargarOpciones = () => {
  peticion ??= api
    .pedir('/exercises/opciones')
    .then(async (r) => {
      if (!r.ok) throw new Error(`opciones: ${r.status}`);
      return (await r.json()).opciones;
    })
    .catch((error) => {
      peticion = null;
      throw error;
    });
  return peticion;
};

// null mientras llegan (o si no hay red): las pantallas enseñan el valor guardado tal cual.
export const useOpciones = () => {
  const [opciones, setOpciones] = useState(null);
  useEffect(() => {
    let montado = true;
    cargarOpciones()
      .then((o) => montado && setOpciones(o))
      .catch(() => {});
    return () => {
      montado = false;
    };
  }, []);
  return opciones;
};
