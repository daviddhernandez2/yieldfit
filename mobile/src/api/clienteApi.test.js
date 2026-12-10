// Pruebas del cliente de la API de la app (bloque 12a), con una red y un almacén falsos.
// Desde mobile/:  node src/api/clienteApi.test.js

import { crearClienteApi } from './clienteApi.js';
import { crearCacheLecturas } from './cacheLecturas.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Almacén en memoria con la misma forma que el seguro.
const almacenFalso = () => {
  const datos = new Map();
  return { datos, leer: async (k) => datos.get(k) ?? null, guardar: async (k, v) => void datos.set(k, v), borrar: async (k) => void datos.delete(k) };
};

// Servidor falso: responde según la ruta y apunta cada petición (ruta, cabeceras, cuerpo).
const servidorFalso = (respuestas) => {
  const peticiones = [];
  const fetch = async (url, opciones) => {
    const ruta = url.replace('http://api', '');
    peticiones.push({ ruta, headers: opciones.headers, cuerpo: opciones.body ? JSON.parse(opciones.body) : null });
    const siguiente = respuestas[ruta].shift();
    if (siguiente === 'sin red') throw new TypeError('Network request failed'); // lo que lanza fetch sin red
    const [status, datos] = siguiente;
    return { status, json: async () => datos, text: async () => JSON.stringify(datos) };
  };
  return { fetch, peticiones };
};
const CLAVE = 'yieldfit.renovacion';
const usuario = { _id: 'u1', nombreCompleto: 'Prueba' };

