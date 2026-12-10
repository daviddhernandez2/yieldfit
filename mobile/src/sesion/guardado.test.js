// Pruebas del guardado de la sesión y la bandeja de salida (bloques 12 y 14). Desde mobile/:
//   node src/sesion/guardado.test.js

import { crearGuardado } from './guardado.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Un servidor falso que hace lo que el de verdad con el clienteId: si ya tiene uno igual, 200 con
// la que existe. `red` decide si hay cobertura; `respuestaPost` qué contesta; `pierdeRespuesta`
// simula que el POST llega y se guarda pero la respuesta no vuelve.
const mundo = ({ red = true, respuestaPost = 201, pierdeRespuesta = false, mensaje = null } = {}) => {
  const m = { red, respuestaPost, pierdeRespuesta, archivo: null, bandeja: null, servidor: [], posts: 0, usuario: 'u1', n: 0 };
  const respuesta = (status, cuerpo) => ({ status, ok: status >= 200 && status < 300, json: async () => cuerpo });
  m.guardado = crearGuardado({
    api: {
      pedir: async (ruta, opciones = {}) => {
        if (!m.red) throw new Error('Network request failed');
        if (opciones.method === 'POST') {
          m.posts++;
          if (m.respuestaPost >= 400) return respuesta(m.respuestaPost, { message: mensaje ?? 'Error' });
          const envio = JSON.parse(opciones.body);
          const existente = envio.clienteId && m.servidor.find((s) => s.clienteId === envio.clienteId);
          if (existente) return respuesta(200, { session: existente });
          const guardada = { _id: `s${m.servidor.length + 1}`, ...envio };
          m.servidor.unshift(guardada);
          if (m.pierdeRespuesta) throw new Error('Network request failed');
          return respuesta(201, { session: guardada });
        }
        return respuesta(200, { sessions: m.servidor.slice(0, 20) });
      },
    },
    almacen: { leer: async () => m.archivo, guardar: async (t) => void (m.archivo = t), borrar: async () => void (m.archivo = null) },
    bandeja: { leer: async () => m.bandeja, guardar: async (t) => void (m.bandeja = t) },
    usuario: () => m.usuario,
    crearClienteId: () => `cliente-${String(++m.n).padStart(4, '0')}`,
  });
  m.porSubir = () => m.guardado.estado().porSubir.map((e) => e.envio.nombre);
  return m;
};

const SESION = { nombre: 'Empuje', workoutId: 'w1', startTime: Date.UTC(2026, 11, 1, 18), ejercicios: [] };
const ENVIO = { nombre: 'Empuje', workoutId: 'w1', fecha: new Date(SESION.startTime).toISOString(), duracionSegundos: 3600, ejercicios: [] };
const SESION2 = { ...SESION, nombre: 'Tirón', startTime: SESION.startTime + 86400000 };
const ENVIO2 = { ...ENVIO, nombre: 'Tirón', fecha: new Date(SESION2.startTime).toISOString() };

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
  ok('con red: se guarda con su clienteId y no queda nada en el móvil', [r.estado, r.sesionGuardada.clienteId, m.archivo, m.bandeja], ['guardada', 'cliente-0001', null, null]);
}

// --- Sin cobertura: a la bandeja, y se puede empezar otra ---
{
  const m = mundo({ red: false });
  await m.guardado.escribirSesion(SESION);
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('sin red: a la bandeja y la sesión en curso queda libre', [r.estado, m.archivo, m.porSubir()], ['pendiente', null, ['Empuje']]);
  await m.guardado.escribirSesion(SESION2);
  await m.guardado.terminar(SESION2, ENVIO2);
  ok('otra sin red: las dos esperan, en orden', m.porSubir(), ['Empuje', 'Tirón']);
  ok('subir sin red: sigue todo', [(await m.guardado.subir()).estado, m.porSubir()], ['pendiente', ['Empuje', 'Tirón']]);
  m.red = true;
  const r2 = await m.guardado.subir();
  ok('vuelve la red: se suben las dos, en orden, una vez cada una', [r2.estado, r2.guardadas.map((s) => s.nombre), m.servidor.length, m.porSubir()], ['guardada', ['Empuje', 'Tirón'], 2, []]);
  ok('sin nada en la bandeja, subir no hace nada', (await m.guardado.subir()).estado, 'nada');
}

