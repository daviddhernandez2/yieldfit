// Pruebas de la caché de lecturas (bloque 14), con archivos falsos en memoria.
// Desde mobile/:  node src/api/cacheLecturas.test.js

import { crearCacheLecturas } from './cacheLecturas.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const archivosFalsos = () => {
  const datos = new Map();
  return { datos, leer: async (n) => datos.get(n) ?? null, guardar: async (n, t) => void datos.set(n, t), borrar: async (n) => void datos.delete(n), borrarTodo: async () => datos.clear() };
};

{
  const archivos = archivosFalsos();
  const cache = crearCacheLecturas({ almacen: archivos });
  ok('sin nada guardado: null', await cache.leer('u1 GET /workouts'), null);
  await cache.guardar('u1 GET /workouts', '{"a":1}', 10);
  ok('guardada: el cuerpo y la hora', await cache.leer('u1 GET /workouts'), { cuerpo: '{"a":1}', hora: 10 });
  await cache.guardar('u1 GET /workouts', '{"a":2}', 20);
  ok('otra vez la misma ruta: la sustituye (un archivo más el índice)', [await cache.leer('u1 GET /workouts'), archivos.datos.size], [{ cuerpo: '{"a":2}', hora: 20 }, 2]);
  ok('otra cuenta, la misma ruta: no la ve', await cache.leer('u2 GET /workouts'), null);
  // Una caché nueva sobre los mismos archivos (la app reabierta) lee el índice del disco.
  ok('al reabrir la app sigue ahí', await crearCacheLecturas({ almacen: archivos }).leer('u1 GET /workouts'), { cuerpo: '{"a":2}', hora: 20 });
}
{
  // El tope: al pasarse, fuera las más antiguas.
  const archivos = archivosFalsos();
  const cache = crearCacheLecturas({ almacen: archivos, max: 3 });
  for (let i = 1; i <= 5; i++) cache.guardar(`u1 GET /dias?mes=${i}`, `{"mes":${i}}`, i);
  await cache.guardar('u1 GET /dias?mes=6', '{"mes":6}', 6);
  const quedan = [];
  for (let i = 1; i <= 6; i++) if (await cache.leer(`u1 GET /dias?mes=${i}`)) quedan.push(i);
  ok('con tope 3: quedan las 3 más nuevas', quedan, [4, 5, 6]);
  ok('…y sus archivos, ni uno más (3 + el índice)', archivos.datos.size, 4);
}
{
  const archivos = archivosFalsos();
  archivos.datos.set('indice', '{roto');
  const cache = crearCacheLecturas({ almacen: archivos });
  ok('índice roto: empieza de cero sin fallar', await cache.leer('u1 GET /x'), null);
  await cache.guardar('u1 GET /x', '1', 1);
  ok('…y vuelve a guardar', await cache.leer('u1 GET /x'), { cuerpo: '1', hora: 1 });
  await cache.borrarTodo();
  ok('borrar todo: no queda nada', [await cache.leer('u1 GET /x'), archivos.datos.size], [null, 0]);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
