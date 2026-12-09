// Los intervalos de tiempo de la app (bloque 20, tarjeta Intervalos del design system): UNA lista para
// los grupos de Inicio, Fuerza, Volumen y los widgets de peso corporal y frecuencia, con la misma
// etiqueta y el mismo cálculo de la fecha en todas partes, y el intervalo Personalizado (dos días).
// Antes, rangos.js (bloques 9 y 12c), con una lista distinta en cada sitio.
//
// La fecha de inicio la calcula el cliente con su reloj (el servidor no sabe en qué día está el
// usuario): por eso vive aquí y no en el servidor. El servidor usa la lista para validar.

import { sumarDias } from './planificador.js';

// La lista común. `valor` es lo que se guarda en los widgets (no se cambia nunca); `etiqueta`, la
// pastilla; `titulo`, el menú de los widgets y el lector de pantalla.
export const PERIODOS = [
  { valor: '1M', etiqueta: '1M', titulo: '1 mes' },
  { valor: '3M', etiqueta: '3M', titulo: '3 meses' },
  { valor: '6M', etiqueta: '6M', titulo: '6 meses' },
  { valor: '1A', etiqueta: '1A', titulo: '1 año' },
  { valor: 'TOTAL', etiqueta: 'Total', titulo: 'todo el historial' },
];

// El intervalo con fechas. En los widgets se guarda con `desde` y `hasta` ('AAAA-MM-DD').
export const PERSONALIZADO = 'PERSONALIZADO';

// Frecuencia semanal no tiene Total ni Personalizado (ideación del 20): sus semanas se leen de la
// actividad, que llega a un año.
export const PERIODOS_FRECUENCIA = PERIODOS.filter((p) => ['3M', '6M', '1A'].includes(p.valor));

// Lo que se guardaba antes del 20 y ya no está en la lista se corrige al leerlo, sin migración:
// con 1 semana el % no decía nada (1S → 1M) y 5 y 10 años los cubre Personalizado (→ Total).
const ANTIGUOS = { '1S': '1M', '5A': 'TOTAL', '10A': 'TOTAL' };
export const normalizarPeriodo = (valor) => ANTIGUOS[valor] ?? valor;

// Fecha de inicio de un periodo de la lista (ISO), o undefined para Total (o un valor desconocido:
// todo el historial). `ahora` se pasa para poder probarlo con una fecha fija.
export const desdeDePeriodo = (valor, ahora = new Date()) => {
  const fecha = new Date(ahora);
  switch (normalizarPeriodo(valor)) {
    case '1M':
      fecha.setMonth(fecha.getMonth() - 1);
      break;
    case '3M':
      fecha.setMonth(fecha.getMonth() - 3);
      break;
    case '6M':
      fecha.setMonth(fecha.getMonth() - 6);
      break;
    case '1A':
      fecha.setFullYear(fecha.getFullYear() - 1);
      break;
    default:
      return undefined; // TOTAL
  }
  return fecha.toISOString();
};

// --- Personalizado ---

const DIA = /^\d{4}-\d{2}-\d{2}$/;
// ¿Es 'AAAA-MM-DD' y un día que existe? (2026-02-30 no.)
export const esDia = (dia) => typeof dia === 'string' && DIA.test(dia) && new Date(`${dia}T00:00:00Z`).toISOString().slice(0, 10) === dia;

