// Pruebas del descanso (bloque 12a, paso 4) con piezas falsas. Desde mobile/:
//   node src/descanso/controlador.test.js

import { crearDescanso, ID_NOTIFICACION } from './controlador.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Un mundo falso: reloj, permiso, notificaciones programadas, Live Activities y almacén.
const mundo = ({ permiso = 'sin-preguntar', responde = 'concedido', acepta = true, conActividad = true, actividadFalla = false, android = false, exacta = false, aceptaAlarma = true, concedeEnAjustes = true } = {}) => {
  const m = { reloj: 1_000_000, permiso, preguntas: 0, explicaciones: 0, exacta, explicacionesAlarma: 0, ajustesAbiertos: 0, programadas: new Map(), actividades: new Map(), siguienteId: 1, datos: new Map() };
  m.descanso = crearDescanso({
    ahora: () => m.reloj,
    explicarPermiso: async () => { m.explicaciones++; return acepta; },
    explicarAlarma: async () => { m.explicacionesAlarma++; return aceptaAlarma; },
    alarmaExacta: android
      ? { concedida: async () => m.exacta, pedir: async () => { m.ajustesAbiertos++; m.exacta = concedeEnAjustes; return m.exacta; } }
      : null,
    notificaciones: {
      estadoPermiso: async () => m.permiso,
      pedirPermiso: async () => { m.preguntas++; m.permiso = responde; return responde; },
      programar: async (id, fecha, titulo, texto) => void m.programadas.set(id, { fecha: fecha.getTime(), titulo, texto }),
      cancelar: async (id) => void m.programadas.delete(id),
    },
    actividad: conActividad
      ? {
          empezar: async (props, stale) => { if (actividadFalla) throw new Error('Target does not include NSSupportsLiveActivities'); const id = `a${m.siguienteId++}`; m.actividades.set(id, { props, stale: stale.getTime() }); return id; },
          actualizar: async (id, props, stale) => void m.actividades.set(id, { props, stale: stale.getTime() }),
          terminar: async (id) => void m.actividades.delete(id),
        }
      : null,
    almacen: { leer: async (k) => m.datos.get(k) ?? null, guardar: async (k, v) => void m.datos.set(k, v), borrar: async (k) => void m.datos.delete(k) },
  });
  return m;
};
const SERIE = { segundos: 90, rutina: 'Empuje', siguiente: 'Press banca, serie 2' };

// --- Permiso: al empezar el primer descanso, con explicación; nunca antes ---
{
  const m = mundo();
  ok('crear el descanso no pregunta nada (abrir la app no pide permiso)', [m.preguntas, m.explicaciones], [0, 0]);
  const r = await m.descanso.empezar(SERIE);
  ok('primer descanso: explica y luego pide el permiso', [m.explicaciones, m.preguntas], [1, 1]);
  ok('concedido: sonará', r.sonara, true);
  ok('la notificación se programa a la hora de fin', m.programadas.get(ID_NOTIFICACION), { fecha: 1_000_000 + 90_000, titulo: 'Descanso terminado', texto: 'Siguiente: Press banca, serie 2' });
  await m.descanso.empezar(SERIE);
  ok('el segundo descanso ya no pregunta', [m.explicaciones, m.preguntas], [1, 1]);
}
{
  const m = mundo({ responde: 'denegado' });
  const r = await m.descanso.empezar(SERIE);
  ok('denegado: el descanso funciona igual (Live Activity) y avisa de que no sonará', [r.sonara, m.actividades.size, m.programadas.size], [false, 1, 0]);
  await m.descanso.empezar(SERIE);
  ok('denegado: no vuelve a preguntar (iOS solo pregunta una vez)', m.preguntas, 1);
}
{
  const m = mundo({ acepta: false });
  const r = await m.descanso.empezar(SERIE);
  ok('si tras la explicación dice "ahora no", no se pide el permiso y no sonará', [m.preguntas, r.sonara], [0, false]);
}

// --- Live Activity: staleDate = hora de fin ---
{
  const m = mundo({ permiso: 'concedido' });
  await m.descanso.empezar(SERIE);
  const [a] = [...m.actividades.values()];
  ok('Live Activity con inicio, fin y staleDate en la hora de fin', [a.props.inicio, a.props.fin, a.stale], [1_000_000, 1_090_000, 1_090_000]);
  await m.descanso.empezar(SERIE);
  ok('un descanso nuevo sustituye a la actividad anterior (solo hay una)', m.actividades.size, 1);
}

// --- La notificación sigue al temporizador ---
{
  const m = mundo({ permiso: 'concedido' });
  await m.descanso.empezar(SERIE);
  m.reloj += 10_000;
  await m.descanso.cambiar(15);
  ok('+15 s: la notificación se reprograma', m.programadas.get(ID_NOTIFICACION).fecha, 1_105_000);
  const [a] = [...m.actividades.values()];
  ok('+15 s: la Live Activity y su staleDate también', [a.props.fin, a.stale], [1_105_000, 1_105_000]);
  await m.descanso.cambiar(-200);
  ok('restar más de lo que queda: termina ahora, no en el pasado', m.programadas.get(ID_NOTIFICACION).fecha, 1_010_000);
  await m.descanso.terminar();
  ok('saltar o terminar la sesión: cancela la notificación y cierra la actividad', [m.programadas.size, m.actividades.size], [0, 0]);
  ok('…y lo olvida', await m.descanso.actual(), null);
}
{
  const m = mundo({ permiso: 'denegado' });
  await m.descanso.empezar(SERIE);
  await m.descanso.cambiar(15);
  ok('sin permiso, cambiar no programa nada', m.programadas.size, 0);
}

