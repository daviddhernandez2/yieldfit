// Peso corporal (bloque 13, D4): un registro por día y qué peso corresponde a una fecha. Lo usan el
// servidor (1RM de dominadas y fondos, D3) y, en el 13e, la web y la app (gráfica y fuerza relativa).

// Los mismos límites que tenía User.peso: el modelo PesoCorporal y User los leen de aquí.
export const LIMITES_PESO = { min: 20, max: 400 };

// Un día "2026-12-04" → ese día a las 00:00 UTC, o null si no es una fecha real.
//
// El registro es de un DÍA, no de un instante, y se guarda como su medianoche en UTC: así "un
// registro por día" es un índice único simple. La regla de abajo lo compara con el instante de la
// sesión, así que una sesión entre las 00:00 y las 01:00 (o 02:00 en verano) de Madrid usa el
// registro del día anterior. Se acepta: el peso no cambia de forma apreciable de un día a otro, y
// tener en cuenta la zona complicaría el modelo sin cambiar ningún resultado. Para mostrarlo, el
// cliente tiene que leer la fecha en UTC (timeZone: 'UTC'), no en su zona.
export const diaUTC = (texto) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto ?? '').trim());
  if (!m) return null;
  const fecha = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // Date.UTC pasa el 31 de febrero al 3 de marzo: si no da el mismo día, no era una fecha real.
  if (fecha.getUTCDate() !== +m[3] || fecha.getUTCMonth() !== +m[2] - 1) return null;
  return fecha;
};

// El día UTC de un instante (por defecto, ahora), a las 00:00 UTC.
export const diaUTCDe = (instante = new Date()) => {
  const d = new Date(instante);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// ¿Qué peso corresponde a una fecha? `registros`: los del usuario, [{ fecha, kg }] ordenados de más
// antiguo a más reciente.
//   - El último registro en esa fecha o antes (en escalón: no se interpola entre dos registros,
//     porque inventaría un dato que nadie ha medido).
//   - Antes del primer registro, el primero, marcado como aproximado (se avisa al mostrarlo).
//   - Sin registros, null: los ejercicios que suman el peso corporal se quedan sin 1RM.
// Devuelve { kg, aproximado } o null. Búsqueda binaria: con años de registros diarios son ~11 pasos.
export const pesoEnFecha = (registros, fecha) => {
  if (!registros?.length) return null;
  const t = new Date(fecha).getTime();
  let bajo = 0;
  let alto = registros.length - 1;
  let encontrado = -1;
  while (bajo <= alto) {
    const medio = (bajo + alto) >> 1;
    if (new Date(registros[medio].fecha).getTime() <= t) {
      encontrado = medio;
      bajo = medio + 1;
    } else {
      alto = medio - 1;
    }
  }
  if (encontrado === -1) return { kg: registros[0].kg, aproximado: true };
  return { kg: registros[encontrado].kg, aproximado: false };
};
