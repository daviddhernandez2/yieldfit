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

// --- La tarjeta de Peso corporal del Perfil (bloque 13b), web y app ---

// "AAAA-MM-DD" de un registro (guardado como medianoche UTC): se lee en UTC, nunca en la zona del
// dispositivo, o en América saldría el día anterior.
export const textoDia = (fecha) => new Date(fecha).toISOString().slice(0, 10);

// "Hoy" en la zona del dispositivo, como "AAAA-MM-DD": es el día que el usuario entiende por hoy, y
// por eso lo manda el cliente al registrar (el servidor no sabe su zona).
export const hoyLocal = (ahora = new Date()) => {
  const dos = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
};

// El registro de un día ("AAAA-MM-DD"), si lo hay: para avisar de que guardar lo sustituye (D4).
export const registroDelDia = (registros, dia) => registros.find((r) => textoDia(r.fecha) === dia) ?? null;

// Los últimos `n` registros, del más reciente al más antiguo, cada uno con su variación respecto al
// anterior en el tiempo (null en el primero de todos). `registros`: de más antiguo a más reciente,
// como los devuelve GET /api/peso-corporal.
export const ultimosConVariacion = (registros, n = registros.length) =>
  registros
    .map((r, i) => ({ ...r, variacion: i === 0 ? null : Math.round((r.kg - registros[i - 1].kg) * 10) / 10 }))
    .slice(-n)
    .reverse();

// Los registros de las últimas `semanas` (la gráfica de Pro: 12), contadas desde hoy.
export const registrosDeSemanas = (registros, semanas = 12, ahora = new Date()) => {
  const desde = inicioDeSemanas(semanas, ahora);
  return registros.filter((r) => new Date(r.fecha) >= desde);
};

// El primer día de las últimas `semanas`, a medianoche UTC como los registros.
export const inicioDeSemanas = (semanas = 12, ahora = new Date()) => {
  const desde = diaUTCDe(ahora);
  desde.setUTCDate(desde.getUTCDate() - semanas * 7);
  return desde;
};

// Ese día como "AAAA-MM-DD", para pedir solo esos registros (GET /api/peso-corporal?desde=…): el
// widget del Dashboard no necesita años de historial. El mismo corte que registrosDeSemanas.
export const desdeSemanas = (semanas = 12, ahora = new Date()) => textoDia(inicioDeSemanas(semanas, ahora));

// --- Revisión del 2026-12-07 (design system, tarjeta Perfil) ---

// Ayer en la zona del dispositivo, como "AAAA-MM-DD" (botón "Ayer" del registro rápido).
export const ayerLocal = (ahora = new Date()) => {
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  return hoyLocal(ayer);
};

// Cuándo es un registro para la persona: "Hoy", "Ayer" o null (entonces se escribe la fecha). Se
// compara el día del registro (UTC) con hoy y ayer en la zona del dispositivo.
export const diaRelativo = (fecha, ahora = new Date()) => {
  const dia = textoDia(fecha);
  if (dia === hoyLocal(ahora)) return 'Hoy';
  if (dia === ayerLocal(ahora)) return 'Ayer';
  return null;
};

// La tendencia junto a la fecha ("↘ 1,2 kg en 12 semanas"): lo que ha cambiado el peso entre el primer y el
// último registro de las últimas `semanas`, redondeado a 0,1. null con menos de dos registros en
// ese tiempo (no hay tendencia que enseñar). Es neutra a propósito: subir o bajar de peso no es ni
// bueno ni malo (la interfaz no la pinta en verde ni en rojo).
export const tendenciaPeso = (registros, semanas = 12, ahora = new Date()) => {
  const tramo = registrosDeSemanas(registros, semanas, ahora);
  if (tramo.length < 2) return null;
  return Math.round((tramo.at(-1).kg - tramo[0].kg) * 10) / 10;
};

// El registro rápido: − y + de 0,1 en 0,1, dentro de los límites, sin arrastrar decimales de coma
// flotante (78,4 + 0,1 tiene que dar 78,5 y no 78,50000001).
export const PASO_PESO = 0.1;
export const pasoPeso = (kg, direccion) => {
  const siguiente = Math.round((kg + direccion * PASO_PESO) * 10) / 10;
  return Math.min(LIMITES_PESO.max, Math.max(LIMITES_PESO.min, siguiente));
};

