// Pruebas de compartido/registro.js. Desde la raíz: node compartido/registro.test.js
import assert from 'node:assert/strict';
import { construirRegistro, FORMULARIO_REGISTRO_VACIO, OPCIONES_GENERO, obligatoriosRellenos, validarRegistro, VALORES_GENERO } from './registro.js';

const f = { ...FORMULARIO_REGISTRO_VACIO, email: ' a@b.c ', password: 'secreta12', passwordConfirm: 'secreta12', nombreCompleto: 'Ana', fechaNacimiento: '1990-05-01' };
assert.equal(obligatoriosRellenos(FORMULARIO_REGISTRO_VACIO), false);
assert.equal(obligatoriosRellenos(f), true);
assert.equal(validarRegistro(f), null);
assert.equal(validarRegistro({ ...f, passwordConfirm: 'otra' }), 'Las contraseñas no coinciden.');
assert.deepEqual(construirRegistro(f), { email: 'a@b.c', password: 'secreta12', nombreCompleto: 'Ana', fechaNacimiento: '1990-05-01' });
assert.deepEqual(construirRegistro({ ...f, peso: '72,5', altura: '180', genero: 'otro' }), { email: 'a@b.c', password: 'secreta12', nombreCompleto: 'Ana', fechaNacimiento: '1990-05-01', peso: 72.5, altura: 180, genero: 'otro' });
assert.ok(OPCIONES_GENERO.every((o) => VALORES_GENERO.includes(o.value)), 'cada opción del formulario es un valor del modelo');
console.log('registro: todas las pruebas pasan');
