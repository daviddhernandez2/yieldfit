// Pruebas de compartido/sesionActiva.js. Sin dependencias: desde la raíz,
//   node compartido/sesionActiva.test.js
// Repetirlas siempre que se cambie el reducer.

import { sesionReducer, seriesAlReemplazar, construirEnvio, calcularResumen, buildActiveSessionFromWorkout, prepararSesion, accionReemplazar, accionAñadir, serieAnterior, ordenarPorTipo, numerosDeSerie, calentamientosAnteriores, accionGuardarAnteriores } from './sesionActiva.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

// Congela un objeto entero: si el reducer intentara modificar la sesión que recibe, lanzaría
// un error. Así se prueba que devuelve copias.
const congelar = (o) => {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(congelar);
    Object.freeze(o);
  }
  return o;
};

// Simula el viaje real: lo que hay en localStorage es texto (JSON), y se lee con JSON.parse.
const desdeLocalStorage = (sesion) => congelar(JSON.parse(JSON.stringify(sesion)));

// Forma EXACTA que guarda hoy la app (buildActiveSessionFromWorkout + bloques 5 y 5b).
const SESION_ACTUAL = {
  startTime: 1763900000000,
  workoutId: 'w1',
  nombre: 'Tirón',
  ejercicios: [
    {
      exerciseId: 'peso-muerto',
      exerciseNombre: 'Peso muerto',
      grupoMuscular: 'Espalda',
      tipo: 'Pesas libres',
      bloqueado: false,
      descansoSegundos: 120,
      sets: [
        { id: 's1', peso: '', reps: '', completada: false },
        { id: 's2', peso: '140', reps: '', completada: false },
      ],
    },
    { exerciseId: 'cinta', exerciseNombre: 'Cinta de correr', bloqueado: true, descansoSegundos: 0, sets: [] },
  ],
  anteriores: { 'peso-muerto': { fecha: '2026-11-16T18:00:00.000Z', sets: [{ numeroSerie: 1, peso: 135, reps: 9 }, { numeroSerie: 2, peso: 135, reps: 7 }] } },
};

// Forma de una sesión empezada ANTES de los bloques 5 y 5b (sin `bloqueado` ni `anteriores`).
const SESION_ANTIGUA = {
  startTime: 1763800000000,
  workoutId: 'w2',
  nombre: 'Empuje',
  ejercicios: [
    { exerciseId: 'press', exerciseNombre: 'Press banca', descansoSegundos: 90, sets: [{ id: 'a1', peso: '', reps: '', completada: false }] },
  ],
};

const claves = (o) => Object.keys(o).sort();

// --- Forma de los datos (requisito: una sesión a medias sobrevive al deploy) ---
for (const [nombre, original] of [['actual', SESION_ACTUAL], ['antigua', SESION_ANTIGUA]]) {
  let s = sesionReducer(null, { type: 'cargar', sesion: desdeLocalStorage(original) });
  ok(`[${nombre}] cargar devuelve la sesión tal cual`, s, original);
  s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { peso: '100' } });
  s = sesionReducer(s, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  s = sesionReducer(s, { type: 'añadirSerie', exerciseIndex: 0, id: 'nueva' });
  s = sesionReducer(s, { type: 'quitarSerie', exerciseIndex: 0, setIndex: 1 });
  const viaje = JSON.parse(JSON.stringify(s)); // se puede volver a guardar en localStorage
  ok(`[${nombre}] mismas claves de sesión tras todas las acciones`, claves(viaje), claves(original));
  ok(`[${nombre}] mismas claves de ejercicio`, claves(viaje.ejercicios[0]), claves(original.ejercicios[0]));
  ok(`[${nombre}] mismas claves de serie`, claves(viaje.ejercicios[0].sets[0]), claves(original.ejercicios[0].sets[0]));
}

// --- Cada acción ---
const base = desdeLocalStorage(SESION_ACTUAL);

let s = sesionReducer(base, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { reps: '8' } });
ok('actualizarSerie cambia solo ese campo', s.ejercicios[0].sets[0], { id: 's1', peso: '', reps: '8', completada: false });
ok('actualizarSerie no toca las demás series (mismo objeto)', s.ejercicios[0].sets[1] === base.ejercicios[0].sets[1], true);
ok('actualizarSerie no toca los demás ejercicios (mismo objeto)', s.ejercicios[1] === base.ejercicios[1], true);

