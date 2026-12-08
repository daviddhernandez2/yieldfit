// Lo que la sesión activa necesita de cada serie de la vez anterior (GET /api/sessions/previous-sets,
// bloque 5, 0029): los datos para mostrarla en gris y repetirla, no la serie entera.
//   - rpe (bloque 5c): el esfuerzo de la vez anterior, si lo tenía.
//   - tipoSerie (13c): solo si es de calentamiento, para emparejar calentamiento con calentamiento
//     y normal con normal (decisión C) y heredar cuántos calentamientos hubo (decisión D). Una serie
//     normal no lo lleva, como en la sesión guardada.
// completadaEn y los récords no se envían: la sesión activa no los usa.
export const seriesAnteriores = (sets) =>
  sets.map(({ numeroSerie, peso, reps, tiempoSegundos, distanciaMetros, rpe, tipoSerie }) => ({
    numeroSerie,
    peso,
    reps,
    tiempoSegundos,
    distanciaMetros,
    rpe,
    ...(tipoSerie && { tipoSerie }),
  }));
