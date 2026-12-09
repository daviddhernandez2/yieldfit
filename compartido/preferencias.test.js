// Pruebas de las preferencias de la cuenta (bloque 13, D7). Sin dependencias: desde la raíz,
//   node compartido/preferencias.test.js

import { FIJAS_EN_LITE, OPCIONES_MODO, MODO_POR_DEFECTO, PREFERENCIAS_POR_DEFECTO, errorPreferencias, preferenciasEfectivas } from './preferencias.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// --- Valores por defecto ---
ok('Pro por defecto', MODO_POR_DEFECTO, 'pro');
ok('por defecto: Pro, sin esfuerzo, con calentamientos, sin perfil y sin lugar',
  PREFERENCIAS_POR_DEFECTO, { modo: 'pro', esfuerzo: 'no', tipoSerie: true, perfilResistencia: false, lugar: false });
ok('una cuenta antigua (sin preferencias) ve los valores por defecto', preferenciasEfectivas(undefined), PREFERENCIAS_POR_DEFECTO);
ok('una cuenta con solo el esfuerzo (bloque 5c) completa el resto',
  preferenciasEfectivas({ esfuerzo: 'rpe' }), { modo: 'pro', esfuerzo: 'rpe', tipoSerie: true, perfilResistencia: false, lugar: false });

// --- Lite fija; Pro abre; al volver se recupera ---
const enPro = { modo: 'pro', esfuerzo: 'rir', tipoSerie: false, perfilResistencia: true, lugar: true };
ok('en Pro se ven las guardadas', preferenciasEfectivas(enPro), enPro);
ok('en Lite: sin esfuerzo, calentamientos, perfil ni lugar',
  preferenciasEfectivas({ ...enPro, modo: 'lite' }), { modo: 'lite', esfuerzo: 'no', tipoSerie: false, perfilResistencia: false, lugar: false });
ok('las fijas de Lite son esfuerzo, calentamientos, perfil y lugar', FIJAS_EN_LITE, { esfuerzo: 'no', tipoSerie: false, perfilResistencia: false, lugar: false });
const guardadas = { ...enPro, modo: 'lite' };
preferenciasEfectivas(guardadas);
ok('calcular lo que se ve no toca lo guardado (al volver a Pro se recupera)', guardadas, { ...enPro, modo: 'lite' });

// --- Validar un cambio ---
ok('un cambio válido de una sola preferencia', errorPreferencias({ modo: 'lite' }), null);
ok('varias a la vez', errorPreferencias({ esfuerzo: 'rpe', tipoSerie: false, perfilResistencia: true }), null);
ok('false es un valor, no "no viene"', errorPreferencias({ tipoSerie: false }), null);
ok('modo no válido', errorPreferencias({ modo: 'basico' }), 'modo tiene que ser uno de: lite, pro');
ok('un booleano como texto no vale', errorPreferencias({ perfilResistencia: 'false' }), 'perfilResistencia tiene que ser true o false');
ok('0 no es false', errorPreferencias({ tipoSerie: 0 }), 'tipoSerie tiene que ser true o false');
ok('null no vale (no hay "sin preferencia")', errorPreferencias({ modo: null }), 'modo tiene que ser uno de: lite, pro');
ok('una clave desconocida se rechaza (errata)', errorPreferencias({ tiposerie: true }), 'Preferencia desconocida: tiposerie');
ok('sin ninguna', errorPreferencias({}), 'Indica al menos una preferencia: modo, esfuerzo, tipoSerie, perfilResistencia, lugar');
ok('el lugar se activa con un booleano', errorPreferencias({ lugar: true }), null);
ok('el lugar como texto no vale', errorPreferencias({ lugar: 'si' }), 'lugar tiene que ser true o false');
ok('sin cuerpo', errorPreferencias(undefined), 'Faltan las preferencias');
ok('un array no es un cambio', errorPreferencias([]), 'Faltan las preferencias');

ok('cada modo tiene su línea de ayuda', OPCIONES_MODO.every((o) => o.ayuda.length > 0), true);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
