// Pruebas de los presets y su pictograma (bloque 10). Sin dependencias: desde /server,
//   node utils/presets.test.js
// Repetirlas siempre que se añada o cambie un preset: un preset sin figura no debe llegar a
// producción.

import { DETALLES_POR_PRESET, EJEMPLOS_PERFIL, PERFIL_POR_PRESET, TAMANO_LISTAS_PERFIL, camposDePreset, exercisePresets } from '../data/exercisePresets.js';
import { FICHAS_PRESETS } from '../data/fichasPresets.js';
import { DEFINICION_MUSCULO, errorMusculos } from '../../compartido/musculos.js';
import { errorAcciones } from '../../compartido/acciones.js';
import { PICTOGRAMAS, PICTOGRAMA_POR_PRESET } from '../../compartido/pictogramas.js';
import Exercise, { MUSCULOS, OPCIONES_PERFIL_RESISTENCIA } from '../models/Exercise.js';
import { documentoDePreset, presetIdDe } from './presets.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// --- Cada preset tiene su figura ---
ok('todos los presets tienen presetId', exercisePresets.filter((p) => !p.presetId).map((p) => p.nombre), []);
const ids = exercisePresets.map((p) => p.presetId);
ok('ningún presetId se repite', ids.filter((id, i) => ids.indexOf(id) !== i), []);
ok('cada presetId está en la tabla de pictogramas', ids.filter((id) => !(id in PICTOGRAMA_POR_PRESET)), []);
ok('y su figura existe, salvo las pendientes (null)', ids.filter((id) => PICTOGRAMA_POR_PRESET[id] !== null && !PICTOGRAMAS[PICTOGRAMA_POR_PRESET[id]]), []);
ok('presets sin figura todavía', ids.filter((id) => PICTOGRAMA_POR_PRESET[id] === null), ['extension-lumbar']);
ok('la tabla no tiene presets que ya no existen', Object.keys(PICTOGRAMA_POR_PRESET).filter((id) => !ids.includes(id)), []);
ok('59 presets', exercisePresets.length, 59);

// --- Detalles del bloque 13: acciones, músculos y carga (D2, 13a-bis) ---
const detalles = Object.entries(DETALLES_POR_PRESET);
const mapa = (id) => camposDePreset(id).musculos.map((m) => `${m.factor === 1 ? 'P' : 'S'} ${m.musculo}`);
ok('los detalles no tienen presets que no existen', Object.keys(DETALLES_POR_PRESET).filter((id) => !ids.includes(id)), []);
ok('fuera del cardio, solo las isométricas (plancha y plancha lateral) se quedan sin mapa',
  exercisePresets.filter((p) => p.grupoMuscular !== 'Cardio' && !DETALLES_POR_PRESET[p.presetId]).map((p) => p.presetId), ['plancha', 'plancha-lateral']);
ok('los de cardio no tienen detalles',
  exercisePresets.filter((p) => p.grupoMuscular === 'Cardio' && DETALLES_POR_PRESET[p.presetId]).map((p) => p.presetId), []);
ok('todos declaran acciones válidas (1 o 2 principales, conocidas, excepciones con referencia)',
  detalles.map(([id, d]) => [id, errorAcciones(d)]).filter(([, e]) => e), []);
ok('ninguno escribe los músculos a mano: todos salen del método',
  detalles.filter(([, d]) => 'musculos' in d).map(([id]) => id), []);
ok('cada mapa derivado cumple los límites y usa músculos que existen',
  detalles.map(([id]) => [id, errorMusculos(camposDePreset(id).musculos, MUSCULOS)]).filter(([, e]) => e), []);
ok('peso muerto: sin isquios (biarticular) ni erectores (isométricos)', mapa('peso-muerto'), ['P gluteo', 'S aductores', 'S cuadriceps']);
ok('rumano: isquios primarios por Bourne et al. 2017', mapa('rumano'), ['P gluteo', 'P isquios', 'S aductores']);
ok('sentadilla y frontal, el mismo mapa', [mapa('sentadilla'), mapa('sentadilla-frontal')], [['P cuadriceps', 'P gluteo', 'S aductores'], ['P cuadriceps', 'P gluteo', 'S aductores']]);
ok('fondos en paralelas: el pecho, asistente de la flexión del hombro', mapa('fondos-paralelas'), ['P triceps', 'P deltoides-anterior', 'S pecho']);
ok('cada músculo del servidor tiene su definición en compartido/musculos.js, y al revés',
  Object.keys(DEFINICION_MUSCULO).sort(), [...MUSCULOS].sort());
