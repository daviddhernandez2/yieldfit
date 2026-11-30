// Pruebas del guardado de la sesión con reintento (bloque 12). Desde mobile/:
//   node src/sesion/guardado.test.js

import { crearGuardado } from './guardado.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Un servidor falso: `red` decide si hay cobertura; `respuestaPost` qué contesta al guardar;
// `pierdeRespuesta` simula que el POST llega y se guarda pero la respuesta no vuelve.
const mundo = ({ red = true, respuestaPost = 201, pierdeRespuesta = false, mensaje = null } = {}) => {
  const m = { red, respuestaPost, pierdeRespuesta, archivo: null, servidor: [], posts: 0 };
  const respuesta = (status, cuerpo) => ({ status, ok: status >= 200 && status < 300, json: async () => cuerpo });
  m.guardado = crearGuardado({
    api: {
      pedir: async (ruta, opciones = {}) => {
        if (!m.red) throw new Error('Network request failed');
        if (opciones.method === 'POST') {
          m.posts++;
          if (m.respuestaPost >= 400) return respuesta(m.respuestaPost, { message: mensaje ?? 'Error' });
          const envio = JSON.parse(opciones.body);
          const guardada = { _id: `s${m.servidor.length + 1}`, ...envio };
          m.servidor.unshift(guardada);
          if (m.pierdeRespuesta) throw new Error('Network request failed');
          return respuesta(201, { session: guardada });
        }
        return respuesta(200, { sessions: m.servidor.slice(0, 20) });
      },
    },
    almacen: {
      leer: async () => m.archivo,
      guardar: async (t) => void (m.archivo = t),
      borrar: async () => void (m.archivo = null),
    },
  });
  return m;
};

const SESION = { nombre: 'Empuje', workoutId: 'w1', startTime: Date.UTC(2026, 11, 1, 18), ejercicios: [] };
const ENVIO = { nombre: 'Empuje', workoutId: 'w1', fecha: new Date(SESION.startTime).toISOString(), duracionSegundos: 3600, ejercicios: [] };

// --- Sobrevive a cerrar la app ---
{
  const m = mundo();
  await m.guardado.escribirSesion(SESION);
  ok('cada cambio queda en el archivo', (await m.guardado.leer()).sesion.nombre, 'Empuje');
  m.archivo = '{roto';
  ok('un archivo roto no bloquea la app: se borra', [await m.guardado.leer(), m.archivo], [null, null]);
}

// --- Con cobertura ---
{
  const m = mundo();
  await m.guardado.escribirSesion(SESION);
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('con red: se guarda y no queda nada en el móvil', [r.estado, r.sesionGuardada._id, m.archivo], ['guardada', 's1', null]);
}

// --- Sin cobertura y reintento ---
{
  const m = mundo({ red: false });
  await m.guardado.escribirSesion(SESION);
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('sin red: queda pendiente, con el envío preparado', [r.estado, (await m.guardado.leer()).pendiente.duracionSegundos], ['pendiente', 3600]);
  ok('reintento sin red: sigue pendiente', (await m.guardado.reintentar()).estado, 'pendiente');
  m.red = true;
  const r2 = await m.guardado.reintentar();
  ok('vuelve la red: se guarda una vez y se borra del móvil', [r2.estado, m.servidor.length, m.archivo], ['guardada', 1, null]);
  ok('sin nada pendiente, reintentar no hace nada', (await m.guardado.reintentar()).estado, 'nada');
}

// --- La respuesta se pierde: sin duplicados ---
{
  const m = mundo({ pierdeRespuesta: true });
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('el POST llegó pero la respuesta no: el móvil cree que está pendiente', [r.estado, m.servidor.length], ['pendiente', 1]);
  m.pierdeRespuesta = false;
  const r2 = await m.guardado.reintentar();
  ok('al reintentar la encuentra en el servidor y NO la crea otra vez', [r2.estado, m.servidor.length, m.posts], ['guardada', 1, 1]);
}

// --- Dos reintentos a la vez (lo que pasó en el iPhone, 2026-11-30): una sola sesión ---
// Al quitar el modo avión, volver a la app y otro disparador (entrar en la pantalla, el de cada
// 30 s, el botón) reintentaban a la vez: los dos veían que no estaba y los dos la enviaban.
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  const [a, b, c] = await Promise.all([m.guardado.reintentar(), m.guardado.reintentar(), m.guardado.reintentar()]);
  ok('tres reintentos a la vez: se guarda UNA vez', [m.servidor.length, m.posts], [1, 1]);
  ok('…y los tres dicen lo mismo', [a.estado, b.estado, c.estado], ['guardada', 'guardada', 'guardada']);
}
{
  const m = mundo();
  const [a, b] = await Promise.all([m.guardado.terminar(SESION, ENVIO), m.guardado.terminar(SESION, ENVIO)]);
  ok('terminar dos veces seguidas (doble toque): una sola sesión', [m.servidor.length, a.estado, b.estado], [1, 'guardada', 'guardada']);
}

// --- Servidor caído o límite: pasajero ---
{
  const m = mundo({ respuestaPost: 503 });
  ok('5xx: pendiente', (await m.guardado.terminar(SESION, ENVIO)).estado, 'pendiente');
  m.respuestaPost = 429;
  ok('429: sigue pendiente', (await m.guardado.reintentar()).estado, 'pendiente');
}

// --- Datos no válidos: no se reintenta ---
{
  const m = mundo({ respuestaPost: 400, mensaje: 'La rutina indicada no existe o no pertenece al usuario' });
  await m.guardado.escribirSesion(SESION);
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('4xx: error con el mensaje del servidor', [r.estado, r.mensaje], ['error', 'La rutina indicada no existe o no pertenece al usuario']);
  ok('…y la sesión sigue en curso, sin pendiente', [(await m.guardado.leer()).sesion.nombre, (await m.guardado.leer()).pendiente], ['Empuje', undefined]);
}
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  m.respuestaPost = 400;
  const r = await m.guardado.reintentar();
  ok('4xx en un reintento: vuelve a estar en curso para que decidas', [r.estado, (await m.guardado.leer()).pendiente, (await m.guardado.leer()).sesion.nombre], ['error', undefined, 'Empuje']);
}

// --- Otra sesión del mismo día no confunde la búsqueda ---
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  m.servidor.push({ _id: 'otra', workoutId: 'w1', fecha: new Date(SESION.startTime + 1).toISOString() });
  const r = await m.guardado.reintentar();
  ok('otra sesión con 1 ms de diferencia no cuenta como la misma: se envía', [r.estado, m.posts], ['guardada', 1]);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
