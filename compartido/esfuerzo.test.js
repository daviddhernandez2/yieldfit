// Pruebas de compartido/esfuerzo.js. Sin dependencias: desde la raíz,
//   node compartido/esfuerzo.test.js
import assert from 'node:assert/strict';
import { esRpeValido, formatEsfuerzo, rpeARir, seMuestra, valorEsfuerzo, valoresEsfuerzo } from './esfuerzo.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('vacío vale (el esfuerzo es opcional)', [esRpeValido(undefined), esRpeValido(null)], [true, true]);
ok('de 1 a 10 en pasos de 0,5 (19 valores)', Array.from({ length: 19 }, (_, i) => 1 + i * 0.5).every(esRpeValido), true);
ok('fuera del rango', [esRpeValido(0.5), esRpeValido(0), esRpeValido(10.5), esRpeValido(-1)], [false, false, false, false]);
ok('fuera del paso de 0,5', [esRpeValido(8.25), esRpeValido(7.1)], [false, false]);
ok('no es un número', [esRpeValido('8'), esRpeValido(NaN), esRpeValido(Infinity), esRpeValido({})], [false, false, false, false]);

// Conversión y formato (antes en el cliente). Con assert: si falla, se para con el error.
// El rango llega del servidor; aquí, el mismo que manda hoy (solo para probar).
const RANGO = { min: 1, max: 10, paso: 0.5 };

assert.equal(rpeARir(8.5), 1.5);
assert.equal(rpeARir(10), 0);
assert.deepEqual([seMuestra('rpe'), seMuestra('rir'), seMuestra('no'), seMuestra(undefined)], [true, true, false, false]);

assert.equal(formatEsfuerzo(8.5, 'rpe'), 'RPE 8,5');
assert.equal(formatEsfuerzo(8.5, 'rir'), 'RIR 1,5');
assert.equal(formatEsfuerzo(8, 'rpe'), 'RPE 8');
assert.equal(formatEsfuerzo(10, 'rir'), 'RIR 0');
assert.equal(formatEsfuerzo(8, 'no'), ''); // "no mostrar": nada, aunque haya dato
assert.equal(formatEsfuerzo(undefined, 'rpe'), '');
assert.equal(formatEsfuerzo(null, 'rir'), '');
assert.equal(valorEsfuerzo(7.5, 'rpe'), '7,5');
assert.equal(valorEsfuerzo(7.5, 'no'), null);

const rpe = valoresEsfuerzo(RANGO, 'rpe');
assert.equal(rpe.length, 19);
assert.deepEqual(rpe.slice(0, 3).map((v) => v.etiqueta), ['1', '1,5', '2']);
assert.deepEqual(rpe.slice(-3).map((v) => v.etiqueta), ['9', '9,5', '10']);
const rir = valoresEsfuerzo(RANGO, 'rir');
assert.deepEqual(rir.slice(0, 3).map((v) => v.etiqueta), ['9', '8,5', '8']);
assert.deepEqual(rir.slice(-3).map((v) => v.etiqueta), ['1', '0,5', '0']);
assert.deepEqual(rir.map((v) => v.rpe), rpe.map((v) => v.rpe)); // se guarda siempre el RPE
// Otro rango (si el servidor lo cambiara): sale solo, sin tocar el cliente.
assert.deepEqual(valoresEsfuerzo({ min: 7, max: 10, paso: 1 }, 'rpe').map((v) => v.rpe), [7, 8, 9, 10]);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
