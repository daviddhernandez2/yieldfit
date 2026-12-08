// Calentamientos de una rutina al actualizarla (bloque 13c-bis).
//
// El problema: al guardar una rutina se reemplaza la lista entera de ejercicios. En Lite los
// calentamientos no se ven, así que el cliente no los manda; una versión vieja de la app, tampoco.
// Sin esto, el default del modelo (0) borraría los que el usuario definió en Pro.
//
// La regla: si un ejercicio de la petición no trae `numCalentamientos`, se copian los dos campos del
// mismo ejercicio en la rutina guardada. Un ejercicio puede repetirse en una rutina, así que se
// emparejan por orden de aparición: la primera vez con la primera, la segunda con la segunda.
// Si trae `numCalentamientos`, manda la petición (y el modelo pone 60 s si falta el descanso).
//
// Función pura: recibe objetos planos o subdocumentos de Mongoose (solo lee exerciseId y los campos).
export const conservarCalentamientos = (nuevos, anteriores = []) => {
  const usados = new Set();
  return nuevos.map((ej) => {
    if (ej.numCalentamientos !== undefined) return ej;
    const i = anteriores.findIndex((a, idx) => !usados.has(idx) && String(a.exerciseId) === String(ej.exerciseId));
    if (i === -1) return ej;
    usados.add(i);
    const { numCalentamientos, descansoCalentamientoSegundos } = anteriores[i];
    return {
      ...ej,
      ...(numCalentamientos !== undefined && { numCalentamientos }),
      ...(descansoCalentamientoSegundos !== undefined && { descansoCalentamientoSegundos }),
    };
  });
};
