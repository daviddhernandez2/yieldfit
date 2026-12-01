// Pruebas de validarUrlApi (bloque 12a). Sin dependencias: desde mobile/,
//   node src/api/urlApi.test.js

import { ID_DESARROLLO, ID_PRODUCCION, URL_API_PRODUCCION, urlDeLaVariante, validarUrlApi, varianteDeLaApp } from './urlApi.js';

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

// --- Qué variante es la app (compilación 2: manda el identificador nativo) ---
ok('id de producción con la configuración de desarrollo (el fallo de la compilación 1): producción', varianteDeLaApp(ID_PRODUCCION, 'desarrollo'), 'produccion');
ok('id de producción sin configuración: producción', varianteDeLaApp(ID_PRODUCCION, undefined), 'produccion');
ok('id de desarrollo aunque la configuración diga producción: desarrollo', varianteDeLaApp(ID_DESARROLLO, 'produccion'), 'desarrollo');
ok('sin id: decide la configuración (producción)', varianteDeLaApp(null, 'produccion'), 'produccion');
ok('sin id ni configuración: desarrollo', varianteDeLaApp(null, undefined), 'desarrollo');
ok('el id de producción usa la API de producción aunque el .env traiga la de casa', urlDeLaVariante(varianteDeLaApp(ID_PRODUCCION, 'desarrollo'), 'http://192.168.1.162:3000/api'), URL_API_PRODUCCION);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
