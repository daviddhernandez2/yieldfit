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
// (`primerDia`, o hoy si no hay).
export const diasDePeriodo = (valor, ahora = new Date(), primerDia = null) => {
  const hoy = hoyLocal(ahora);
  const desde = desdeDePeriodo(valor, ahora);
  return { desde: desde ? hoyLocal(new Date(desde)) : (primerDia ?? hoy), hasta: hoy };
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
