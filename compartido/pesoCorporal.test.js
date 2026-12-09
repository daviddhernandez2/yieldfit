// Pruebas de compartido/pesoCorporal.js. Sin dependencias: desde la raíz,
//   node compartido/pesoCorporal.test.js
import assert from 'node:assert/strict';
import { diaUTC, diaUTCDe, hoyLocal, pesoEnFecha, registroDelDia, registrosDeSemanas, textoDia, ultimosConVariacion, ayerLocal, diaRelativo, tendenciaPeso, pasoPeso, mesesDeRegistros, fechaRegistro, diaSemanaRegistro, cuandoRegistro, mediaMovil, mesesQueCaben, desdeSemanas, registrosEntre, cambioPeso } from './pesoCorporal.js';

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

// --- Revisión del 2026-12-07 ---
const ahoraT = new Date(2026, 11, 7, 10, 0); // 7 dic, 10:00 en la zona del dispositivo
assert.equal(ayerLocal(new Date(2026, 0, 1, 9)), '2025-12-31', 'ayer cruza el año');
assert.equal(diaRelativo('2026-12-07T00:00:00.000Z', ahoraT), 'Hoy');
assert.equal(diaRelativo('2026-12-06T00:00:00.000Z', ahoraT), 'Ayer');
assert.equal(diaRelativo('2026-12-01T00:00:00.000Z', ahoraT), null);
assert.equal(tendenciaPeso(reg, 12, new Date('2026-12-07T10:00:00Z')), 0.5, 'del primero al último de las 12 semanas');
assert.equal(tendenciaPeso(reg.slice(0, 1), 12, new Date('2026-12-07T10:00:00Z')), null, 'con un registro no hay tendencia');
assert.equal(tendenciaPeso([], 12), null);
assert.equal(pasoPeso(78.4, 1), 78.5, 'sin decimales de más');
assert.equal(pasoPeso(78.4, -1), 78.3);
assert.equal(pasoPeso(0.1 + 0.2, 1), 20, 'nunca por debajo del mínimo');
assert.equal(pasoPeso(400, 1), 400, 'ni por encima del máximo');
assert.deepEqual(mesesDeRegistros(reg).map((m) => m.indice), [0, 1, 2], 'un mes por registro aquí');
assert.deepEqual(mesesDeRegistros([reg[1], { ...reg[1], fecha: '2026-11-27T00:00:00.000Z' }, reg[2]]).map((m) => m.indice), [0, 2], 'solo el primero de cada mes');
assert.equal(mesesDeRegistros(reg)[0].mes.includes('.'), false, 'sin el punto de la abreviatura');

console.log('pesoCorporal.test.js: todo bien');

// fechaRegistro, diaSemanaRegistro y cuandoRegistro (los textos de las filas, en UTC)
const ahoraTextos = new Date('2026-12-07T10:00:00');
assert.equal(fechaRegistro('2026-11-27T00:00:00.000Z', ahoraTextos), '27 nov');
assert.equal(fechaRegistro('2025-11-27T00:00:00.000Z', ahoraTextos), '27 nov 2025', 'otro año, con el año');
assert.equal(diaSemanaRegistro('2026-11-27T00:00:00.000Z'), 'vie');
assert.equal(cuandoRegistro('2026-12-07T00:00:00.000Z', ahoraTextos), 'Hoy');
assert.equal(cuandoRegistro('2026-11-27T00:00:00.000Z', ahoraTextos), '27 nov');

// mediaMovil y mesesQueCaben (el widget Peso corporal, 13e)
const pesos = [80, 82, 81, 79].map((kg) => ({ kg }));
assert.deepEqual(mediaMovil(pesos, 2), [80, 81, 81.5, 80], 'de él y el anterior');
assert.deepEqual(mediaMovil(pesos, 7), [80, 81, 81, 80.5], 'al principio, de los que haya');
assert.deepEqual(mediaMovil([]), []);
const marcas = [{ indice: 0 }, { indice: 5 }, { indice: 6 }, { indice: 20 }];
assert.deepEqual(mesesQueCaben(marcas, (i) => i * 10).map((m) => m.indice), [0, 6, 20], 'el de 5 está a 10 px del de 6');
assert.deepEqual(mesesQueCaben(marcas.slice(2), (i) => i * 10).map((m) => m.indice), [6, 20]);
assert.deepEqual(mesesQueCaben([{ indice: 3 }], (i) => i), [{ indice: 3 }], 'el último, siempre');
// Un año en un M: 12 meses a 20 px uno de otro. Uno sí y otro no, contando desde el último.
const anio = Array.from({ length: 12 }, (_, i) => ({ indice: i }));
assert.deepEqual(mesesQueCaben(anio, (i) => i * 20).map((m) => m.indice), [1, 3, 5, 7, 9, 11], 'cada 40 px desde el último');
assert.equal(desdeSemanas(12, new Date('2026-12-07T10:00:00Z')), '2026-09-14', '12 semanas antes, en UTC');
assert.deepEqual(registrosDeSemanas([{ fecha: '2026-09-14T00:00:00.000Z' }, { fecha: '2026-09-13T00:00:00.000Z' }], 12, new Date('2026-12-07T10:00:00Z')).length, 1, 'el mismo corte');

// Bloque 20: el rango del widget.
const tramo20 = [{ fecha: '2026-09-01T00:00:00.000Z', kg: 80 }, { fecha: '2026-10-01T00:00:00.000Z', kg: 79.4 }, { fecha: '2026-11-01T00:00:00.000Z', kg: 78.9 }];
assert.deepEqual(registrosEntre(tramo20, '2026-10-01', '2026-11-01').map((r) => r.kg), [79.4, 78.9], 'los dos días entran');
assert.equal(registrosEntre(tramo20, undefined, '2026-09-30').length, 1, 'sin desde');
assert.equal(registrosEntre(tramo20).length, 3, 'sin límites, todos');
assert.equal(cambioPeso(tramo20), -1.1, 'del primero al último, a 0,1');
assert.equal(cambioPeso(tramo20.slice(0, 1)), null, 'con uno, sin tendencia');
