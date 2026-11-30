// Pruebas del modo móvil del token de renovación (bloque 12a). Sin base de datos: desde /server,
//   node utils/transporteRenovacion.test.js
// Las pruebas de extremo a extremo (contra el servidor de desarrollo) están en
// scripts/pruebas/authMovil.e2e.js.

import { esModoMovil, leerRenovacion, entregarRenovacion, retirarRenovacion } from './transporteRenovacion.js';
import authRoutes from '../routes/authRoutes.js';
import { limiteRenovar, LIMITE_RENOVAR } from '../middlewares/limiteIntentos.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Una petición de mentira: método, cabeceras (en minúsculas, como las deja Express) y cuerpo.
const pet = (method, headers = {}, body = {}) => ({ method, headers, body });
const MOVIL = { 'x-cliente': 'movil' };
const ORIGEN = { origin: 'https://yieldfit.app' };

// --- ¿Modo móvil? Método distinto de GET y HEAD + X-Cliente: movil + sin Origin ---
ok('POST con X-Cliente: movil y sin Origin → móvil', esModoMovil(pet('POST', MOVIL)), true);
ok('con Origin (un navegador) → web, aunque traiga la cabecera', esModoMovil(pet('POST', { ...MOVIL, ...ORIGEN })), false);
ok('Origin "null" (iframe o archivo local) también cuenta como navegador', esModoMovil(pet('POST', { ...MOVIL, origin: 'null' })), false);
ok('sin X-Cliente → web', esModoMovil(pet('POST')), false);
ok('X-Cliente con otro valor → web', esModoMovil(pet('POST', { 'x-cliente': 'web' })), false);
ok('el valor no distingue mayúsculas', esModoMovil(pet('POST', { 'x-cliente': 'Movil' })), true);
for (const metodo of ['GET', 'HEAD']) {
  ok(`${metodo} nunca es modo móvil (un navegador puede mandarlo sin Origin)`, esModoMovil(pet(metodo, MOVIL)), false);
}
for (const metodo of ['POST', 'PUT', 'PATCH', 'DELETE']) {
  ok(`${metodo} sin Origin sí es modo móvil`, esModoMovil(pet(metodo, MOVIL)), true);
  ok(`${metodo} con Origin no lo es`, esModoMovil(pet(metodo, { ...MOVIL, ...ORIGEN })), false);
}

// --- Leer el token ---
const cookie = () => 'token-de-la-cookie';
ok('móvil: lee el cuerpo e ignora la cookie', leerRenovacion(pet('POST', MOVIL, { refreshToken: 'del-cuerpo' }), cookie), 'del-cuerpo');
ok('móvil sin token en el cuerpo: null (no cae a la cookie)', leerRenovacion(pet('POST', MOVIL, {}), cookie), null);
ok('móvil con un token que no es texto: null', leerRenovacion(pet('POST', MOVIL, { refreshToken: { $ne: '' } }), cookie), null);
ok('web: lee la cookie e ignora el cuerpo', leerRenovacion(pet('POST', ORIGEN, { refreshToken: 'del-cuerpo' }), cookie), 'token-de-la-cookie');
ok('GET con la cabecera: lee la cookie', leerRenovacion(pet('GET', MOVIL, { refreshToken: 'del-cuerpo' }), cookie), 'token-de-la-cookie');

// --- Entregar y retirar ---
const espia = () => { const llamadas = []; return { llamadas, f: (...a) => llamadas.push(a.length) }; };
let c = espia();
ok('móvil: el token va en la respuesta', entregarRenovacion(pet('POST', MOVIL), {}, 'nuevo', c.f), { refreshToken: 'nuevo' });
ok('móvil: no pone cookie', c.llamadas.length, 0);
c = espia();
ok('web: no hay nada que añadir a la respuesta', entregarRenovacion(pet('POST', ORIGEN), {}, 'nuevo', c.f), {});
ok('web: pone la cookie', c.llamadas.length, 1);
c = espia(); retirarRenovacion(pet('POST', MOVIL), {}, c.f);
ok('móvil: retirar no toca cookies', c.llamadas.length, 0);
c = espia(); retirarRenovacion(pet('POST', ORIGEN), {}, c.f);
ok('web: retirar borra la cookie', c.llamadas.length, 1);

// --- Las rutas que tocan el token no son GET ni HEAD, y /refresh lleva su límite ---
const ruta = (path) => authRoutes.stack.find((capa) => capa.route?.path === path)?.route;
ok('ninguna ruta que entrega o lee el token es GET ni HEAD',
  ['/register', '/login', '/refresh', '/logout', '/me/password'].map((p) => Object.keys(ruta(p)?.methods ?? {})),
  [['post'], ['post'], ['post'], ['post'], ['put']]);
ok('/refresh pasa por limiteRenovar', ruta('/refresh').stack.some((capa) => capa.handle === limiteRenovar), true);
ok('el límite de /refresh es 60 por minuto', LIMITE_RENOVAR, 60);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