// El día de hoy en el reloj del dispositivo, 'AAAA-MM-DD'.
export const hoyLocal = (ahora = new Date()) =>
  `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;

// Lo que tiene de malo un intervalo personalizado, o null si vale. `hoy`: el día de hoy del usuario.
// El servidor lo comprueba sin `hoy` (no sabe en qué día está el usuario): solo el formato y el orden.
export const errorPersonalizado = ({ desde, hasta } = {}, hoy = null) => {
  if (!esDia(desde) || !esDia(hasta)) return 'Las fechas tienen que ser días válidos (AAAA-MM-DD)';
  if (desde > hasta) return 'Desde no puede ser posterior a Hasta';
  if (hoy && hasta > hoy) return 'Hasta no puede ser posterior a hoy';
  return null;
};

// Los dos instantes que se piden a la API para unos días del usuario: desde el principio de `desde`
// hasta el final de `hasta`, en la hora del dispositivo (como desdeDePeriodo).
export const limitesPersonalizado = ({ desde, hasta }) => {
  const [a, m, d] = desde.split('-').map(Number);
  const [a2, m2, d2] = hasta.split('-').map(Number);
  return { desde: new Date(a, m - 1, d).toISOString(), hasta: new Date(new Date(a2, m2 - 1, d2 + 1).getTime() - 1).toISOString() };
};

// En el día de hoy, el que pone una hoja de Personalizado al abrirse con un periodo de la lista: sus
// mismas fechas, para ajustar desde ahí (tarjeta Intervalos). Con Total, desde la primera sesión
// (`primerDia`); si no se sabe, null, y la hoja pone la primera sesión cuando la recibe.
export const diasDePeriodo = (valor, ahora = new Date(), primerDia = null) => {
  const desde = desdeDePeriodo(valor, ahora);
  return { desde: desde ? hoyLocal(new Date(desde)) : primerDia, hasta: hoyLocal(ahora) };
};

// --- Volumen: semanas enteras ---

// Como mucho, un año: el volumen se calcula al leer y así no crece con el historial (13d).
export const MAX_SEMANAS_PERSONALIZADO = 52;

// El lunes de la semana de un día ('AAAA-MM-DD').
export const lunesDeDia = (dia) => sumarDias(dia, -((new Date(`${dia}T00:00:00Z`).getUTCDay() + 6) % 7));

// Unas fechas de Volumen en lo que entiende GET /api/estadisticas/volumen: `semanas` (cuántas, de la
// semana de `desde` a la de `hasta`) y `semana` (cuántas semanas antes de la de hoy es la última).
// La semana de hoy no entra: va a medias y bajaría la media. Devuelve { semanas, semana } o
// { error } si no vale.
export const semanasPersonalizadas = ({ desde, hasta }, hoy) => {
  const error = errorPersonalizado({ desde, hasta }, hoy);
  if (error) return { error };
  const primera = lunesDeDia(desde);
  const ultima = lunesDeDia(hasta);
  const lunesHoy = lunesDeDia(hoy);
  if (ultima >= lunesHoy) return { error: 'La semana de hoy no cuenta: va a medias' };
  const semanasEntre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / (7 * 86400000));
  const semanas = semanasEntre(primera, ultima) + 1;
  if (semanas > MAX_SEMANAS_PERSONALIZADO) return { error: `Como mucho ${MAX_SEMANAS_PERSONALIZADO} semanas (un año)` };
  return { semanas, semana: semanasEntre(ultima, lunesHoy) };
};

// --- La hoja de Personalizado (tarjeta Intervalos), web y app ---

export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const DIAS_SEMANA_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

// "15 sept 2026" (sin año: "15 sept"). Los días son 'AAAA-MM-DD' y se leen como texto, sin zona.
export const textoDiaCorto = (dia, conAnio = true) =>
  `${Number(dia.slice(8, 10))} ${MESES_CORTOS[Number(dia.slice(5, 7)) - 1]}${conAnio ? ` ${dia.slice(0, 4)}` : ''}`;

// "15 sept – 2 dic 2026" o, si cruza de año, "15 sept 2025 – 2 dic 2026". `hoy`: con él, el año se
// quita cuando los dos días son de este año (el botón del menú de un widget, donde cabe menos).
export const textoDias = (desde, hasta, hoy = null) => {
  const mismoAnio = desde.slice(0, 4) === hasta.slice(0, 4);
  if (hoy && mismoAnio && hasta.slice(0, 4) === hoy.slice(0, 4)) return `${textoDiaCorto(desde, false)} – ${textoDiaCorto(hasta, false)}`;
  return mismoAnio ? `${textoDiaCorto(desde, false)} – ${textoDiaCorto(hasta)}` : `${textoDiaCorto(desde)} – ${textoDiaCorto(hasta)}`;
};

// Cuántos días van de `desde` a `hasta`, los dos incluidos.
export const diasEntre = (desde, hasta) => Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000) + 1;

// Tocar un día en el mes (David): va a la caja activa ('desde' o 'hasta'). Si Desde queda después
// de Hasta (o al revés), la otra se mueve al mismo día.
export const tocarDia = ({ desde, hasta }, activa, dia) => {
  if (activa === 'desde') return { desde: dia, hasta: hasta && dia > hasta ? dia : hasta };
  return { desde: desde && dia < desde ? dia : desde, hasta: dia };
};

// La caja activa después de tocar un día. Tras elegir Desde, pasa sola a Hasta: el segundo toque es
// Hasta, como se espera (David, al probarlo en el iPhone, 2026-12-09). Con Hasta, se queda en Hasta
// para poder ajustarlo; Desde se vuelve a elegir tocando su caja.
export const cajaTrasTocar = () => 'hasta';

// El subtítulo de la hoja en Volumen: tocar un día elige su semana, y sin avisarlo parecía un fallo
// (David, al probarlo en el iPhone).
export const AVISO_SEMANAS = 'En Volumen se eligen semanas enteras, de lunes a domingo';

// Lo que se marca en el mes: en Volumen (semanas), de su lunes al domingo de Hasta; si no, los días.
export const extremosMarcados = ({ desde, hasta }, semanas = false) => ({
  desde: desde && semanas ? lunesDeDia(desde) : desde,
  hasta: hasta && semanas ? sumarDias(lunesDeDia(hasta), 6) : hasta,
});

// Los días que se pueden tocar: ni futuros ni anteriores a la primera sesión (`primerDia`, o null si
// aún no hay: entonces, desde el 1 de enero del año pasado). En Volumen, semanas enteras sin la de hoy.
export const limitesHoja = ({ hoy, primerDia = null, semanas = false }) => {
  const primero = primerDia ?? `${Number(hoy.slice(0, 4)) - 1}-01-01`;
  return semanas ? { min: lunesDeDia(primero), max: sumarDias(lunesDeDia(hoy), -1) } : { min: primero, max: hoy };
};

// La caja Desde o Hasta: "15 sept 2026"; en Volumen, "lun 1 jun 2026" y "dom 29 nov 2026".
export const textoCaja = (dia, semanas = false) => {
  if (!dia) return null;
  if (!semanas) return textoDiaCorto(dia);
  return `${DIAS_SEMANA_CORTOS[new Date(`${dia}T00:00:00Z`).getUTCDay()]} ${textoDiaCorto(dia)}`;
};

// El resumen bajo el mes (dos líneas como mucho): { negrita, resto, aviso, valido }. `aviso`: el
// texto es un problema (se lee en blanco y Aplicar se desactiva).
export const resumenHoja = (dias, semanas = false) => {
  const { desde, hasta } = extremosMarcados(dias, semanas);
  if (!desde || !hasta) return { negrita: '', resto: 'Elige Desde y Hasta arriba y toca el día en el mes.', aviso: false, valido: false };
  if (!semanas) return { negrita: textoDias(desde, hasta), resto: ` · ${diasEntre(desde, hasta)} días`, aviso: false, valido: true };
  const n = Math.round(diasEntre(desde, hasta) / 7);
  if (n > MAX_SEMANAS_PERSONALIZADO) {
    return { negrita: '', resto: `${n} semanas: como mucho ${MAX_SEMANAS_PERSONALIZADO} (un año). Acerca las fechas.`, aviso: true, valido: false };
  }
  return { negrita: `${n} ${n === 1 ? 'semana completa' : 'semanas completas'}`, resto: ' · las series serán la media semanal.', aviso: false, valido: true };
};

// El mes de la hoja en 42 celdas (6 filas siempre, aunque tenga 5 o 4: la hoja no cambia de alto).
// Cada celda, el día 'AAAA-MM-DD' o null. `mes`: 0 = enero.
export const celdasDelMes = (anio, mes) => {
  const primero = `${anio}-${String(mes + 1).padStart(2, '0')}-01`;
  const hueco = (new Date(`${primero}T00:00:00Z`).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const celdas = Array(hueco).fill(null);
  for (let d = 0; d < total; d++) celdas.push(sumarDias(primero, d));
  while (celdas.length < 42) celdas.push(null);
  return celdas;
};

// Los días de lo que se está viendo en Volumen, para abrir la hoja con ellos: `semanas` semanas que
// acaban `semana` semanas antes de la de hoy (como el servidor: con más de una, al menos la pasada).
// La semana de hoy no se elige: una semana suelta de hoy abre con la pasada.
export const diasDeSemanas = (semanas, semana, hoy) => {
  const ultima = Math.max(semana, 1);
  const lunesUltima = sumarDias(lunesDeDia(hoy), -7 * ultima);
  return { desde: sumarDias(lunesUltima, -7 * (semanas - 1)), hasta: sumarDias(lunesUltima, 6) };
};

// Los instantes para la API de un rango guardado (widgets) o elegido: { desde, hasta } en ISO, o
// undefined en lo que no limite (Total, o el final de un periodo de la lista: hasta ahora).
export const limitesDeRango = (rango, dias = {}, ahora = new Date()) =>
  rango === PERSONALIZADO && dias.desde && dias.hasta ? limitesPersonalizado(dias) : { desde: desdeDePeriodo(rango, ahora), hasta: undefined };

// El texto de un rango en los menús de los widgets: el título ("3 meses"), o la etiqueta corta
// ("3M", `corto`), o los días si es Personalizado ("15 sept – 2 dic").
export const textoRango = (rango, dias = {}, { corto = false, hoy = hoyLocal() } = {}) => {
  if (rango === PERSONALIZADO && dias.desde && dias.hasta) return textoDias(dias.desde, dias.hasta, hoy);
  const p = PERIODOS.find((x) => x.valor === normalizarPeriodo(rango));
  if (!p) return '';
  return corto || p.valor === 'TOTAL' ? p.etiqueta : p.titulo;
};

// El primer día que necesita un rango ('AAAA-MM-DD'), o null si no tiene (Total): para pedir solo
// esos datos (los registros del widget Peso corporal).
export const primerDiaDeRango = (rango, dias = {}, ahora = new Date()) => {
  if (rango === PERSONALIZADO) return dias.desde ?? null;
  const desde = desdeDePeriodo(rango, ahora);
  return desde ? hoyLocal(new Date(desde)) : null;
};
