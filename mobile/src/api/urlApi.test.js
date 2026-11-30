// Pruebas de validarUrlApi (bloque 12a). Sin dependencias: desde mobile/,
//   node src/api/urlApi.test.js

import { URL_API_PRODUCCION, urlDeLaVariante, validarUrlApi } from './urlApi.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};
const vale = (url, variante) => validarUrlApi(url, variante).ok;

ok('desarrollo: la IP del Mac en casa vale', vale('http://192.168.1.10:3000/api', 'desarrollo'), true);
ok('desarrollo: el emulador de Android (10.0.2.2) vale', vale('http://10.0.2.2:3000/api', 'desarrollo'), true);
ok('desarrollo: un nombre .local vale', vale('http://mac-de-david.local:3000/api', 'desarrollo'), true);
ok('desarrollo: la API de producción NO vale', vale('https://api.yieldfit.app/api', 'desarrollo'), false);
ok('desarrollo: Render NO vale', vale('https://yieldfit.onrender.com/api', 'desarrollo'), false);
ok('desarrollo: localhost no vale (en el móvil es el propio móvil)', vale('http://localhost:3000/api', 'desarrollo'), false);
ok('desarrollo: 172.32.x no es red privada', vale('http://172.32.0.1:3000/api', 'desarrollo'), false);
ok('sin URL no vale y explica qué hacer', validarUrlApi(undefined, 'desarrollo').motivo.includes('.env.example'), true);
ok('producción: https vale', vale('https://api.yieldfit.app/api', 'produccion'), true);
ok('producción: http no vale', vale('http://api.yieldfit.app/api', 'produccion'), false);
ok('quita la barra final', validarUrlApi('http://192.168.1.10:3000/api/', 'desarrollo').url, 'http://192.168.1.10:3000/api');

// --- Qué URL usa cada variante (bloque 12) ---
ok('producción: siempre la de producción, aunque el .env diga otra', urlDeLaVariante('produccion', 'http://192.168.1.10:3000/api'), 'https://api.yieldfit.app/api');
ok('producción: la fija pasa la validación', vale(URL_API_PRODUCCION, 'produccion'), true);
ok('desarrollo: la del .env', urlDeLaVariante('desarrollo', 'http://192.168.1.10:3000/api'), 'http://192.168.1.10:3000/api');

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
