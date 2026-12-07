// Migración del bloque 13 (13a): pone los músculos y la convención de carga de su preset
// (data/exercisePresets.js → DETALLES_POR_PRESET) a los ejercicios que ya existían, para que el
// volumen por músculo (13d) tenga datos desde el primer día. Desde la revisión del 2026-12-07
// (DECISIONS 0070) también actualiza los mapas que cambiaron (segunda parte, abajo).
//
// Uso (desde /server):
//   npm run migrar:musculos                              → producción, SIMULACIÓN (no escribe)
//   npm run migrar:musculos -- --aplicar                 → producción, aplica los cambios
//   npm run migrar:musculos -- --desarrollo [--aplicar]  → base de desarrollo (MONGO_URI del .env)
//
// Qué hace: a cada ejercicio con presetId y SIN músculos le pone los de su preset (derivados de sus
// acciones articulares, compartido/acciones.js), y cargaPorLado y sumaPesoCorporal. Los creados por
// el usuario (sin presetId), los de cardio y las planchas (isométricas) se quedan "sin detallar" y
// cuentan en su grupo muscular hasta que se editen (D2). Se fía del presetId aunque el
// usuario haya renombrado el ejercicio: el presetId solo existe si se clonó de ese preset.
//
// Segunda parte: cuando cambia el mapa de un preset, actualiza los ejercicios cuyo mapa es
// EXACTAMENTE el de la versión anterior (MAPAS_ANTERIORES). Uno que el usuario haya cambiado ya no
// coincide y no se toca. Solo cambia `musculos`, no la convención de carga.
//
// "Sin mapa" es el campo ausente ("nunca se rellenó"). `musculos: []` es "sin detallar a propósito"
// (el usuario los quitó, DECISIONS 0072): no lo filtra ninguna de las dos partes y no se toca.
//
// Las dos partes solo escriben en lo que filtran (sin mapa, o con el mapa anterior), así que nunca
// pisan un mapa que haya puesto el usuario, se pueden repetir sin efecto y no usan una transacción:
// si se corta a mitad, basta con volver a lanzarlo. Al terminar, repite el recuento sin escribir y
// exige 0 pendientes.
//
// Protecciones: sin --aplicar no escribe nada; en producción con --aplicar exige un backup de hace
// menos de 60 minutos (se comprueba antes de conectar). Usa el usuario temporal de escritura
// `yieldfit-reparacion` (docs/operaciones.md). Solo imprime números y nombres de preset.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { comprobarBackupReciente } from './lib/backupReciente.js';
import { DETALLES_POR_PRESET, camposDePreset } from '../data/exercisePresets.js';

const SERVICIO_LLAVERO = 'yieldfit-reparacion';

const desarrollo = process.argv.includes('--desarrollo');
const aplicar = process.argv.includes('--aplicar');

const PRESETS = Object.keys(DETALLES_POR_PRESET);
const filtroPendientes = (presetId) => ({ presetId, musculos: { $exists: false } });

// Mapas anteriores de los presets que cambiaron, tal y como los dejó la migración del 13a-bis
// (2026-12-04). Revisión del 2026-12-07: dominadas y jalón pasan a aducción y pierden la espalda
// alta (la escápula acompaña); la extensión del hombro suma el deltoides posterior de asistente.
// El remo con barra no está: solo cambió el orden de sus secundarios.
const P = (musculo) => ({ musculo, factor: 1 });
const S = (musculo) => ({ musculo, factor: 0.5 });
const MAPAS_ANTERIORES = {
  dominadas: [P('dorsal'), S('biceps'), S('espalda-alta')],
  jalon: [P('dorsal'), S('biceps'), S('espalda-alta')],
  'remo-mancuerna': [P('dorsal'), P('espalda-alta'), S('biceps')],
  'remo-maquina': [P('dorsal'), P('espalda-alta'), S('biceps')],
  'remo-polea-baja': [P('dorsal'), P('espalda-alta'), S('biceps')],
  'pullover-polea': [P('dorsal')],
  rueda: [P('dorsal')],
};

