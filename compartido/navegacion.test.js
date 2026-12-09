// Pruebas de la navegación compartida (bloque 12c). Sin dependencias: desde la raíz,
//   node compartido/navegacion.test.js

import { ICONOS } from './iconos.js';
import { NAV_ITEMS } from './navegacion.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('5 secciones, en el orden de la web', NAV_ITEMS.map((s) => s.label), ['Inicio', 'Calendario', 'Entrenar', 'Ejercicios', 'Perfil']);
ok('cada icono existe en iconos.js', NAV_ITEMS.every((s) => Array.isArray(ICONOS[s.icono])), true);
ok('rutas de la web, únicas y absolutas', new Set(NAV_ITEMS.map((s) => s.path)).size === 5 && NAV_ITEMS.every((s) => s.path.startsWith('/')), true);
// La pantalla es un nombre de archivo de la app: sin barras ni mayúsculas.
ok('pantallas de la app, únicas y como nombres de archivo', new Set(NAV_ITEMS.map((s) => s.pantalla)).size === 5 && NAV_ITEMS.every((s) => /^[a-z]+$/.test(s.pantalla)), true);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