// --- La respuesta se pierde: sin duplicados gracias al clienteId ---
{
  const m = mundo({ pierdeRespuesta: true });
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('el POST llegó pero la respuesta no: el móvil cree que está pendiente', [r.estado, m.servidor.length], ['pendiente', 1]);
  m.pierdeRespuesta = false;
  const r2 = await m.guardado.subir();
  ok('al subir, el servidor devuelve la que ya tiene y NO crea otra', [r2.estado, m.servidor.length, m.posts, r2.guardadas[0]._id], ['guardada', 1, 2, 's1']);
}
{
  // La app se cierra después de enviar y antes de borrar la sesión: terminar otra vez manda el mismo id.
  const m = mundo({ pierdeRespuesta: true });
  await m.guardado.escribirSesion(SESION);
  const conId = { ...SESION, clienteId: 'cliente-fijo-01' };
  await m.guardado.terminar(conId, ENVIO);
  m.pierdeRespuesta = false;
  m.bandeja = null; // como si se hubiera perdido la bandeja
  await m.guardado.terminar(conId, ENVIO);
  ok('terminar otra vez con la misma sesión: el mismo clienteId, una sola sesión', [m.servidor.length, m.servidor[0].clienteId], [1, 'cliente-fijo-01']);
}

// --- Varios disparadores a la vez (lo que pasó en el iPhone, 2026-11-30): una sola subida ---
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  const [a, b, c] = await Promise.all([m.guardado.subir(), m.guardado.subir(), m.guardado.subir()]);
  ok('tres subidas a la vez: un solo envío', [m.servidor.length, m.posts], [1, 1]);
  ok('…y las tres dicen lo mismo', [a.estado, b.estado, c.estado], ['guardada', 'guardada', 'guardada']);
}
{
  const m = mundo();
  const [a, b] = await Promise.all([m.guardado.terminar(SESION, ENVIO), m.guardado.terminar(SESION, ENVIO)]);
  ok('terminar dos veces seguidas (doble toque): una sola sesión', [m.servidor.length, a.estado, b.estado], [1, 'guardada', 'guardada']);
}
{
  // Terminar mientras se sube la bandeja: espera, no se queda con el resultado de la subida.
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  const [subida, fin] = await Promise.all([m.guardado.subir(), m.guardado.terminar(SESION2, ENVIO2)]);
  ok('subir y terminar a la vez: cada uno lo suyo, dos sesiones', [subida.estado, fin.estado, fin.sesionGuardada?.nombre, m.servidor.length], ['guardada', 'guardada', 'Tirón', 2]);
}

// --- Servidor caído o límite: pasajero ---
{
  const m = mundo({ respuestaPost: 503 });
  ok('5xx: a la bandeja', (await m.guardado.terminar(SESION, ENVIO)).estado, 'pendiente');
  m.respuestaPost = 429;
  ok('429: sigue en la bandeja', [(await m.guardado.subir()).estado, m.porSubir()], ['pendiente', ['Empuje']]);
}

