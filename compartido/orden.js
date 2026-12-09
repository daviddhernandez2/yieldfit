// Funciones puras para reordenar listas al arrastrar (bloque 9b; en compartido/ desde el 12, para
// la app móvil). Sin React: se prueban con node compartido/orden.test.js.

// Copia de la lista con el elemento de la posición `desde` movido a `hasta`. Los demás se
// desplazan para hacerle sitio: mover [A,B,C,D] de 0 a 2 da [B,C,A,D].
export const moverElemento = (lista, desde, hasta) => {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length) return lista;
  const copia = [...lista];
  const [movido] = copia.splice(desde, 1);
  copia.splice(hasta, 0, movido);
  return copia;
};

// Dónde queda un índice después de mover un elemento de `desde` a `hasta`. Sirve para que
// lo que señala un ejercicio por su posición (el temporizador de descanso, el ejercicio
// abierto) siga señalando al mismo ejercicio tras arrastrar.
export const indiceTrasMover = (indice, desde, hasta) => {
  if (indice === desde) return hasta; // el que se movió
  if (desde < indice && indice <= hasta) return indice - 1; // se movió uno de delante hacia atrás
  if (hasta <= indice && indice < desde) return indice + 1; // se movió uno de detrás hacia delante
  return indice;
};

// Ejercicios abiertos en la sesión en curso (13f, pedido por David): varios a la vez, por su
// posición. Tocar uno lo abre o lo cierra sin tocar los demás. Devuelve una lista nueva y ordenada.
export const alternarAbierto = (abiertos, indice) =>
  abiertos.includes(indice) ? abiertos.filter((i) => i !== indice) : [...abiertos, indice].sort((a, b) => a - b);

// Lo mismo que indiceTrasMover para todos los abiertos a la vez: siguen abiertos los mismos
// ejercicios después de arrastrar uno.
export const abiertosTrasMover = (abiertos, desde, hasta) =>
  abiertos.map((i) => indiceTrasMover(i, desde, hasta)).sort((a, b) => a - b);