// --- Iniciar sesión ---
{
  const almacen = almacenFalso();
  const s = servidorFalso({ '/auth/login': [[200, { token: 'A1', refreshToken: 'R1', user: usuario }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  ok('login correcto', await api.iniciarSesion('a@b.c', 'x'), { ok: true, user: usuario });
  ok('login: va en modo móvil (X-Cliente: movil, sin Origin)', [s.peticiones[0].headers['X-Cliente'], 'Origin' in s.peticiones[0].headers], ['movil', false]);
  ok('login: el token de renovación se guarda en el almacén seguro', almacen.datos.get(CLAVE), 'R1');
}
{
  const s = servidorFalso({ '/auth/login': [[401, { message: 'Credenciales incorrectas' }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen: almacenFalso(), urlBase: 'http://api' });
  ok('login fallido: el mensaje del servidor', await api.iniciarSesion('a@b.c', 'mal'), { ok: false, mensaje: 'Credenciales incorrectas' });
}

// --- Crear cuenta (bloque 12) ---
{
  const almacen = almacenFalso();
  const s = servidorFalso({ '/auth/register': [[201, { token: 'A1', refreshToken: 'R1', user: usuario }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  ok('registro: entra y guarda el token de renovación', [await api.registrarse({ email: 'a@b.c' }), almacen.datos.get(CLAVE)], [{ ok: true, user: usuario }, 'R1']);
  ok('registro: en modo móvil', s.peticiones[0].headers['X-Cliente'], 'movil');
}
{
  const s = servidorFalso({ '/auth/register': [[400, { message: 'Datos no válidos', details: ['La contraseña debe tener al menos 8 caracteres'] }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen: almacenFalso(), urlBase: 'http://api' });
  ok('registro con datos no válidos: el primer detalle del servidor', await api.registrarse({}), { ok: false, mensaje: 'La contraseña debe tener al menos 8 caracteres' });
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const api = crearClienteApi({ fetch: async () => { throw new Error('no debe llamar al servidor'); }, almacen, urlBase: 'http://api' });
  await api.olvidarSesion();
  ok('olvidar la sesión (tras borrar la cuenta): sin pedir nada al servidor', almacen.datos.has(CLAVE), false);
}

// --- Restaurar al abrir la app ---
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/refresh': [[200, { token: 'A2', refreshToken: 'R2', user: usuario }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  ok('restaurar con token guardado: entra', await api.restaurarSesion(), usuario);
  ok('restaurar: manda el token guardado en el cuerpo', s.peticiones[0].cuerpo, { refreshToken: 'R1' });
  ok('restaurar: guarda el token nuevo (rotación)', almacen.datos.get(CLAVE), 'R2');
}
{
  const api = crearClienteApi({ fetch: async () => { throw new Error('no debería llamar'); }, almacen: almacenFalso(), urlBase: 'http://api' });
  ok('restaurar sin token guardado: null y sin pedir nada', await api.restaurarSesion(), null);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R-viejo');
  const s = servidorFalso({ '/auth/refresh': [[401, { message: 'La sesión ha caducado' }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  ok('restaurar con token caducado: null', await api.restaurarSesion(), null);
  ok('…y lo borra del almacén', almacen.datos.has(CLAVE), false);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/refresh': [[429, { message: 'Demasiadas renovaciones' }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  ok('restaurar con 429: null pero NO borra el token (es pasajero)', [await api.restaurarSesion(), almacen.datos.get(CLAVE)], [null, 'R1']);
}

// --- Peticiones autenticadas: 401 → renueva una vez y repite ---
{
  const almacen = almacenFalso();
  const s = servidorFalso({
    '/auth/login': [[200, { token: 'A1', refreshToken: 'R1', user: usuario }]],
    '/workouts': [[401, {}], [200, { workouts: [] }]],
    '/auth/refresh': [[200, { token: 'A2', refreshToken: 'R2', user: usuario }]],
  });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  await api.iniciarSesion('a@b.c', 'x');
  const r = await api.pedir('/workouts');
  ok('401 → renueva y repite: la segunda va bien', r.status, 200);
  ok('la primera llevaba el token viejo y la repetición el nuevo',
    s.peticiones.filter((p) => p.ruta === '/workouts').map((p) => p.headers.Authorization), ['Bearer A1', 'Bearer A2']);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/refresh': [[200, { token: 'A2', refreshToken: 'R2', user: usuario }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  await Promise.all([api.restaurarSesion(), api.restaurarSesion()]);
  ok('dos renovaciones a la vez gastan el token UNA sola vez', s.peticiones.filter((p) => p.ruta === '/auth/refresh').length, 1);
}

// --- Cerrar sesión ---
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/logout': [[204, null]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  await api.cerrarSesion();
  ok('cerrar sesión: revoca el token en el servidor', s.peticiones[0], { ruta: '/auth/logout', headers: { 'Content-Type': 'application/json', 'X-Cliente': 'movil' }, cuerpo: { refreshToken: 'R1' } });
  ok('…y lo borra del almacén', almacen.datos.has(CLAVE), false);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const api = crearClienteApi({ fetch: async () => { throw new Error('sin red'); }, almacen, urlBase: 'http://api' });
  await api.cerrarSesion().catch(() => {});
  ok('cerrar sesión sin red: lo olvida igual', almacen.datos.has(CLAVE), false);
}
{
  const almacen = almacenFalso();
  const api = crearClienteApi({ fetch: async () => { throw new Error('no debe llamar al servidor'); }, almacen, urlBase: 'http://api' });
  ok('sin token guardado: no hay sesión guardada', await api.haySesionGuardada(), false);
  almacen.datos.set(CLAVE, 'R1');
  ok('con token guardado: hay sesión guardada, sin preguntar al servidor', await api.haySesionGuardada(), true);
}

// --- Cambiar la contraseña (12c): guarda el token de renovación nuevo ---
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/me/password': [[200, { token: 'A2', refreshToken: 'R2', user: usuario }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  const r = await api.cambiarContrasena('vieja1234', 'nueva1234');
  ok('cambiar contraseña: va en modo móvil y con las dos', [s.peticiones[0].headers['X-Cliente'], s.peticiones[0].cuerpo], ['movil', { actual: 'vieja1234', nueva: 'nueva1234' }]);
  ok('…y guarda el token de renovación nuevo', [r.ok, almacen.datos.get(CLAVE)], [true, 'R2']);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/me/password': [[403, { message: 'La contraseña actual no es correcta' }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api' });
  const r = await api.cambiarContrasena('mal', 'nueva1234');
  ok('contraseña actual mal: el mensaje del servidor y el token de siempre', [r, almacen.datos.get(CLAVE)], [{ ok: false, mensaje: 'La contraseña actual no es correcta' }, 'R1']);
}

// --- Sin conexión (bloque 14): la caché de lecturas y entrar sin red ---
// La caché de verdad sobre archivos falsos en memoria.
const archivosFalsos = () => {
  const datos = new Map();
  return { datos, leer: async (n) => datos.get(n) ?? null, guardar: async (n, t) => void datos.set(n, t), borrar: async (n) => void datos.delete(n), borrarTodo: async () => datos.clear() };
};
const esperarEscrituras = () => new Promise((r) => setTimeout(r, 0));
const otro = { _id: 'u2', nombreCompleto: 'Otra' };
{
  const almacen = almacenFalso();
  const archivos = archivosFalsos();
  const cache = crearCacheLecturas({ almacen: archivos });
  let hora = 1000;
  const s = servidorFalso({
    '/auth/login': [[200, { token: 'A1', refreshToken: 'R1', user: usuario }]],
    '/workouts': [[200, { workouts: ['w1'] }], 'sin red', [200, { workouts: ['w1', 'w2'] }]],
    '/exercises': ['sin red'],
    '/sessions': [[200, { session: {} }]],
  });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache, ahora: () => hora });
  await api.iniciarSesion('a@b.c', 'x');
  const r1 = await api.pedir('/workouts');
  ok('con red: la respuesta llega igual (ok, status y json)', [r1.ok, r1.status, await r1.json()], [true, 200, { workouts: ['w1'] }]);
  await esperarEscrituras();
  hora = 5000;
  const r2 = await api.pedir('/workouts');
  ok('sin red: la última buena, con su hora', [r2.ok, await r2.json(), r2.desdeCache], [true, { workouts: ['w1'] }, 1000]);
  ok('…y el aviso: sin conexión, datos de esa hora', api.estadoConexion(), { sinConexion: true, hora: 1000 });
  let error = null;
  await api.pedir('/exercises').catch((e) => (error = e.message));
  ok('sin red y sin copia: el error de siempre', error, 'Network request failed');
  ok('…y el aviso sigue, con la misma hora', api.estadoConexion(), { sinConexion: true, hora: 1000 });
  let avisos = 0;
  const quitar = api.suscribirConexion(() => avisos++);
  await api.pedir('/workouts');
  ok('vuelve la red: el aviso se va y avisa una vez', [api.estadoConexion(), avisos], [{ sinConexion: false, hora: null }, 1]);
  quitar();
  await esperarEscrituras();
  ok('…y la copia es la nueva', await (await cache.leer('u1 GET /workouts')).cuerpo, JSON.stringify({ workouts: ['w1', 'w2'] }));
  await api.pedir('/sessions', { method: 'POST', body: '{}' });
  await esperarEscrituras();
  ok('lo que no es GET no se guarda', await cache.leer('u1 GET /sessions'), null);
}
{
  // Entrar sin red: con el último usuario guardado.
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const archivos = archivosFalsos();
  const cache = crearCacheLecturas({ almacen: archivos });
  await cache.guardar('usuario', JSON.stringify(usuario), 1);
  await cache.guardar('u1 GET /workouts', JSON.stringify({ workouts: ['w1'] }), 2);
  const s = servidorFalso({ '/auth/refresh': ['sin red'], '/workouts': ['sin red'] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache });
  ok('abrir sin red: entra con el usuario guardado', await api.restaurarSesion(), usuario);
  ok('…sin borrar el token', almacen.datos.get(CLAVE), 'R1');
  ok('…y ve sus lecturas guardadas', await (await api.pedir('/workouts')).json(), { workouts: ['w1'] });
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const cache = crearCacheLecturas({ almacen: archivosFalsos() });
  await cache.guardar('usuario', JSON.stringify(usuario), 1);
  const s = servidorFalso({ '/auth/refresh': [[503, null]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache });
  ok('abrir con el servidor caído (503): entra con el usuario guardado', await api.restaurarSesion(), usuario);
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const cache = crearCacheLecturas({ almacen: archivosFalsos() });
  await cache.guardar('usuario', JSON.stringify(usuario), 1);
  const s = servidorFalso({ '/auth/refresh': [[401, {}]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache });
  ok('sesión caducada (401) con usuario guardado: null, hay que entrar', await api.restaurarSesion(), null);
  ok('…pero su caché se queda (la bandeja y las lecturas son suyas)', (await cache.leer('usuario'))?.cuerpo, JSON.stringify(usuario));
}
{
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/refresh': ['sin red'] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache: crearCacheLecturas({ almacen: archivosFalsos() }) });
  let error = null;
  await api.restaurarSesion().catch((e) => (error = e.message));
  ok('abrir sin red y sin usuario guardado: lanza el error (como antes)', error, 'Network request failed');
}
{
  // Otra cuenta en el mismo móvil: lo de la anterior se borra.
  const cache = crearCacheLecturas({ almacen: archivosFalsos() });
  await cache.guardar('usuario', JSON.stringify(usuario), 1);
  await cache.guardar('u1 GET /workouts', '{}', 2);
  const s = servidorFalso({ '/auth/login': [[200, { token: 'A1', refreshToken: 'R1', user: otro }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen: almacenFalso(), urlBase: 'http://api', cache });
  await api.iniciarSesion('otra@b.c', 'x');
  ok('entrar con otra cuenta: borra la caché de la anterior', [await cache.leer('u1 GET /workouts'), JSON.parse((await cache.leer('usuario')).cuerpo)._id], [null, 'u2']);
}
{
  const cache = crearCacheLecturas({ almacen: archivosFalsos() });
  await cache.guardar('usuario', JSON.stringify(usuario), 1);
  await cache.guardar('u1 GET /workouts', '{}', 2);
  const almacen = almacenFalso();
  almacen.datos.set(CLAVE, 'R1');
  const s = servidorFalso({ '/auth/logout': [[204, null]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen, urlBase: 'http://api', cache });
  await api.cerrarSesion();
  ok('cerrar sesión: borra la caché entera', [await cache.leer('usuario'), await cache.leer('u1 GET /workouts')], [null, null]);
}
{
  // Si la caché falla (disco lleno), la petición sigue.
  const roto = { leer: async () => { throw new Error('roto'); }, guardar: async () => { throw new Error('roto'); }, borrarTodo: async () => { throw new Error('roto'); } };
  const s = servidorFalso({ '/auth/login': [[200, { token: 'A1', refreshToken: 'R1', user: usuario }]], '/workouts': [[200, { workouts: [] }]] });
  const api = crearClienteApi({ fetch: s.fetch, almacen: almacenFalso(), urlBase: 'http://api', cache: roto });
  ok('con la caché rota: entra y la lectura llega', [(await api.iniciarSesion('a@b.c', 'x')).ok, await (await api.pedir('/workouts')).json()], [true, { workouts: [] }]);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