// El mapa exacto, sin depender del orden: mismo número de músculos y todos con su factor.
const filtroMapaAnterior = (presetId) => {
  const mapa = MAPAS_ANTERIORES[presetId];
  return {
    presetId,
    musculos: { $size: mapa.length, $all: mapa.map((m) => ({ $elemMatch: { musculo: m.musculo, factor: m.factor } })) },
  };
};

const anteriores = async (db) => {
  const porPreset = new Map();
  for (const presetId of Object.keys(MAPAS_ANTERIORES)) {
    const n = await db.collection('exercises').countDocuments(filtroMapaAnterior(presetId));
    if (n > 0) porPreset.set(presetId, n);
  }
  const total = [...porPreset.values()].reduce((s, n) => s + n, 0);
  return { porPreset, total };
};

// Pendientes por preset; solo cuenta (usa el índice de _id y nada más: son ~58 consultas).
const pendientes = async (db) => {
  const porPreset = new Map();
  for (const presetId of PRESETS) {
    const n = await db.collection('exercises').countDocuments(filtroPendientes(presetId));
    if (n > 0) porPreset.set(presetId, n);
  }
  const total = [...porPreset.values()].reduce((s, n) => s + n, 0);
  return { porPreset, total };
};

const main = async () => {
  if (!desarrollo && aplicar) {
    const backup = comprobarBackupReciente();
    console.log(`Backup previo: ${backup.nombre} (hace ${backup.minutos} min)`);
  }

  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  console.log(`Base: ${db.databaseName} · ${aplicar ? 'APLICANDO CAMBIOS' : 'SIMULACIÓN (no escribe nada)'}`);

  const ejercicios = db.collection('exercises');
  const conPreset = await ejercicios.countDocuments({ presetId: { $exists: true } });
  const yaDetallados = await ejercicios.countDocuments({ 'musculos.0': { $exists: true } });
  const aProposito = await ejercicios.countDocuments({ presetId: { $exists: true }, musculos: { $size: 0 } });
  const { porPreset, total } = await pendientes(db);
  const cambiados = await anteriores(db);
  console.log(`Ejercicios con presetId: ${conPreset} · ya con músculos: ${yaDetallados}`);
  console.log(`  se les ponen los músculos del preset: ${total} (en ${porPreset.size} presets distintos)`);
  console.log(`  con el mapa anterior de su preset, se actualizan: ${cambiados.total}`);
  console.log(`  de preset, sin detallar a propósito ([]): ${aProposito} (no se tocan)`);
  for (const [presetId, n] of cambiados.porPreset) console.log(`    ${presetId}: ${n}`);

  if (!aplicar) {
    console.log('\nPara aplicarlo, repite con --aplicar.');
    return;
  }

  // Un updateMany por preset, con musculos: { $exists: false } en el filtro para no pisar nunca
  // un mapa que ya exista.
  let actualizados = 0;
  for (const presetId of porPreset.keys()) {
    const r = await ejercicios.updateMany(filtroPendientes(presetId), { $set: camposDePreset(presetId) });
    actualizados += r.modifiedCount;
  }
  console.log(`Ejercicios actualizados: ${actualizados}`);

  // Solo `musculos`: la convención de carga de esos presets no ha cambiado.
  let mapasCambiados = 0;
  for (const presetId of cambiados.porPreset.keys()) {
    const r = await ejercicios.updateMany(filtroMapaAnterior(presetId), { $set: { musculos: camposDePreset(presetId).musculos } });
    mapasCambiados += r.modifiedCount;
  }
  console.log(`Mapas actualizados a la versión nueva: ${mapasCambiados}`);

  const comprobacion = await pendientes(db);
  const comprobacionMapas = await anteriores(db);
  console.log(`Comprobación: pendientes ${comprobacion.total} · con el mapa anterior ${comprobacionMapas.total}`);
  if (comprobacion.total > 0 || comprobacionMapas.total > 0) {
    throw new Error('Quedan ejercicios sin migrar. Vuelve a ejecutarlo.');
  }
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
