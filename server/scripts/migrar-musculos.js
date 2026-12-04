// Migración del bloque 13 (13a): pone los músculos y la convención de carga de su preset
// (data/exercisePresets.js → DETALLES_POR_PRESET) a los ejercicios que ya existían, para que el
// volumen por músculo (13d) tenga datos desde el primer día.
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
// Solo escribe en ejercicios sin músculos, así que nunca pisa un mapa que haya puesto el usuario,
// se puede repetir sin efecto y no usa una transacción: si se corta a mitad, basta con volver a
// lanzarlo. Al terminar, repite el recuento sin escribir y exige 0 pendientes.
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
  const { porPreset, total } = await pendientes(db);
  console.log(`Ejercicios con presetId: ${conPreset} · ya con músculos: ${yaDetallados}`);
  console.log(`  se les ponen los músculos del preset: ${total} (en ${porPreset.size} presets distintos)`);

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

  const comprobacion = await pendientes(db);
  console.log(`Comprobación: pendientes ${comprobacion.total}`);
  if (comprobacion.total > 0) {
    throw new Error(`Quedan ${comprobacion.total} ejercicios sin migrar. Vuelve a ejecutarlo.`);
  }
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
