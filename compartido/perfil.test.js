// Pruebas de compartido/perfil.js (bloque 12c). Desde la raíz: node compartido/perfil.test.js
import assert from 'node:assert/strict';
import { formatFechaNacimiento, handleDe, inicialesDe, textoGenero } from './perfil.js';

assert.equal(handleDe('ana.garcia@correo.es'), '@ana.garcia');
assert.equal(handleDe(''), '');
assert.equal(inicialesDe('Ana García'), 'AG');
assert.equal(inicialesDe('ana'), 'AN');
assert.equal(inicialesDe('  '), '?');
assert.equal(formatFechaNacimiento('1990-05-01T00:00:00.000Z'), '1 de mayo de 1990', 'el día guardado, sin correrse por la zona horaria');
assert.equal(formatFechaNacimiento(null), '—');
assert.equal(textoGenero('femenino'), 'Femenino');
assert.equal(textoGenero('prefiero-no-decirlo'), '—', 'sin texto en las opciones: el guion, no un hueco');
assert.equal(textoGenero(undefined), '—');
console.log('perfil: todas las pruebas pasan');