// --- Al volver a la app ---
{
  const m = mundo({ permiso: 'concedido' });
  await m.descanso.empezar(SERIE);
  m.reloj += 30_000;
  ok('volver a mitad: sigue en curso y la actividad sigue', [(await m.descanso.alVolver())?.fin, m.actividades.size], [1_090_000, 1]);
  m.reloj += 120_000;
  ok('volver cuando ya terminó: cierra la Live Activity y lo olvida', [await m.descanso.alVolver(), m.actividades.size, await m.descanso.actual()], [null, 0, null]);
  ok('sin descanso en curso: no hace nada', await m.descanso.alVolver(), null);
}
{
  // Salir de la sesión y volver a entrar: el descanso recuerda la serie que lo empezó (12c, paso 10).
  const m = mundo({ permiso: 'concedido' });
  await m.descanso.empezar({ ...SERIE, serieId: 'serie-7' });
  m.reloj += 10_000;
  const d = await m.descanso.alVolver();
  ok('al volver: la serie del descanso, con su inicio y su fin', [d?.serieId, d?.inicio, d?.fin], ['serie-7', 1_000_000, 1_090_000]);
  await m.descanso.empezar(SERIE);
  ok('sin serieId (una versión anterior): null, y la pastilla no se enciende', (await m.descanso.actual())?.serieId, null);
}

// --- La Live Activity falla al empezar (lo que pasó en el iPhone, 2026-11-30) ---
{
  const m = mundo({ permiso: 'concedido', actividadFalla: true });
  const r = await m.descanso.empezar(SERIE);
  ok('si la Live Activity falla, el descanso sigue: aviso programado y guardado', [r.sonara, r.conActividad, m.programadas.size, (await m.descanso.actual())?.fin], [true, false, 1, 1_090_000]);
  await m.descanso.terminar();
  ok('…y "Saltar" cancela el aviso', m.programadas.size, 0);
}

// --- Sin Live Activity (Android, de momento) ---
{
  const m = mundo({ permiso: 'concedido', conActividad: false });
  const r = await m.descanso.empezar(SERIE);
  ok('sin Live Activity: el aviso funciona igual', [r.sonara, m.programadas.size], [true, 1]);
  await m.descanso.terminar();
  ok('…y se cancela igual', m.programadas.size, 0);
}

// --- Android: alarmas exactas (SCHEDULE_EXACT_ALARM) ---
{
  const m = mundo({ permiso: 'concedido', android: true, exacta: true });
  const r = await m.descanso.empezar(SERIE);
  ok('Android con alarma exacta concedida: no explica nada y es puntual', [m.explicacionesAlarma, m.ajustesAbiertos, r.puntual, m.programadas.size], [0, 0, true, 1]);
}
{
  const m = mundo({ permiso: 'concedido', android: true });
  const r = await m.descanso.empezar(SERIE);
  ok('sin conceder: el primer descanso explica y lleva a Ajustes; si lo concede, puntual', [m.explicacionesAlarma, m.ajustesAbiertos, r.puntual, m.programadas.size], [1, 1, true, 1]);
}
{
  const m = mundo({ permiso: 'concedido', android: true, concedeEnAjustes: false });
  const r = await m.descanso.empezar(SERIE);
  ok('no lo concede en Ajustes: el aviso se programa igual (no exacto) y avisa del retraso', [r.sonara, r.puntual, m.programadas.size], [true, false, 1]);
  const r2 = await m.descanso.empezar(SERIE);
  ok('…y el siguiente descanso ya no explica ni abre Ajustes, pero sigue avisando', [m.explicacionesAlarma, m.ajustesAbiertos, r2.puntual], [1, 1, false]);
}
{
  const m = mundo({ permiso: 'concedido', android: true, aceptaAlarma: false });
  const r = await m.descanso.empezar(SERIE);
  ok('"Ahora no" tras la explicación: no abre Ajustes, aviso programado y avisa del retraso', [m.ajustesAbiertos, r.puntual, m.programadas.size], [0, false, 1]);
}
{
  const m = mundo({ android: true, responde: 'denegado' });
  const r = await m.descanso.empezar(SERIE);
  ok('sin permiso de notificaciones no se pide el de alarmas (no hay aviso que adelantar)', [m.explicacionesAlarma, m.ajustesAbiertos, r.sonara], [0, 0, false]);
}
{
  const m = mundo({ permiso: 'concedido', android: true, exacta: false });
  m.datos.set('yieldfit.alarma-explicada', '1');
  m.exacta = true; // lo concedió después desde Ajustes, por su cuenta
  const r = await m.descanso.empezar(SERIE);
  ok('si lo concede más tarde por su cuenta, vuelve a ser puntual', r.puntual, true);
}
{
  const m = mundo({ permiso: 'concedido' });
  const r = await m.descanso.empezar(SERIE);
  ok('iOS (sin alarmaExacta): siempre puntual, sin explicaciones', [r.puntual, m.explicacionesAlarma], [true, 0]);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
