// Lectura de las opciones de ejercicio que manda el servidor (GET /api/exercises/opciones):
// grupos musculares, tipos y cuáles están disponibles (DECISIONS 0024 y 0030). En compartido/ desde
// el bloque 12 para que la web y la app móvil no tengan cada una su copia. Pruebas en
// opciones.test.js.

// Texto para mostrar de un valor guardado. Si el valor no está en la lista (no
// debería pasar), se muestra tal cual en vez de dejar el hueco vacío.
export const etiquetaDe = (lista, value) =>
  lista.find((opcion) => opcion.value === value)?.label ?? value;

// ¿Se puede usar un tipo de ejercicio? Lo decide el servidor con `disponible: false` en
// sus opciones (hoy, Cardio: DECISIONS.md, 0030). Desbloquearlo es quitar ese campo en el
// servidor; el cliente no tiene ninguna lista propia de lo bloqueado.
export const tipoDisponible = (opciones, tipo) =>
  opciones.tipos.find((opcion) => opcion.value === tipo)?.disponible !== false;

