// Pruebas del cliente de la API de la app (bloque 12a), con una red y un almacén falsos.
// Desde mobile/:  node src/api/clienteApi.test.js

import { crearClienteApi } from './clienteApi.js';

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
    const [status, datos] = respuestas[ruta].shift();
    return { status, json: async () => datos };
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

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
