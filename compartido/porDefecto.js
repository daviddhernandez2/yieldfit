// Valores con los que empieza un ejercicio que se añade sin más datos: al crear una rutina
// (WorkoutForm) y al añadirlo a una sesión en curso (bloque 11d), en la web y en la app (en
// compartido/ desde el bloque 12). En un solo sitio para que todos los caminos den lo mismo.
export const SERIES_POR_DEFECTO = 3;
export const DESCANSO_POR_DEFECTO = 90; // segundos
// Calentamiento (bloque 13c-bis): un ejercicio empieza sin calentamientos y, si se le añaden, con
// este descanso entre ellos. El servidor usa el mismo valor por defecto en el modelo Workout.
export const CALENTAMIENTOS_POR_DEFECTO = 0;
export const DESCANSO_CALENTAMIENTO_POR_DEFECTO = 60; // segundos