s = sesionReducer(base, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
ok('marcar serie vacía: se rellena con la vez anterior', s.ejercicios[0].sets[0], { id: 's1', peso: '135', reps: '9', completada: true });
s = sesionReducer(base, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 1 });
ok('marcar con peso escrito: solo se rellenan las reps', s.ejercicios[0].sets[1], { id: 's2', peso: '140', reps: '7', completada: true });
s = sesionReducer(s, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 1 });
ok('desmarcar: no borra lo rellenado', s.ejercicios[0].sets[1], { id: 's2', peso: '140', reps: '7', completada: false });
s = sesionReducer(desdeLocalStorage(SESION_ANTIGUA), { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
ok('marcar sin "anteriores" (sesión antigua): se queda vacía, como antes', s.ejercicios[0].sets[0], { id: 'a1', peso: '', reps: '', completada: true });

s = sesionReducer(base, { type: 'añadirSerie', exerciseIndex: 0, id: 'x' });
ok('añadirSerie añade una vacía al final con el id recibido', s.ejercicios[0].sets.at(-1), { id: 'x', peso: '', reps: '', completada: false });
s = sesionReducer(base, { type: 'quitarSerie', exerciseIndex: 0, setIndex: 0 });
ok('quitarSerie quita esa y deja las demás', s.ejercicios[0].sets.map((x) => x.id), ['s2']);

s = sesionReducer(desdeLocalStorage(SESION_ANTIGUA), { type: 'guardarAnteriores', anteriores: { press: { sets: [] } } });
ok('guardarAnteriores', s.anteriores, { press: { sets: [] } });

// --- Reemplazar (bloque 6) ---
const conHecha = sesionReducer(base, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
s = sesionReducer(conHecha, { type: 'reemplazarEjercicio', exerciseIndex: 0, exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', ids: ['r1', 'r2'] });
ok('reemplazar: el nuevo ocupa el mismo sitio, con las mismas series vacías y el mismo descanso', s.ejercicios[0], {
  exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', bloqueado: false, descansoSegundos: 120,
  sets: [{ id: 'r1', peso: '', reps: '', completada: false }, { id: 'r2', peso: '', reps: '', completada: false }],
});
ok('reemplazar: lo hecho del anterior se pierde', s.ejercicios[0].sets.some((x) => x.completada), false);
ok('reemplazar: los demás ejercicios no cambian (mismo objeto)', s.ejercicios[1] === conHecha.ejercicios[1], true);
const sinDetalle = sesionReducer(conHecha, { type: 'reemplazarEjercicio', exerciseIndex: 0, exerciseId: 'remo', exerciseNombre: 'Remo', ids: ['r1'] });
ok('reemplazar sin grupo ni tipo (versión anterior de la pantalla): no añade esos campos', ['grupoMuscular' in sinDetalle.ejercicios[0], 'tipo' in sinDetalle.ejercicios[0]], [false, false]);
ok('reemplazar: misma forma que en localStorage', claves(JSON.parse(JSON.stringify(s)).ejercicios[0]), claves(SESION_ACTUAL.ejercicios[0]));
ok('seriesAlReemplazar: las mismas, y al menos 1', [seriesAlReemplazar({ sets: [1, 2, 3] }), seriesAlReemplazar({ sets: [] })], [3, 1]);

s = sesionReducer(base, { type: 'añadirAnteriores', anteriores: { remo: { sets: [{ peso: 60, reps: 10 }] } } });
ok('añadirAnteriores: suma el nuevo y conserva los que había', Object.keys(s.anteriores).sort(), ['peso-muerto', 'remo']);
s = sesionReducer(desdeLocalStorage(SESION_ANTIGUA), { type: 'añadirAnteriores', anteriores: { remo: { sets: [] } } });
ok('añadirAnteriores sin "anteriores" previos: no los crea (se pedirán todos al reabrir)', 'anteriores' in s, false);

// --- Añadir ejercicios (bloque 11d) ---
s = sesionReducer(base, { type: 'añadirEjercicios', ejercicios: [
  { exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', descansoSegundos: 90, ids: ['a1', 'a2', 'a3'] },
  { exerciseId: 'curl', exerciseNombre: 'Curl', descansoSegundos: 90, ids: ['b1'] },
] });
ok('añadir: van al final, en el orden elegido', s.ejercicios.map((e) => e.exerciseId), ['peso-muerto', 'cinta', 'remo', 'curl']);
ok('añadir: con sus series vacías y el descanso de la acción', s.ejercicios[2], {
  exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', bloqueado: false, descansoSegundos: 90,
  sets: [{ id: 'a1', peso: '', reps: '', completada: false }, { id: 'a2', peso: '', reps: '', completada: false }, { id: 'a3', peso: '', reps: '', completada: false }],
});
ok('añadir: los que había son los mismos objetos', s.ejercicios[0] === base.ejercicios[0], true);
ok('añadir sin grupo ni tipo: no añade esos campos', ['grupoMuscular' in s.ejercicios[3], 'tipo' in s.ejercicios[3]], [false, false]);

// Pictograma (bloque 10): el presetId entra con el ejercicio y no se hereda del reemplazado.
const conPreset = sesionReducer(conHecha, { type: 'reemplazarEjercicio', exerciseIndex: 0, exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', presetId: 'remo-barra', ids: ['r1'] });
ok('reemplazar guarda el presetId del nuevo', conPreset.ejercicios[0].presetId, 'remo-barra');
const sinPreset = sesionReducer(conPreset, { type: 'reemplazarEjercicio', exerciseIndex: 0, exerciseId: 'mio', exerciseNombre: 'Mío', grupoMuscular: 'Espalda', tipo: 'Poleas', ids: ['r1'] });
ok('reemplazar por uno sin preset no hereda el anterior', 'presetId' in sinPreset.ejercicios[0], false);
const añadidoConPreset = sesionReducer(conHecha, { type: 'añadirEjercicios', ejercicios: [{ exerciseId: 'remo', exerciseNombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres', presetId: 'remo-barra', descansoSegundos: 90, ids: ['a1'] }] });
ok('añadir guarda el presetId', añadidoConPreset.ejercicios.at(-1).presetId, 'remo-barra');
ok('añadir: misma forma que en localStorage', claves(JSON.parse(JSON.stringify(s)).ejercicios[2]), claves(SESION_ACTUAL.ejercicios[0]));

// --- Esfuerzo (bloque 5c) ---
const conRpeAnterior = { ...base, anteriores: { ...(base.anteriores ?? {}), [base.ejercicios[0].exerciseId]: { sets: [{ peso: 100, reps: 5, rpe: 8.5 }] } } };
s = sesionReducer(conRpeAnterior, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { peso: '', reps: '' } });
s = sesionReducer(s, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
ok('esfuerzo: al marcar, peso y reps se rellenan con la vez anterior pero el RPE no', [s.ejercicios[0].sets[0].peso, s.ejercicios[0].sets[0].reps, 'rpe' in s.ejercicios[0].sets[0]], ['100', '5', false]);
s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { rpe: 9 } });
ok('esfuerzo: elegido, se guarda en la serie', s.ejercicios[0].sets[0].rpe, 9);
s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { rpe: null } });
ok('esfuerzo: "Quitar" lo deja vacío', s.ejercicios[0].sets[0].rpe, null);

// --- Notas (bloque 11d) ---
s = sesionReducer(base, { type: 'escribirNotas', texto: 'hombro cargado ' });
ok('notas: guarda el texto tal cual (se recorta al guardar la sesión)', s.notas, 'hombro cargado ');
ok('notas: los ejercicios son los mismos objetos', s.ejercicios === base.ejercicios, true);
s = sesionReducer(base, { type: 'guardarNotaAnterior', notaAnterior: null });
ok('nota anterior: null se guarda (ya pedida, no hay)', 'notaAnterior' in s && s.notaAnterior === null, true);
s = sesionReducer(base, { type: 'guardarNotaAnterior', notaAnterior: { texto: 'bajar peso', fecha: '2026-11-20T18:00:00.000Z' } });
ok('nota anterior: sobrevive al viaje por localStorage', JSON.parse(JSON.stringify(s)).notaAnterior, { texto: 'bajar peso', fecha: '2026-11-20T18:00:00.000Z' });

// --- Mover ejercicios (bloque 9b) ---
s = sesionReducer(base, { type: 'moverEjercicio', desde: 0, hasta: 1 });
ok('mover: cambia el orden de los ejercicios', s.ejercicios.map((e) => e.exerciseId), ['cinta', 'peso-muerto']);
ok('mover: los ejercicios son los mismos objetos (no se copian)', s.ejercicios[1] === base.ejercicios[0], true);
ok('mover: misma forma que en localStorage', claves(JSON.parse(JSON.stringify(s))), claves(SESION_ACTUAL));

let error = '';
try { sesionReducer(base, { type: 'inventada' }); } catch (e) { error = e.message; }
ok('acción desconocida: error explícito', error, 'Acción desconocida en sesionReducer: inventada');

// --- Bloque 12: construir, resumen y envío (compartidos con la app móvil) ---
{
  let n = 0;
  const rutina = { _id: 'w1', nombre: 'Empuje', ejercicios: [{ exerciseId: 'e1', numSeries: 2, descansoSegundos: 90 }, { exerciseId: { _id: 'e2', nombre: 'Cinta' }, numSeries: 3, descansoSegundos: 0 }] };
  const sesion = buildActiveSessionFromWorkout(rutina, new Map([['e1', 'Press banca']]), new Set(['e2']), new Map([['e1', { grupoMuscular: 'pecho', tipo: 'barra', presetId: 'press-banca' }]]), () => `id${++n}`);
  ok('construir: ids del que los crea (la app no tiene crypto.randomUUID)', sesion.ejercicios[0].sets.map((x) => x.id), ['id1', 'id2']);
  ok('construir: nombre del mapa o del populate, y bloqueado sin series', [sesion.ejercicios[0].exerciseNombre, sesion.ejercicios[1].exerciseNombre, sesion.ejercicios[1].sets.length], ['Press banca', 'Cinta', 0]);
  ok('construir: pictograma y grupo', [sesion.ejercicios[0].presetId, sesion.ejercicios[0].grupoMuscular], ['press-banca', 'pecho']);

  const hecha = {
    ...sesion,
    startTime: Date.UTC(2026, 11, 1, 18, 0),
    notas: '  ',
    ejercicios: [
      { ...sesion.ejercicios[0], sets: [{ id: 'a', peso: '82,5', reps: '5', rpe: 8, completada: true }, { id: 'b', peso: '80', reps: '5', completada: false }] },
      { exerciseId: 'e3', exerciseNombre: 'Borrado', sets: [{ id: 'c', peso: '10', reps: '10', completada: true }] },
    ],
  };
  ok('resumen: ejercicios y series hechas', calcularResumen(hecha), { ejerciciosCompletados: 2, setsCompletados: 2 });
  const envio = construirEnvio(hecha, { idsBorrados: new Set(['e3']), ahora: Date.UTC(2026, 11, 1, 19, 2) });
  ok('envío: solo series hechas, sin los borrados, peso con coma del teclado del móvil', envio.ejercicios, [{ exerciseId: 'e1', sets: [{ numeroSerie: 1, peso: 82.5, reps: 5, rpe: 8 }] }]);
  ok('envío: duración, fecha y notas vacías fuera', [envio.duracionSegundos, envio.fecha, envio.notas], [3720, '2026-12-01T18:00:00.000Z', undefined]);
}

// --- Empezar una rutina (prepararSesion, web y app) ---
{
  const opciones = { tipos: [{ value: 'Barra' }, { value: 'Cardio', disponible: false }] };
  const catalogo = [{ _id: 'e1', nombre: 'Press', tipo: 'Barra' }, { _id: 'e2', nombre: 'Cinta', tipo: 'Cardio' }];
  const rutina = (ids) => ({ _id: 'w', nombre: 'R', ejercicios: ids.map((id) => ({ exerciseId: id, numSeries: 1, descansoSegundos: 60 })) });
  const crearId = () => 'x';
  ok('ejercicio borrado: se descarta sin aviso', prepararSesion({ workout: rutina(['e1', 'borrado']), catalogo, opciones, crearId }).sesion.ejercicios.map((e) => e.exerciseId), ['e1']);
  ok('sin ninguno disponible: error', prepararSesion({ workout: rutina(['borrado']), catalogo, opciones, crearId }).error, 'Esta rutina no tiene ejercicios disponibles. Edítala para añadir alguno.');
  ok('solo cardio: error', prepararSesion({ workout: rutina(['e2']), catalogo, opciones, crearId }).error, 'Esta rutina solo tiene ejercicios de cardio, que estarán disponibles próximamente.');
  ok('cardio junto a otros: entra bloqueado', prepararSesion({ workout: rutina(['e1', 'e2']), catalogo, opciones, crearId }).sesion.ejercicios.map((e) => e.bloqueado), [false, true]);
}

// --- Reemplazar y añadir desde el catálogo (web y app) ---
{
  let n = 0;
  const crearId = () => `n${++n}`;
  const sesion = { ejercicios: [{ exerciseId: 'e1', exerciseNombre: 'A', descansoSegundos: 120, sets: [{ id: 'a' }, { id: 'b' }] }] };
  const nuevo = { _id: 'e9', nombre: 'Remo', grupoMuscular: 'espalda', tipo: 'Barra', presetId: 'remo-barra' };
  const reemplazada = sesionReducer(sesion, accionReemplazar(sesion, 0, nuevo, crearId));
  ok('reemplazar: mismas series y descanso, con su pictograma', [reemplazada.ejercicios[0].sets.map((s) => s.id), reemplazada.ejercicios[0].descansoSegundos, reemplazada.ejercicios[0].presetId], [['n1', 'n2'], 120, 'remo-barra']);
  const añadida = sesionReducer(sesion, accionAñadir([nuevo], crearId));
  ok('añadir: al final, 3 series y 90 s por defecto', [añadida.ejercicios.length, añadida.ejercicios[1].sets.length, añadida.ejercicios[1].descansoSegundos], [2, 3, 90]);
}

// --- Calentamiento y hora de completar (bloque 13c) ---
{
  const C = 'calentamiento';
  const serie = (id, extra = {}) => ({ id, peso: '', reps: '', completada: false, ...extra });
  const conSets = (sets, anteriores) => congelar({ ejercicios: [{ exerciseId: 'e1', exerciseNombre: 'Press', descansoSegundos: 90, sets }], ...(anteriores && { anteriores }) });
  const ids = (sesion) => sesion.ejercicios[0].sets.map((x) => x.id);
  const tipos = (sesion) => sesion.ejercicios[0].sets.map((x) => x.tipoSerie ?? 'normal');

  // Hora de completar: la pone el componente (ahora, en ms) y se quita al desmarcar.
  let t = sesionReducer(conSets([serie('a')]), { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0, ahora: Date.UTC(2026, 11, 8, 18, 30) });
  ok('marcar con ahora: apunta completadaEn en ISO', t.ejercicios[0].sets[0].completadaEn, '2026-12-08T18:30:00.000Z');
  t = sesionReducer(t, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  ok('desmarcar: quita completadaEn', 'completadaEn' in t.ejercicios[0].sets[0], false);

  // Pasar de grupo: el calentamiento va delante y cada grupo conserva su orden.
  const cuatro = conSets([serie('a'), serie('b'), serie('c'), serie('d')]);
  t = sesionReducer(cuatro, { type: 'alternarTipoSerie', exerciseIndex: 0, setIndex: 2 });
  ok('normal → calentamiento: pasa delante', [ids(t), tipos(t)], [['c', 'a', 'b', 'd'], [C, 'normal', 'normal', 'normal']]);
  t = sesionReducer(t, { type: 'alternarTipoSerie', exerciseIndex: 0, setIndex: 3 });
  ok('otra a calentamiento: queda la última de su grupo', ids(t), ['c', 'd', 'a', 'b']);
  t = sesionReducer(t, { type: 'alternarTipoSerie', exerciseIndex: 0, setIndex: 0 });
  ok('calentamiento → normal: la primera de las normales, sin el campo', [ids(t), 'tipoSerie' in t.ejercicios[0].sets[1]], [['d', 'c', 'a', 'b'], false]);
  ok('ordenarPorTipo es estable', ordenarPorTipo([serie('x'), serie('y', { tipoSerie: C }), serie('z'), serie('w', { tipoSerie: C })]).map((x) => x.id), ['y', 'w', 'x', 'z']);
  ok('numerosDeSerie: cada grupo por su cuenta', numerosDeSerie([serie('y', { tipoSerie: C }), serie('w', { tipoSerie: C }), serie('x'), serie('z')]), [1, 2, 1, 2]);

  // La vez anterior, emparejando dentro del tipo (decisión C).
  const anteriores = { e1: { sets: [{ peso: 40, reps: 10, tipoSerie: C }, { peso: 100, reps: 8 }, { peso: 100, reps: 6 }] } };
  const mezcla = conSets([serie('w', { tipoSerie: C }), serie('n1'), serie('n2'), serie('n3')], anteriores);
  ok('vez anterior: calentamiento con calentamiento', serieAnterior(mezcla, 0, 0), { peso: 40, reps: 10, rpe: null });
  ok('vez anterior: la 1.ª normal con la 1.ª normal', serieAnterior(mezcla, 0, 1), { peso: 100, reps: 8, rpe: null });
  ok('vez anterior: sin una 3.ª normal, nada', serieAnterior(mezcla, 0, 3), null);
  const sinCal = conSets([serie('n1'), serie('n2')], anteriores);
  ok('vez anterior: si hoy no hay calentamiento, la 1.ª normal sigue con la 1.ª normal', serieAnterior(sinCal, 0, 0), { peso: 100, reps: 8, rpe: null });
  t = sesionReducer(mezcla, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  ok('atajo de repetir con el calentamiento de la vez anterior', [t.ejercicios[0].sets[0].peso, t.ejercicios[0].sets[0].reps], ['40', '10']);

  // Herencia al empezar (decisión D): se añaden delante, solo si el ejercicio está sin tocar.
  ok('calentamientosAnteriores', [calentamientosAnteriores(anteriores.e1), calentamientosAnteriores(undefined)], [1, 0]);
  let n = 0;
  const crearId = () => `h${++n}`;
  const nueva = conSets([serie('n1'), serie('n2'), serie('n3')]);
  t = sesionReducer(nueva, accionGuardarAnteriores(nueva, anteriores, { conCalentamiento: true, crearId }));
  ok('herencia: 1 calentamiento delante y las 3 de la rutina igual', [ids(t), tipos(t)], [['h1', 'n1', 'n2', 'n3'], [C, 'normal', 'normal', 'normal']]);
  ok('herencia: guarda también los anteriores', t.anteriores, anteriores);
  t = sesionReducer(nueva, accionGuardarAnteriores(nueva, anteriores, { conCalentamiento: false, crearId }));
  ok('herencia en Lite (o sin la preferencia): no añade nada', ids(t), ['n1', 'n2', 'n3']);
  const empezada = conSets([serie('n1', { completada: true }), serie('n2')]);
  t = sesionReducer(empezada, accionGuardarAnteriores(empezada, anteriores, { conCalentamiento: true, crearId }));
  ok('herencia: con algo hecho (anteriores que llegan tarde), no añade nada', ids(t), ['n1', 'n2']);
  const conSuyo = conSets([serie('w', { tipoSerie: C }), serie('n1')]);
  t = sesionReducer(conSuyo, accionGuardarAnteriores(conSuyo, anteriores, { conCalentamiento: true, crearId }));
  ok('herencia: si ya tiene calentamiento, no añade otro', ids(t), ['w', 'n1']);
  const accionTemprana = accionGuardarAnteriores(nueva, anteriores, { conCalentamiento: true, crearId });
  const yaMarcada = sesionReducer(nueva, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
  ok('herencia: si al llegar la respuesta ya hay algo hecho, el reducer no añade nada', ids(sesionReducer(yaMarcada, accionTemprana)), ['n1', 'n2', 'n3']);
  t = sesionReducer(nueva, { type: 'guardarAnteriores', anteriores });
  ok('guardarAnteriores sin calentamientos (pantallas de antes): no cambia las series', ids(t), ['n1', 'n2', 'n3']);

  // Envío: tipo y hora solo si los hay; el resumen cuenta todas las hechas (decisión E).
  const hecha = conSets([
    serie('w', { tipoSerie: C, peso: '40', reps: '10', completada: true, completadaEn: '2026-12-08T18:00:00.000Z' }),
    serie('n1', { peso: '100', reps: '8', completada: true }),
  ]);
  const envio = construirEnvio({ ...hecha, nombre: 'R', startTime: 0 }, { ahora: 60000 });
  ok('envío: calentamiento con su tipo y su hora; la normal sin tipoSerie', envio.ejercicios[0].sets, [
    { numeroSerie: 1, peso: 40, reps: 10, tipoSerie: C, completadaEn: '2026-12-08T18:00:00.000Z' },
    { numeroSerie: 2, peso: 100, reps: 8 },
  ]);
  ok('resumen: cuenta también los calentamientos', calcularResumen(hecha).setsCompletados, 2);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