// --- Datos no válidos: no se reintenta ---
{
  const m = mundo({ respuestaPost: 400, mensaje: 'La rutina indicada no existe o no pertenece al usuario' });
  await m.guardado.escribirSesion(SESION);
  const r = await m.guardado.terminar(SESION, ENVIO);
  ok('4xx al terminar: error con el mensaje del servidor', [r.estado, r.mensaje], ['error', 'La rutina indicada no existe o no pertenece al usuario']);
  ok('…y la sesión sigue en curso, fuera de la bandeja', [(await m.guardado.leer()).sesion.nombre, m.porSubir()], ['Empuje', []]);
}
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.red = true;
  m.respuestaPost = 400;
  const r = await m.guardado.subir();
  ok('4xx al subir y nada en curso: vuelve a "en curso" con el mensaje', [r.estado, r.mensaje, (await m.guardado.leer()).sesion.nombre, m.porSubir()], ['error', 'Error', 'Empuje', []]);
}
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  await m.guardado.terminar(SESION2, ENVIO2);
  await m.guardado.escribirSesion({ ...SESION, nombre: 'En curso' });
  m.red = true;
  m.respuestaPost = 400;
  const r = await m.guardado.subir();
  ok('4xx con otra en curso: se apartan, sin pisar la de ahora', [r.estado, (await m.guardado.leer()).sesion.nombre, m.porSubir()], ['pendiente', 'En curso', ['Empuje', 'Tirón']]);
  const posts = m.posts;
  await m.guardado.subir();
  ok('…y no se reenvían', m.posts, posts);
}

// --- La bandeja va con el usuario ---
{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.usuario = 'u2';
  await m.guardado.refrescar();
  m.red = true;
  ok('otra cuenta: no ve ni sube lo de la primera', [m.porSubir(), (await m.guardado.subir()).estado, m.servidor.length], [[], 'nada', 0]);
  m.usuario = 'u1';
  ok('vuelve la primera: se sube lo suyo', [(await m.guardado.subir()).estado, m.servidor.length], ['guardada', 1]);
}

{
  const m = mundo({ red: false });
  await m.guardado.terminar(SESION, ENVIO);
  m.usuario = 'u2';
  await m.guardado.terminar(SESION2, ENVIO2);
  await m.guardado.olvidarBandeja();
  m.usuario = 'u1';
  await m.guardado.refrescar();
  ok('olvidar la bandeja (borrar la cuenta): solo lo de esa cuenta', [m.porSubir(), JSON.parse(m.bandeja).entradas.length], [['Empuje'], 1]);
}

// --- Récords provisionales al quedar en la bandeja ---
{
  const m = mundo({ red: false });
  const conContexto = { ...SESION, ejercicios: [{ exerciseId: 'banca', exerciseNombre: 'Press banca' }], contexto: { datos: { banca: { record1RM: 100 } } } };
  const envio = { ...ENVIO, ejercicios: [{ exerciseId: 'banca', sets: [{ peso: 100, reps: 3 }] }] };
  const r = await m.guardado.terminar(conContexto, envio);
  ok('sin red: los récords provisionales, calculados en el móvil', r.records, [{ exerciseId: 'banca', nombre: 'Press banca', anterior: 100, nuevo: 110 }]);
}

// --- Una pendiente de antes del bloque 14 (sin clienteId) ---
{
  const m = mundo();
  m.archivo = JSON.stringify({ sesion: SESION, pendiente: ENVIO });
  const r = await m.guardado.subir();
  ok('pasa a la bandeja con un clienteId y se sube', [r.estado, m.servidor.length, m.servidor[0].clienteId, m.archivo], ['guardada', 1, 'cliente-0001', null]);
}
{
  const m = mundo();
  m.servidor.push({ _id: 'ya', workoutId: 'w1', fecha: ENVIO.fecha });
  m.archivo = JSON.stringify({ sesion: SESION, pendiente: ENVIO });
  await m.guardado.subir();
  ok('si ya había llegado, no se envía otra vez', [m.posts, m.servidor.length, m.archivo], [0, 1, null]);
}
{
  const m = mundo({ red: false });
  m.archivo = JSON.stringify({ sesion: SESION, pendiente: ENVIO });
  await m.guardado.subir();
  ok('sin red no se puede mirar: se queda como estaba', JSON.parse(m.archivo).pendiente.nombre, 'Empuje');
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