// Revisión del 2026-12-07 (DECISIONS 0070).
ok('dominadas y jalón: aducción, sin espalda alta (la escápula acompaña)', [mapa('dominadas'), mapa('jalon')], [['P dorsal', 'S biceps'], ['P dorsal', 'S biceps']]);
ok('remo con codos pegados: el deltoides posterior asiste a la extensión', mapa('remo-mancuerna'), ['P dorsal', 'P espalda-alta', 'S deltoides-posterior', 'S biceps']);
ok('pullover y rueda: extensión del hombro', [mapa('pullover-polea'), mapa('rueda')], [['P dorsal', 'S deltoides-posterior'], ['P dorsal', 'S deltoides-posterior']]);
ok('crunch inverso colgado: abdomen; la flexión de cadera (iliopsoas) no suma', mapa('elevacion-piernas'), ['P abdomen']);
ok('el preset elevacion-piernas se llama "Crunch inverso colgado"', exercisePresets.find((p) => p.presetId === 'elevacion-piernas').nombre, 'Crunch inverso colgado');
ok('solo dominadas y fondos en paralelas suman el peso corporal',
  Object.keys(DETALLES_POR_PRESET).filter((id) => DETALLES_POR_PRESET[id].pesoCorporal), ['fondos-paralelas', 'dominadas']);
ok('camposDePreset de un preset con carga por lado',
  camposDePreset('curl-mancuernas'), { musculos: [{ musculo: 'biceps', factor: 1 }, { musculo: 'antebrazo', factor: 0.5 }], cargaPorLado: true, sumaPesoCorporal: false });
ok('camposDePreset de cardio y de la plancha: nada', [camposDePreset('cinta'), camposDePreset('plancha')], [{}, {}]);

// --- Perfil de resistencia de los presets (13b, D11) ---
const SIN_PERFIL = ['plancha', 'plancha-lateral', 'russian-twist', ...exercisePresets.filter((p) => p.grupoMuscular === 'Cardio').map((p) => p.presetId)];
ok('las listas de la D11: 22 alargado, 10 medio, 8 acortado y 10 constante',
  TAMANO_LISTAS_PERFIL, { alargado: 22, medio: 10, acortado: 8, constante: 10 });
ok('ningún preset está en dos listas', Object.keys(PERFIL_POR_PRESET).length, 50);
ok('la lista no tiene presets que no existen', Object.keys(PERFIL_POR_PRESET).filter((id) => !ids.includes(id)), []);
ok('sin perfil: cardio, las planchas y el russian twist; el resto, con perfil',
  ids.filter((id) => !PERFIL_POR_PRESET[id]).sort(), [...SIN_PERFIL].sort());
ok('todos los valores están en el enum del modelo',
  Object.values(PERFIL_POR_PRESET).filter((v) => !OPCIONES_PERFIL_RESISTENCIA.some((o) => o.value === v)), []);
ok('ficha sin perfil (null) ⇔ preset sin perfil',
  Object.entries(FICHAS_PRESETS).filter(([id, f]) => (f.perfil === null) !== !PERFIL_POR_PRESET[id]).map(([id]) => id), []);
ok('el press banca, alargado', PERFIL_POR_PRESET['banca-barra'], 'alargado');
ok('la ayuda de cada perfil lleva sus dos ejemplos, y son presets de ese perfil',
  OPCIONES_PERFIL_RESISTENCIA.filter((o) => {
    const deEsePerfil = exercisePresets.filter((p) => PERFIL_POR_PRESET[p.presetId] === o.value).map((p) => p.nombre.toLowerCase());
    return EJEMPLOS_PERFIL[o.value].length !== 2 || EJEMPLOS_PERFIL[o.value].some((e) => !o.ayuda.includes(e) || !deEsePerfil.includes(e));
  }).map((o) => o.value), []);
ok('el press militar, medio (cambiado al revisar su ficha)',
  [PERFIL_POR_PRESET['militar-barra'], PERFIL_POR_PRESET['militar-mancuernas']], ['medio', 'medio']);
