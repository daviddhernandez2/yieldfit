// Pruebas de extremo a extremo del modo móvil de la auth (bloque 12a), contra el servidor de
// DESARROLLO en marcha (npm run dev). Nunca contra producción: se niega si la URL no es local.
//
// Uso, desde /server, con el servidor arrancado:
//   node scripts/pruebas/authMovil.e2e.js            (API en http://localhost:3000/api)
//   API=http://localhost:3000/api node scripts/pruebas/authMovil.e2e.js
//
// Crea una cuenta inventada (prueba-auth-movil-<fecha>@yieldfit.test) y la borra SIEMPRE al
// terminar, falle lo que falle (finally). Tarda ~40 s: espera a que pase la gracia de 30 s para
// probar la reutilización de un token.
//
// Ojo: las dos últimas pruebas llenan límites de intentos. El de login solo bloquea el email de la
// prueba; el de /refresh bloquea las renovaciones desde tu IP durante 1 minuto (también la web de
// desarrollo abierta en este ordenador).

const API = process.env.API ?? 'http://localhost:3000/api';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(API + '/')) {
  console.error(`Solo contra el servidor de desarrollo local. API=${API}`);
  process.exit(1);
}

const MOVIL = { 'X-Cliente': 'movil' };
const ORIGEN = { Origin: 'http://localhost:5173' };
const email = `prueba-auth-movil-${Date.now()}@yieldfit.test`;
// let: la prueba de cambiar la contraseña la cambia, y lo que viene después (y el borrado) usa la nueva.
let password = 'Prueba-auth-12345';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// POST a la API. Node no pone Origin (como una app nativa); las pruebas de navegador la añaden.
const post = async (ruta, cuerpo, cabeceras = {}, method = 'POST') => {
  const r = await fetch(API + ruta, {
    method,
    headers: { 'Content-Type': 'application/json', ...cabeceras },
    body: JSON.stringify(cuerpo ?? {}),
  });
  return { status: r.status, cookie: r.headers.get('set-cookie') ?? '', limite: r.headers.get('ratelimit') ?? '', body: await r.json().catch(() => null) };
};
const tieneCookieRenovacion = (r) => r.cookie.includes('yieldfit_renovacion=') && !r.cookie.includes('yieldfit_renovacion=;');

