// Migración del bloque 13b (D11): pone el perfil de resistencia de su preset
// (data/exercisePresets.js → PERFIL_POR_PRESET) a los ejercicios que ya existían. Las cuentas nuevas
// lo reciben al registrarse (utils/presets.js).
//
// Uso (desde /server):
//   npm run migrar:perfiles                              → producción, SIMULACIÓN (no escribe)
//   npm run migrar:perfiles -- --aplicar                 → producción, aplica los cambios
//   npm run migrar:perfiles -- --desarrollo [--aplicar]  → base de desarrollo (MONGO_URI del .env)
//
// Qué hace: a cada ejercicio con presetId y SIN perfilResistencia le pone el de su preset. Nunca
// pisa un perfil que ya exista. Los creados por el usuario (sin presetId) y los presets sin perfil
// (cardio, planchas, russian twist) se quedan sin clasificar. Se fía del presetId aunque el usuario
// haya renombrado el ejercicio o cambiado el tipo, igual que migrar:musculos.
//
// Se lanza UNA vez, antes de que la interfaz deje editar el perfil: después, que un ejercicio no
// tenga perfil puede ser una decisión del usuario ("sin clasificar") y esta migración lo rellenaría.
//
// Antes de escribir, cuenta los ejercicios con un perfil que no está en el enum actual (el antiguo
// ascendente/descendente/campana/plano). Si hay alguno, para sin escribir: hay que decidir qué hacer
// con ellos (el diagnóstico es `npm run diagnostico:perfiles`).
//
// Solo escribe en lo que filtra (sin perfil), así que se puede repetir sin efecto y no usa una
// transacción: si se corta a mitad, basta con volver a lanzarlo. Al terminar, repite el recuento y
// exige 0 pendientes.
//
// Protecciones: sin --aplicar no escribe nada; en producción con --aplicar exige un backup de hace
// menos de 60 minutos (se comprueba antes de conectar). Usa el usuario temporal de escritura
// `yieldfit-reparacion` (docs/operaciones.md). Solo imprime números y presetId.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { comprobarBackupReciente } from './lib/backupReciente.js';
import { PERFIL_POR_PRESET } from '../data/exercisePresets.js';
import { OPCIONES_PERFIL_RESISTENCIA } from '../models/Exercise.js';

const SERVICIO_LLAVERO = 'yieldfit-reparacion';

const desarrollo = process.argv.includes('--desarrollo');
const aplicar = process.argv.includes('--aplicar');

const VALORES = OPCIONES_PERFIL_RESISTENCIA.map((o) => o.value);
const filtroPendientes = (presetId) => ({ presetId, perfilResistencia: { $exists: false } });

// Pendientes por preset; solo cuenta (50 consultas pequeñas).
const pendientes = async (ejercicios) => {
  const porPreset = new Map();
  for (const presetId of Object.keys(PERFIL_POR_PRESET)) {
    const n = await ejercicios.countDocuments(filtroPendientes(presetId));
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

  const conPerfil = await ejercicios.countDocuments({ perfilResistencia: { $exists: true } });
  const fueraDelEnum = await ejercicios.countDocuments({ perfilResistencia: { $exists: true, $nin: VALORES } });
  const { porPreset, total } = await pendientes(ejercicios);
  console.log(`Ya con perfil: ${conPerfil} · con un valor fuera del enum actual: ${fueraDelEnum}`);
  console.log(`Se les pone el perfil de su preset: ${total} (en ${porPreset.size} presets distintos)`);
  if (fueraDelEnum > 0) {
    throw new Error(`${fueraDelEnum} ejercicios tienen un perfil que ya no existe. No se escribe nada: revísalo con diagnostico:perfiles.`);
  }

  if (!aplicar) {
    console.log('\nPara aplicarlo, repite con --aplicar.');
    return;
  }

  // Un updateMany por preset, con perfilResistencia: { $exists: false } en el filtro para no pisar
  // nunca un perfil que ya exista.
  let actualizados = 0;
  for (const presetId of porPreset.keys()) {
    const r = await ejercicios.updateMany(filtroPendientes(presetId), {
      $set: { perfilResistencia: PERFIL_POR_PRESET[presetId], updatedAt: new Date() },
    });
    actualizados += r.modifiedCount;
  }
  console.log(`Ejercicios actualizados: ${actualizados}`);

  const comprobacion = await pendientes(ejercicios);
  console.log(`Comprobación: pendientes ${comprobacion.total}`);
  if (comprobacion.total > 0) throw new Error(`Quedan ${comprobacion.total} sin perfil. Vuelve a ejecutarlo.`);
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
