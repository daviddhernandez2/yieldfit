// Prueba de extremo a extremo de una sesión de entrenamiento como la hace la app móvil (bloque 12),
// contra el servidor de DESARROLLO en marcha. Nunca contra producción: se niega si la URL no es local.
//
// Uso, desde /server, con el servidor arrancado:
//   node scripts/pruebas/sesionMovil.e2e.js
//
// Usa el MISMO código que la app (compartido/): prepararSesion para empezar la rutina, el reducer
// para marcar series y construirEnvio para lo que se guarda. Comprueba también lo que necesita el
// guardado con reintento de la app (src/sesion/guardado.js): que la sesión guardada se encuentra
// entre las últimas por su hora de inicio, para no crearla dos veces.
//
// Crea una cuenta inventada (prueba-sesion-movil-<fecha>@yieldfit.test) en modo móvil y la borra
// SIEMPRE al terminar (finally), con DELETE /api/auth/me. Gasta 1 de los 5 registros por hora.

import { construirEnvio, prepararSesion, sesionReducer } from '../../../compartido/sesionActiva.js';
import { recordsDeSesion } from '../../../compartido/records.js';

// 127.0.0.1 y no localhost: en este Mac, node resuelve localhost por IPv6 y el servidor escucha en IPv4.
const API = process.env.API ?? 'http://127.0.0.1:3000/api';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(API + '/')) {
  console.error(`Solo contra el servidor de desarrollo local. API=${API}`);
  process.exit(1);
}

const email = `prueba-sesion-movil-${Date.now()}@yieldfit.test`;
const password = 'Prueba-sesion-12345';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

let token = null;
const pedir = async (ruta, { method = 'GET', cuerpo, cabeceras = {} } = {}) => {
  const r = await fetch(API + ruta, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Cliente': 'movil', ...(token && { Authorization: `Bearer ${token}` }), ...cabeceras },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { status: r.status, datos: r.status === 204 ? null : await r.json().catch(() => null) };
};

let n = 0;
const crearId = () => `id${++n}`;
let creada = false;

try {
  // --- Registro en modo móvil (como app/registro.jsx) ---
  const reg = await pedir('/auth/register', { method: 'POST', cuerpo: { email, password, nombreCompleto: 'Prueba sesión móvil', fechaNacimiento: '1990-01-01' } });
  ok('registro en modo móvil: 201 con el token de renovación en el cuerpo', [reg.status, typeof reg.datos?.refreshToken], [201, 'string']);
  if (reg.status !== 201) throw new Error(`registro: ${reg.status} ${reg.datos?.message}`);
  creada = true;
  token = reg.datos.token;

  // --- Una rutina con dos ejercicios de su catálogo (los presets clonados al registrarse) ---
  const { datos: cat } = await pedir('/exercises');
  const { datos: opc } = await pedir('/exercises/opciones');
  const fuerza = cat.exercises.filter((e) => e.tipo !== 'Cardio').slice(0, 2);
  const cardio = cat.exercises.find((e) => e.tipo === 'Cardio');
  const rutina = await pedir('/workouts', {
    method: 'POST',
    cuerpo: {
      nombre: 'Prueba móvil',
      ejercicios: [...fuerza, cardio].filter(Boolean).map((e, orden) => ({ exerciseId: e._id, numSeries: 2, descansoSegundos: 60, orden })),
    },
  });
  ok('rutina creada', rutina.status, 201);

  // --- Empezar (como src/sesion/empezar.js) ---
  const { datos: wo } = await pedir(`/workouts/${rutina.datos.workout._id}`);
  const { sesion, error } = prepararSesion({ workout: wo.workout, catalogo: cat.exercises, opciones: opc.opciones, crearId });
  ok('prepararSesion: sin error, con el cardio bloqueado', [error, sesion?.ejercicios.map((e) => e.bloqueado)], [undefined, cardio ? [false, false, true] : [false, false]]);

  // --- Entrenar: escribir y marcar con el reducer (como app/sesion.jsx) ---
  let s = sesion;
  s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { peso: '62,5', reps: '8', rpe: 8 } });
  s = sesionReducer(s, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 1, setIndex: 1, cambios: { peso: '20', reps: '12' } });
  s = sesionReducer(s, { type: 'alternarCompletada', exerciseIndex: 1, setIndex: 1 });
  s = sesionReducer(s, { type: 'escribirNotas', texto: 'Desde la prueba de la app' });

  // --- Guardar (como src/sesion/guardado.js) ---
  const envio = construirEnvio(s, { ahora: s.startTime + 45 * 60 * 1000 });
  const guardada = await pedir('/sessions', { method: 'POST', cuerpo: envio });
  ok('la API acepta lo que envía la app: 201', guardada.status, 201);
  const ej0 = guardada.datos?.session?.ejercicios?.[0];
  ok('peso con coma del teclado del móvil, reps y RPE guardados', [ej0?.sets?.[0]?.peso, ej0?.sets?.[0]?.reps, ej0?.sets?.[0]?.rpe], [62.5, 8, 8]);
  ok('solo las series hechas; el cardio bloqueado no se envía', guardada.datos?.session?.ejercicios?.map((e) => e.sets.length), [1, 1]);
  ok('primera vez: sin récords (no hay marca anterior que batir)', recordsDeSesion(guardada.datos?.session).length, 0);

  // --- Otra sesión, más pesada en el primero: récord, como el aviso de la app al volver ---
  let s2 = { ...prepararSesion({ workout: wo.workout, catalogo: cat.exercises, opciones: opc.opciones, crearId }).sesion, startTime: s.startTime + 24 * 60 * 60 * 1000 };
  s2 = sesionReducer(s2, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { peso: '70', reps: '8' } });
  s2 = sesionReducer(s2, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  const segunda = await pedir('/sessions', { method: 'POST', cuerpo: construirEnvio(s2, { ahora: s2.startTime + 30 * 60 * 1000 }) });
  const records = recordsDeSesion(segunda.datos?.session);
  ok('segunda sesión más pesada: un récord con la marca anterior (recordsDeSesion, compartido)', [segunda.status, records.length, records[0]?.anterior != null], [201, 1, true]);

  // --- Lo que mira el reintento para no duplicar ---
  const { datos: ultimas } = await pedir('/sessions?limite=20');
  const encontrada = ultimas.sessions.find((x) => new Date(x.fecha).toISOString() === envio.fecha && String(x.workoutId) === String(envio.workoutId));
  ok('la sesión guardada se encuentra por su hora de inicio y su rutina', Boolean(encontrada), true);

  // --- La racha del widget ---
  const zona = encodeURIComponent('Europe/Madrid');
  const { status, datos: act } = await pedir(`/estadisticas/actividad?zona=${zona}`);
  ok('el widget recibe la racha', [status, typeof act?.actividad?.racha?.semanas], [200, 'number']);
} catch (e) {
  fallos++;
  console.error('FALLO inesperado:', e.message);
} finally {
  // Borrar la cuenta SIEMPRE (como app/cuenta.jsx): se lleva también la rutina y la sesión.
  if (creada) {
    const borrado = await pedir('/auth/me', { method: 'DELETE', cuerpo: { password } });
    ok('cuenta de prueba borrada (DELETE /auth/me, como en la app)', borrado.status, 204);
  }
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
