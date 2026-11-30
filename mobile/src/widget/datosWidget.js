// Ruta relativa y no el alias @compartido: así también la entienden las pruebas con node.
import { textosRacha } from '../../../compartido/actividad.js';

// Datos del widget Racha de la pantalla de inicio (bloque 12a, paso 5). Funciones puras, con
// pruebas en datosWidget.test.js; el envío al widget, en src/widget/index.js.
//
// El widget no calcula nada: pinta lo que la app le deja escrito (lo guarda Expo en el App Group,
// una carpeta que comparten la app y su extensión). Por eso aquí se prepara todo en texto.
//
// Problema: el widget solo se entera de algo cuando la app se lo dice, y la racha cambia sola el
// lunes aunque no abras la app (la semana nueva empieza sin entrenar). Solución: además de lo de
// ahora, se deja programado lo que tocará el lunes a las 00:00 (una "línea de tiempo" de iOS), y
// el sistema cambia el widget a esa hora sin despertar la app.

// Cuántas semanas pinta el tamaño mediano (círculos de 12 con 8 de hueco caben 8 holgadas).
export const SEMANAS_WIDGET = 8;

// Lunes siguiente a las 00:00, en la hora local del móvil.
export const lunesSiguiente = (ahora) => {
  const d = new Date(ahora);
  d.setHours(0, 0, 0, 0);
  const diasHastaLunes = ((8 - d.getDay()) % 7) || 7; // getDay: 0 domingo … 1 lunes
  d.setDate(d.getDate() + diasHastaLunes);
  return d;
};

// La actividad tal como será el lunes que viene si no entrenas antes (lo mismo que calcularía el
// servidor ese día): si ya entrenaste esta semana, la racha sigue pero en riesgo; si no, se rompe.
export const actividadDelLunes = (actividad, inicioLunes) => {
  const { racha } = actividad;
  const siguiente =
    racha.estado === 'activa'
      ? { ...racha, estado: 'enRiesgo' }
      : { semanas: 0, masDe: false, estado: 'rota' };
  return {
    semanas: [...actividad.semanas.slice(1), { inicio: inicioLunes, sesiones: 0, segundos: 0 }],
    racha: siguiente,
  };
};

// Expo guarda las props en las preferencias compartidas de iOS (UserDefaults del App Group), que no
// admiten null: con uno, todo el guardado falla. Los textos de la web usan null para "no hay"
// (p. ej. pie: null en M), así que se quitan esos campos; para el widget, ausente y null son lo mismo.
const sinNulos = (valor) => JSON.parse(JSON.stringify(valor, (_clave, v) => (v === null ? undefined : v)));

// Lo que recibe el widget: los textos de los dos tamaños (los mismos de la web, en compartido/) y
// las últimas semanas como círculos. Sin actividad (sesión cerrada), pide iniciar sesión.
export const propsWidget = (actividad) => {
  if (!actividad) return { conSesion: false };
  const semanas = actividad.semanas.slice(-SEMANAS_WIDGET).map((s) => s.sesiones > 0);
  return sinNulos({
    conSesion: true,
    estado: actividad.racha.estado,
    pequeno: textosRacha(actividad.racha, 'P'),
    mediano: textosRacha(actividad.racha, 'M'),
    semanas,
  });
};

// La línea de tiempo: ahora, y el lunes que viene. Fechas como Date (el widget las recibe así).
export const lineaDeTiempo = (actividad, ahora) => {
  if (!actividad) return [{ date: new Date(ahora), props: propsWidget(null) }];
  const lunes = lunesSiguiente(ahora);
  const inicio = `${lunes.getFullYear()}-${String(lunes.getMonth() + 1).padStart(2, '0')}-${String(lunes.getDate()).padStart(2, '0')}`;
  return [
    { date: new Date(ahora), props: propsWidget(actividad) },
    { date: lunes, props: propsWidget(actividadDelLunes(actividad, inicio)) },
  ];
};