ok('el clonado pone el perfil, y no lo pone si no tiene',
  [documentoDePreset(exercisePresets.find((p) => p.presetId === 'hip-thrust'), 'u').perfilResistencia,
    'perfilResistencia' in documentoDePreset(exercisePresets.find((p) => p.presetId === 'plancha'), 'u')],
  ['acortado', false]);

// --- Fichas de los presets (13b, D12) ---
// Las de cardio se escriben en el bloque 6b.
const fichas = Object.entries(FICHAS_PRESETS);
const CAMPOS_FICHA = ['variante', 'tecnica', 'errores', 'perfil', 'referencias'];
ok('cada preset que no es de cardio tiene su ficha',
  exercisePresets.filter((p) => p.grupoMuscular !== 'Cardio' && !FICHAS_PRESETS[p.presetId]).map((p) => p.presetId), []);
ok('las fichas no tienen presets que no existen', Object.keys(FICHAS_PRESETS).filter((id) => !ids.includes(id)), []);
ok('todas tienen los mismos campos, y solo esos',
  fichas.filter(([, f]) => JSON.stringify(Object.keys(f)) !== JSON.stringify(CAMPOS_FICHA)).map(([id]) => id), []);
ok('la variante es un texto no vacío',
  fichas.filter(([, f]) => typeof f.variante !== 'string' || !f.variante.trim()).map(([id]) => id), []);
ok('técnica: 3 o 4 puntos, todos con texto',
  fichas.filter(([, f]) => f.tecnica.length < 3 || f.tecnica.length > 4 || f.tecnica.some((t) => !t.trim())).map(([id]) => id), []);
ok('errores: 2 o 3, todos con texto',
  fichas.filter(([, f]) => f.errores.length < 2 || f.errores.length > 3 || f.errores.some((t) => !t.trim())).map(([id]) => id), []);
ok('sin perfil (null) solo las isométricas y el russian twist (D11); el resto, con su porqué',
  [fichas.filter(([, f]) => f.perfil === null).map(([id]) => id),
    fichas.filter(([, f]) => f.perfil !== null && (typeof f.perfil !== 'string' || !f.perfil.trim())).map(([id]) => id)],
  [['plancha', 'plancha-lateral', 'russian-twist'], []]);
// "Autor et al. (año), Revista: lo que encontró". El autor admite tildes y guion (Rodríguez-Ridao).
const FORMATO_REFERENCIA = /^\p{Lu}[\p{L}-]+ et al\. \(\d{4}\), [^:]+: \S/u;
ok('cada referencia lleva autor, año y revista',
  fichas.flatMap(([id, f]) => f.referencias.filter((r) => !FORMATO_REFERENCIA.test(r)).map((r) => `${id}: ${r}`)), []);

// --- presetIdDe (la migración) ---
ok('por nombre y grupo exactos', presetIdDe('Sentadilla libre', 'Piernas'), 'sentadilla');
ok('los dos "Press en máquina" se distinguen por el grupo',
  [presetIdDe('Press en máquina', 'Pecho'), presetIdDe('Press en máquina', 'Hombros')],
  ['press-maquina-pecho', 'press-maquina-hombros']);
ok('renombrado: no se reconoce', presetIdDe('Sentadilla', 'Piernas'), null);
ok('con otro grupo: no se reconoce', presetIdDe('Sentadilla libre', 'Core'), null);
ok('el nombre no se normaliza (mayúsculas)', presetIdDe('sentadilla libre', 'Piernas'), null);

// --- El modelo solo acepta presets que existen ---
const errorDe = async (datos) => {
  const e = new Exercise({ userId: '64b000000000000000000001', nombre: 'Prueba', grupoMuscular: 'Pecho', tipo: 'Maquinas', ...datos });
  try {
    await e.validate();
    return null;
  } catch (error) {
    return error.errors?.presetId?.message ?? null;
  }
};
ok('un presetId que existe es válido', await errorDe({ presetId: 'banca-barra' }), null);
ok('sin presetId es válido (creado por el usuario)', await errorDe({}), null);
ok('un presetId inventado se rechaza', await errorDe({ presetId: 'no-existe' }), 'Preset no válido');
ok('una figura de grupo no es un preset', await errorDe({ presetId: 'g-pecho' }), 'Preset no válido');

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
