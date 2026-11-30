// Pruebas de compartido/catalogo.js. Desde la raíz: node compartido/catalogo.test.js
import assert from 'node:assert/strict';
import { filtrarCatalogo } from './catalogo.js';

const ejercicios = [
  { _id: '1', nombre: 'Press banca', grupoMuscular: 'pecho' },
  { _id: '2', nombre: 'Press militar', grupoMuscular: 'hombros' },
  { _id: '3', nombre: 'Sentadilla', grupoMuscular: 'piernas' },
];
const ids = (l) => l.map((e) => e._id);
assert.deepEqual(ids(filtrarCatalogo({ ejercicios })), ['1', '2', '3']);
assert.deepEqual(ids(filtrarCatalogo({ ejercicios, busqueda: 'PRESS' })), ['1', '2']);
assert.deepEqual(ids(filtrarCatalogo({ ejercicios, grupo: 'pecho' })), ['1']);
assert.deepEqual(ids(filtrarCatalogo({ ejercicios, excluidos: new Set(['1']), busqueda: 'press' })), ['2']);
console.log('catalogo: todas las pruebas pasan');
