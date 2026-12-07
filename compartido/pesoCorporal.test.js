// Pruebas de compartido/pesoCorporal.js. Sin dependencias: desde la raíz,
//   node compartido/pesoCorporal.test.js
import assert from 'node:assert/strict';
import { diaUTC, diaUTCDe, hoyLocal, pesoEnFecha, registroDelDia, registrosDeSemanas, textoDia, ultimosConVariacion } from './pesoCorporal.js';

// diaUTC
assert.equal(diaUTC('2026-12-04').toISOString(), '2026-12-04T00:00:00.000Z');
assert.equal(diaUTC(' 2024-02-29 ').toISOString(), '2024-02-29T00:00:00.000Z');
assert.equal(diaUTC('2026-02-31'), null);
assert.equal(diaUTC('2026-13-01'), null);
assert.equal(diaUTC('2026-12-04T10:00:00Z'), null);
assert.equal(diaUTC('4/12/2026'), null);
assert.equal(diaUTC(undefined), null);

// diaUTCDe
assert.equal(diaUTCDe(new Date('2026-12-04T23:30:00Z')).toISOString(), '2026-12-04T00:00:00.000Z');

// pesoEnFecha
const r = [
  { fecha: diaUTC('2026-01-01'), kg: 80 },
  { fecha: diaUTC('2026-02-01'), kg: 78 },
  { fecha: diaUTC('2026-03-01'), kg: 79 },
];
assert.equal(pesoEnFecha([], new Date()), null);
assert.equal(pesoEnFecha(undefined, new Date()), null);
// Antes del primero: el primero, aproximado.
assert.deepEqual(pesoEnFecha(r, '2025-12-20T10:00:00Z'), { kg: 80, aproximado: true });
// El mismo día del registro (después de las 00:00 UTC) ya lo usa.
assert.deepEqual(pesoEnFecha(r, '2026-02-01T18:00:00Z'), { kg: 78, aproximado: false });
// En escalón: entre dos registros, el anterior, sin interpolar.
assert.deepEqual(pesoEnFecha(r, '2026-02-28T18:00:00Z'), { kg: 78, aproximado: false });
assert.deepEqual(pesoEnFecha(r, '2026-01-15T18:00:00Z'), { kg: 80, aproximado: false });
// Después del último: el último.
assert.deepEqual(pesoEnFecha(r, '2027-06-01T00:00:00Z'), { kg: 79, aproximado: false });
// Un solo registro.
assert.deepEqual(pesoEnFecha([r[1]], '2026-01-15T00:00:00Z'), { kg: 78, aproximado: true });
assert.deepEqual(pesoEnFecha([r[1]], '2026-02-15T00:00:00Z'), { kg: 78, aproximado: false });

// --- Tarjeta del Perfil ---
const reg = [
  { _id: 'a', fecha: '2026-09-01T00:00:00.000Z', kg: 80 },
  { _id: 'b', fecha: '2026-11-20T00:00:00.000Z', kg: 79.6 },
  { _id: 'c', fecha: '2026-12-01T00:00:00.000Z', kg: 80.1 },
];
assert.equal(textoDia(reg[0].fecha), '2026-09-01', 'el día se lee en UTC');
assert.equal(hoyLocal(new Date(2026, 0, 5, 23, 30)), '2026-01-05', 'hoy, en la zona del dispositivo');
assert.equal(registroDelDia(reg, '2026-11-20')._id, 'b');
assert.equal(registroDelDia(reg, '2026-11-21'), null);
assert.deepEqual(ultimosConVariacion(reg, 2).map((r) => [r._id, r.variacion]), [['c', 0.5], ['b', -0.4]], 'los más recientes primero, con la variación');
assert.equal(ultimosConVariacion(reg).at(-1).variacion, null, 'el primero de todos, sin variación');
assert.deepEqual(ultimosConVariacion([], 3), []);
assert.deepEqual(registrosDeSemanas(reg, 12, new Date('2026-12-07T10:00:00Z')).map((r) => r._id), ['b', 'c'], '12 semanas atrás');

console.log('pesoCorporal.test.js: todo bien');