// Las marcas de mes bajo la gráfica: el índice del primer registro de cada mes (en UTC, como el
// día del registro), con el mes en corto ("sept", "oct"). La gráfica las coloca bajo ese punto.
export const mesesDeRegistros = (registros) => {
  const marcas = [];
  let anterior = null;
  registros.forEach((r, indice) => {
    const d = new Date(r.fecha);
    const clave = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (clave === anterior) return;
    anterior = clave;
    marcas.push({ indice, mes: d.toLocaleDateString('es-ES', { timeZone: 'UTC', month: 'short' }).replace('.', '') });
  });
  return marcas;
};

// --- Textos de las fechas de los registros (web y app, 13b) ---
// El registro es un día, no un instante: se lee en UTC (textoDia), nunca en la zona del móvil.

// "27 nov" (y el año si no es el de `ahora`): la fecha corta de un registro.
export const fechaRegistro = (fecha, ahora = new Date()) => {
  const d = new Date(fecha);
  const otroAnio = d.getUTCFullYear() !== ahora.getFullYear();
  return d.toLocaleDateString('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(otroAnio && { year: 'numeric' }) }).replace('.', '');
};

// "vie": el día de la semana, en gris junto a la fecha de cada fila.
export const diaSemanaRegistro = (fecha) =>
  new Date(fecha).toLocaleDateString('es-ES', { timeZone: 'UTC', weekday: 'short' }).replace('.', '');

// "Hoy", "Ayer" o "27 nov": lo que se lee en la fila.
export const cuandoRegistro = (fecha, ahora = new Date()) => diaRelativo(fecha, ahora) ?? fechaRegistro(fecha, ahora);

// --- El widget Peso corporal del Dashboard (13e) ---

// La media móvil de los últimos `n` registros (la línea blanca del widget): para cada registro, la
// media de él y los n − 1 anteriores, o de los que haya al principio. Quita el ruido del día a día
// (agua, sal, la hora de la báscula) sin esconder la tendencia. Por registros y no por días: quien
// se pesa dos veces por semana tiene una media de 7 registros, no de 7 días casi vacíos.
export const mediaMovil = (registros, n = 7) =>
  registros.map((_, i) => {
    const tramo = registros.slice(Math.max(0, i - n + 1), i + 1);
    return tramo.reduce((suma, r) => suma + r.kg, 0) / tramo.length;
  });

// Qué meses de `mesesDeRegistros` se escriben bajo la gráfica: el último siempre y, hacia atrás,
// cada uno que quede a `minimo` px del último escrito (si no, "nov" y "dic" se pisan). Se compara
// con el último ESCRITO, no con el siguiente: con un año en un widget M (bloque 20), los meses están
// todos a menos de 32 px del siguiente y, si no, solo quedaría "dic". `x(indice)`: la posición en px
// del registro de ese índice. Lo usa también Frecuencia semanal, con sus semanas.
export const mesesQueCaben = (marcas, x, minimo = 32) => {
  const escritos = [];
  for (let k = marcas.length - 1; k >= 0; k--) {
    if (escritos.length === 0 || x(escritos[0].indice) - x(marcas[k].indice) >= minimo) escritos.unshift(marcas[k]);
  }
  return escritos;
};

// --- El rango del widget (bloque 20) ---

// Los registros entre dos días 'AAAA-MM-DD' (incluidos; sin uno de ellos, sin ese límite). El día
// de cada registro, en UTC (textoDia), como siempre.
export const registrosEntre = (registros, desde, hasta) =>
  registros.filter((r) => {
    const dia = textoDia(r.fecha);
    return (!desde || dia >= desde) && (!hasta || dia <= hasta);
  });

// Lo que ha cambiado el peso entre el primer y el último registro de un tramo, redondeado a 0,1;
// null con menos de dos (como tendenciaPeso, pero del tramo ya elegido).
export const cambioPeso = (tramo) => (tramo.length < 2 ? null : Math.round((tramo.at(-1).kg - tramo[0].kg) * 10) / 10);
