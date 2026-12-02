// Pruebas de utils/grupos.js. Desde /client: node src/utils/grupos.test.js
process.env.TZ = 'Europe/Madrid';

const { limpiarPreferenciasAntiguas } = await import('./grupos.js');

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

// localStorage simulado: en Node no existe.
const almacen = { yieldfit_grupo_abc: '{}', yieldfit_grupo_todos: '{}', yieldfit_orden_grupos: '[]', yieldfit_con_sesion: '1', otra: 'x' };
globalThis.localStorage = {
  get length() { return Object.keys(almacen).length; },
  key: (i) => Object.keys(almacen)[i] ?? null,
  removeItem: (k) => { delete almacen[k]; },
};
limpiarPreferenciasAntiguas();
ok('borra solo las preferencias antiguas de los grupos', Object.keys(almacen).sort(), ['otra', 'yieldfit_con_sesion']);
limpiarPreferenciasAntiguas();
ok('segunda vez: no hace nada', Object.keys(almacen).sort(), ['otra', 'yieldfit_con_sesion']);
delete globalThis.localStorage;
limpiarPreferenciasAntiguas();
ok('sin localStorage: no falla', true, true);

console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} fallo(s).`);
process.exitCode = fallos === 0 ? 0 : 1;
