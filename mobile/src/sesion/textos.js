// Textos de la sesión activa en la app que no están en la web (bloque 12). Puras: pruebas en
// textos.test.js.

// Rutas relativas y no el alias @compartido: así textos.test.js se ejecuta con node, sin Metro.
import { esCalentamiento } from '../../../compartido/series.js';
import { numerosDeSerie } from '../../../compartido/sesionActiva.js';
import { totalSeries } from '../../../compartido/historial.js';

// "serie 2" o "calentamiento 1": cada grupo se numera por su cuenta (13c).
const nombreSerie = (sets, j) => `${esCalentamiento(sets[j]) ? 'calentamiento' : 'serie'} ${numerosDeSerie(sets)[j]}`;

// Lo que se hace después del descanso, para la Live Activity y el aviso ("Siguiente: …"): la
// próxima serie sin hacer de ese ejercicio y, si ya no quedan, el siguiente ejercicio con series
// por hacer. Si no queda nada, "Terminar la sesión".
export const textoSiguiente = (sesion, exerciseIndex, setIndex) => {
  const ej = sesion.ejercicios[exerciseIndex];
  const resto = ej.sets.findIndex((s, j) => j > setIndex && !s.completada);
  if (resto !== -1) return `${ej.exerciseNombre} · ${nombreSerie(ej.sets, resto)}`;
  for (let i = 1; i <= sesion.ejercicios.length; i++) {
    const otro = sesion.ejercicios[(exerciseIndex + i) % sesion.ejercicios.length];
    if (otro.bloqueado) continue;
    const pendiente = otro.sets.findIndex((s) => !s.completada);
    if (pendiente !== -1) return `${otro.exerciseNombre} · ${nombreSerie(otro.sets, pendiente)}`;
  }
  return 'Terminar la sesión';
};

// "Pecho · Máquinas" bajo el nombre del ejercicio: con las opciones del servidor (tildes) si han
// llegado; si no, el valor guardado tal cual. Sin grupo, nada. Como en la web (NombreEjercicio), si
// el tipo dice lo mismo que el grupo ("Cardio · Cardio"), una vez.
export const lineaGrupoTipo = (ej, opciones, etiquetaDe) => {
  const texto = (lista, valor) => (valor && opciones ? etiquetaDe(lista, valor) : valor);
  const grupo = texto(opciones?.gruposMusculares, ej.grupoMuscular);
  const tipo = texto(opciones?.tipos, ej.tipo);
  return [grupo, tipo !== grupo ? tipo : null].filter(Boolean).join(' · ');
};

// La línea de un entreno de la bandeja ("Por subir", bloque 14): cuándo y cuántas series.
// "Hoy, 10:40 · 18 series", "Ayer, 19:05 · 1 serie" o "lun 7 dic, 09:30 · 16 series". fecha, la del
// envío (ISO); ahora, en milisegundos.
export const textoPorSubir = (envio, ahora = Date.now()) => {
  const d = new Date(envio.fecha);
  const hoy = new Date(ahora);
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const dia =
    d.toDateString() === hoy.toDateString() ? 'Hoy'
    : d.toDateString() === ayer.toDateString() ? 'Ayer'
    : d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', '');
  const n = totalSeries(envio);
  return `${dia}, ${hora} · ${n} ${n === 1 ? 'serie' : 'series'}`;
};
