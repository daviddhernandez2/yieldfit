// Preferencias de la cuenta (bloque 13, D7; vision.md, "Dos modos: Lite y Pro"). Fuente de verdad
// única: el modelo User valida con esto, el controlador lo usa para aceptar cambios, y la web y la
// app calculan con preferenciasEfectivas qué se muestra. El esfuerzo tiene sus opciones en
// esfuerzo.js (bloque 5c); aquí solo se reúnen.
//
// Lo guardado y lo que se ve son dos cosas:
//   - Lo GUARDADO es lo que el usuario eligió en Pro. Cambiar a Lite no lo toca, así que al volver a
//     Pro se recupera tal cual (principio 3 del modo).
//   - Lo que SE VE sale de preferenciasEfectivas: en Lite, las preferencias de la D7 toman valores
//     fijos (FIJAS_EN_LITE); en Pro, las guardadas.

import { ESFUERZO_POR_DEFECTO, VALORES_ESFUERZO } from './esfuerzo.js';

// El modo de interfaz. Pro por defecto, también en las cuentas nuevas (David, 2026-12-04; confirmado
// al cerrar el 13e, 0082). Se aplica al leer: cambiarlo cambiaría también a quien nunca eligió modo.
// Se vuelve a mirar en el lanzamiento (15).
// `ayuda`: la línea que explica el modo elegido, bajo las píldoras del perfil (web y app).
export const OPCIONES_MODO = [
  { value: 'lite', label: 'Lite', ayuda: 'Registrar rápido y ver lo esencial. Lo que apuntes vale igual en Pro.' },
  { value: 'pro', label: 'Pro', ayuda: 'Todos los ajustes: esfuerzo por serie, músculos, perfil de resistencia y más.' },
];
export const VALORES_MODO = OPCIONES_MODO.map((o) => o.value);
export const MODO_POR_DEFECTO = 'pro';

// Valores por defecto de cada preferencia. Se aplican al leer (Mongoose), sin migración.
export const PREFERENCIAS_POR_DEFECTO = {
  modo: MODO_POR_DEFECTO,
  esfuerzo: ESFUERZO_POR_DEFECTO,
  // Marcar una serie como calentamiento (D1, se recoge en el 13c).
  tipoSerie: true,
  // El campo del formulario del ejercicio y la gráfica de perfiles en Volumen (D11).
  perfilResistencia: false,
  // Apuntar dónde se entrena y filtrar Volumen y Fuerza por lugar (bloque 19).
  lugar: false,
};

// En Lite: sin RPE/RIR, sin marcar calentamientos (13c, decisión B), sin perfil de resistencia
// (tabla de vision.md) y sin lugar (bloque 19). Lo ya marcado se conserva: en Lite solo no se ve ni
// se puede marcar.
export const FIJAS_EN_LITE = { esfuerzo: 'no', tipoSerie: false, perfilResistencia: false, lugar: false };

// Lo que ve el usuario: las guardadas (con sus valores por defecto) y, en Lite, las fijas encima.
// `preferencias` puede venir incompleta o sin definir (una cuenta antigua).
export const preferenciasEfectivas = (preferencias) => {
  const guardadas = { ...PREFERENCIAS_POR_DEFECTO, ...(preferencias ?? {}) };
  return guardadas.modo === 'lite' ? { ...guardadas, ...FIJAS_EN_LITE } : guardadas;
};

// Qué valores acepta cada preferencia. Los booleanos tienen que ser booleanos de verdad: "false"
// (texto) o 0 no valen, para que nunca dependa de que un valor sea verdadero o falso.
const VALIDAS = {
  modo: (v) => VALORES_MODO.includes(v),
  esfuerzo: (v) => VALORES_ESFUERZO.includes(v),
  tipoSerie: (v) => typeof v === 'boolean',
  perfilResistencia: (v) => typeof v === 'boolean',
  lugar: (v) => typeof v === 'boolean',
};
export const CAMPOS_PREFERENCIAS = Object.keys(VALIDAS);

const MENSAJES = {
  modo: `modo tiene que ser uno de: ${VALORES_MODO.join(', ')}`,
  esfuerzo: `esfuerzo tiene que ser uno de: ${VALORES_ESFUERZO.join(', ')}`,
  tipoSerie: 'tipoSerie tiene que ser true o false',
  perfilResistencia: 'perfilResistencia tiene que ser true o false',
  lugar: 'lugar tiene que ser true o false',
};

// Valida un cambio de preferencias (el cuerpo de PUT /api/auth/me/preferencias). Devuelve el
// mensaje de error o null. Un campo "viene" si está como clave (Object.hasOwn), no por su valor.
// Hace falta al menos uno conocido; los desconocidos se rechazan, para que una errata
// ("tiposerie") no parezca guardada.
export const errorPreferencias = (cambios) => {
  if (!cambios || typeof cambios !== 'object' || Array.isArray(cambios)) return 'Faltan las preferencias';
  const claves = Object.keys(cambios);
  const desconocidas = claves.filter((c) => !CAMPOS_PREFERENCIAS.includes(c));
  if (desconocidas.length) return `Preferencia desconocida: ${desconocidas.join(', ')}`;
  if (claves.length === 0) return `Indica al menos una preferencia: ${CAMPOS_PREFERENCIAS.join(', ')}`;
  const mal = CAMPOS_PREFERENCIAS.find((c) => Object.hasOwn(cambios, c) && !VALIDAS[c](cambios[c]));
  return mal ? MENSAJES[mal] : null;
};
