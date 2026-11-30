import { useState, useEffect } from 'react';
import { getOpcionesEjercicio } from '@/api/exercises.js';

// Grupos musculares y tipos de ejercicio, tal como los define el servidor
// (server/models/Exercise.js). El cliente no tiene copias de esas listas: si el
// servidor añade un tipo, aparece aquí sin tocar el cliente (DECISIONS.md, 0024).
//
// Devuelve { opciones, error }:
//   - opciones: null mientras carga; después { gruposMusculares, tipos }, cada uno
//     una lista de { value, label }. `value` es lo que se guarda y se envía a la
//     API; `label` es lo que ve el usuario (p. ej. "Maquinas" → "Máquinas").
//   - error: texto si la petición falla.

// La petición se guarda a nivel de módulo: todas las pantallas comparten la misma,
// y solo se hace una vez por carga de la app. Las listas no cambian mientras la app
// está abierta. Si falla, se olvida, para que la próxima pantalla lo reintente.
let peticion = null;

// Exportada para quien necesita las opciones fuera de un componente (p. ej. al empezar
// una sesión en useStartSession); comparte la misma petición que el hook.
export const cargarOpciones = () => {
  if (!peticion) {
    peticion = getOpcionesEjercicio()
      .then((response) => response.data.opciones)
      .catch((err) => {
        peticion = null;
        throw err;
      });
  }
  return peticion;
};

export default function useOpcionesEjercicio() {
  const [opciones, setOpciones] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Si el componente se desmonta antes de que llegue la respuesta, no se toca
    // su estado (React avisaría de una actualización sobre un componente muerto).
    let montado = true;
    cargarOpciones()
      .then((datos) => {
        if (montado) setOpciones(datos);
      })
      .catch((err) => {
        if (montado) {
          setError(err.response?.data?.message || 'No se han podido cargar los grupos y tipos de ejercicio.');
        }
      });
    return () => {
      montado = false;
    };
  }, []);

  return { opciones, error };
}

// etiquetaDe y tipoDisponible están en compartido/opciones.js (bloque 12), también para la app.
