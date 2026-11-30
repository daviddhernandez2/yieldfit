// Pruebas de compartido/opciones.js. Desde la raíz: node compartido/opciones.test.js
import assert from 'node:assert/strict';
import { etiquetaDe, tipoDisponible } from './opciones.js';

const opciones = { tipos: [{ value: 'Maquinas', label: 'Máquinas' }, { value: 'Cardio', label: 'Cardio', disponible: false }] };
assert.equal(etiquetaDe(opciones.tipos, 'Maquinas'), 'Máquinas');
assert.equal(etiquetaDe(opciones.tipos, 'Desconocido'), 'Desconocido');
assert.equal(tipoDisponible(opciones, 'Maquinas'), true);
assert.equal(tipoDisponible(opciones, 'Cardio'), false);
assert.equal(tipoDisponible(opciones, 'Nuevo'), true);
console.log('opciones: todas las pruebas pasan');