let tokenAcceso = null;
try {
  // 1. Registro en modo móvil.
  const reg = await post('/auth/register', { email, password, nombreCompleto: 'Prueba auth móvil', fechaNacimiento: '1990-01-01' }, MOVIL);
  tokenAcceso = reg.body?.token ?? null;
  ok('registro móvil: 201 con refreshToken en el cuerpo', [reg.status, typeof reg.body?.refreshToken], [201, 'string']);
  ok('registro móvil: sin cookie', tieneCookieRenovacion(reg), false);

  // 2. Login en modo móvil.
  const login = await post('/auth/login', { email, password }, MOVIL);
  ok('login móvil: 200 con refreshToken en el cuerpo', [login.status, typeof login.body?.refreshToken], [200, 'string']);
  ok('login móvil: sin cookie', tieneCookieRenovacion(login), false);

  // 3. Con Origin (lo que haría un navegador) no hay modo móvil, aunque traiga la cabecera.
  const conOrigen = await post('/auth/login', { email, password }, { ...MOVIL, ...ORIGEN });
  ok('login con Origin y X-Cliente: el token NO va en el cuerpo', 'refreshToken' in (conOrigen.body ?? {}), false);
  ok('login con Origin y X-Cliente: va en la cookie, como en la web', tieneCookieRenovacion(conOrigen), true);

  // 4. La web sigue igual.
  const web = await post('/auth/login', { email, password }, ORIGEN);
  ok('login web: cookie y nada en el cuerpo', [tieneCookieRenovacion(web), 'refreshToken' in (web.body ?? {})], [true, false]);
  // …y renovar con esa cookie sigue funcionando como antes: 200, cookie nueva y nada en el cuerpo.
  const cookieWeb = web.cookie.split(';')[0];
  const rWeb = await post('/auth/refresh', {}, { ...ORIGEN, Cookie: cookieWeb });
  ok('refresh web con la cookie: 200, cookie nueva y nada en el cuerpo', [rWeb.status, tieneCookieRenovacion(rWeb), 'refreshToken' in (rWeb.body ?? {})], [200, true, false]);

  // 5. Renovar en modo móvil rota el token.
  const a = login.body.refreshToken;
  const r1 = await post('/auth/refresh', { refreshToken: a }, MOVIL);
  ok('refresh móvil: 200, token de acceso y un refreshToken distinto', [r1.status, typeof r1.body?.token, r1.body?.refreshToken !== a], [200, 'string', true]);
  ok('refresh móvil: sin cookie', tieneCookieRenovacion(r1), false);

  // 6. El mismo token otra vez, dentro de la gracia de 30 s: vale (dos renovaciones casi a la vez).
  const r2 = await post('/auth/refresh', { refreshToken: a }, MOVIL);
  ok('reutilizar dentro de la gracia: vale', [r2.status, typeof r2.body?.refreshToken], [200, 'string']);

  // 7. Con Origin, el token del cuerpo se ignora (se buscaría la cookie, que no hay).
  const r3 = await post('/auth/refresh', { refreshToken: r1.body.refreshToken }, { ...MOVIL, ...ORIGEN });
  ok('refresh con Origin: ignora el token del cuerpo → 401', r3.status, 401);

  // 8. Cerrar sesión invalida el token.
  const sesionX = (await post('/auth/login', { email, password }, MOVIL)).body.refreshToken;
  const salir = await post('/auth/logout', { refreshToken: sesionX }, MOVIL);
  ok('logout móvil: 204', salir.status, 204);
  ok('tras logout, el token ya no renueva', (await post('/auth/refresh', { refreshToken: sesionX }, MOVIL)).status, 401);

  // 8b. Cambiar la contraseña (PUT) desde la app: el token nuevo vuelve en el cuerpo y se cierran
  // las otras sesiones.
  const otraSesion = (await post('/auth/login', { email, password }, MOVIL)).body.refreshToken;
  const estaSesion = (await post('/auth/login', { email, password }, MOVIL)).body;
  const nueva = 'Prueba-auth-67890';
  const cambio = await post('/auth/me/password', { actual: password, nueva }, { ...MOVIL, Authorization: `Bearer ${estaSesion.token}` }, 'PUT');
  ok('cambiar contraseña en modo móvil (PUT): 200 con refreshToken en el cuerpo', [cambio.status, typeof cambio.body?.refreshToken], [200, 'string']);
  ok('cambiar contraseña en modo móvil: sin cookie', tieneCookieRenovacion(cambio), false);
  if (cambio.status === 200) password = nueva;
  ok('…cierra las otras sesiones (su token ya no renueva)', (await post('/auth/refresh', { refreshToken: otraSesion }, MOVIL)).status, 401);
  ok('…y el token nuevo sí renueva', (await post('/auth/refresh', { refreshToken: cambio.body?.refreshToken }, MOVIL)).status, 200);
  const cambioWeb = await post('/auth/me/password', { actual: password, nueva: 'Prueba-auth-24680' }, { ...MOVIL, ...ORIGEN, Authorization: `Bearer ${cambio.body?.token}` }, 'PUT');
  ok('cambiar contraseña con Origin: cookie y nada en el cuerpo', [cambioWeb.status, tieneCookieRenovacion(cambioWeb), 'refreshToken' in (cambioWeb.body ?? {})], [200, true, false]);
  if (cambioWeb.status === 200) password = 'Prueba-auth-24680';

  // 9. Detección de reutilización: un token gastado que vuelve pasada la gracia cierra la familia.
  const t1 = (await post('/auth/login', { email, password }, MOVIL)).body.refreshToken;
  const t2 = (await post('/auth/refresh', { refreshToken: t1 }, MOVIL)).body.refreshToken;
  console.log('     (esperando 31 s a que pase la gracia…)');
  await esperar(31_000);
  ok('reutilizar pasada la gracia: 401', (await post('/auth/refresh', { refreshToken: t1 }, MOVIL)).status, 401);
  ok('…y se cierra la familia: el token bueno (t2) tampoco vale', (await post('/auth/refresh', { refreshToken: t2 }, MOVIL)).status, 401);

  // 10. Límite de login: 5 fallos por IP y email; el sexto, 429. Igual en modo móvil.
  const fallidos = [];
  for (let i = 0; i < 6; i++) fallidos.push((await post('/auth/login', { email, password: 'mal-' + i }, MOVIL)).status);
  ok('login móvil: 5 fallos dan 401 y el sexto 429', fallidos, [401, 401, 401, 401, 401, 429]);

  // 11. Límite de /refresh: 60 por minuto y por IP. Las renovaciones de arriba ya cuentan dentro de
  // su minuto, así que se lee en la cabecera RateLimit cuántas quedan ("limit=60, remaining=N"), se
  // gastan justo esas con tokens inventados (todas 401) y la siguiente tiene que dar 429.
  const primera = await post('/auth/refresh', { refreshToken: 'inventado' }, MOVIL);
  ok('refresh: la cabecera dice que el límite es 60', /limit=60\b/.test(primera.limite), true);
  const quedan = Number(primera.limite.match(/remaining=(\d+)/)?.[1] ?? -1);
  const respuestas = new Set([primera.status]);
  for (let i = 0; i < quedan; i++) respuestas.add((await post('/auth/refresh', { refreshToken: 'inventado-' + i }, MOVIL)).status);
  ok('refresh: hasta agotar el cupo, todas 401 (token inventado)', [...respuestas], [401]);
  ok('refresh: la siguiente, 429', (await post('/auth/refresh', { refreshToken: 'uno-más' }, MOVIL)).status, 429);
} catch (error) {
  fallos++;
  console.log('ERROR', error.message);
} finally {
  // Borrar la cuenta de prueba siempre. DELETE /auth/me pide el token de acceso y la contraseña.
  if (tokenAcceso) {
    const r = await fetch(`${API}/auth/me`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAcceso}` },
      body: JSON.stringify({ password }),
    });
    console.log(`Cuenta de prueba borrada: ${r.status === 204 ? 'sí' : `NO (${r.status}), bórrala a mano: ${email}`}`);
  } else {
    console.log('No se llegó a crear la cuenta de prueba.');
  }
  console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
  if (fallos > 0) process.exitCode = 1;
}
