// Cuando cambia el nombre de un preset, lo cambia también en los ejercicios de los usuarios que
// siguen llamándose exactamente como antes (bloque 13, revisión del 2026-12-07: "Elevación de
// piernas colgado" pasa a "Crunch inverso colgado", porque el mapa asume la variante con
// retroversión pélvica). El presetId no cambia.
//
// Uso (desde /server):
//   npm run migrar:nombres-preset                              → producción, SIMULACIÓN (no escribe)
//   npm run migrar:nombres-preset -- --aplicar                 → producción, aplica los cambios
//   npm run migrar:nombres-preset -- --desarrollo [--aplicar]  → base de desarrollo (MONGO_URI del .env)
//
// Solo toca los ejercicios con ese presetId y el nombre anterior EXACTO (el mismo criterio que
// migrar:preset): quien lo renombró a su gusto se queda con su nombre. Tampoco toca las sesiones:
// su nombreSnapshot es la foto de cómo se llamaba al entrenar (el historial no cambia).
// Solo escribe en lo que filtra, así que se puede repetir sin efecto y no usa una transacción. Al
// terminar, repite el recuento y exige 0 pendientes.
//
// Protecciones: sin --aplicar no escribe nada; en producción con --aplicar exige un backup de hace
// menos de 60 minutos (se comprueba antes de conectar). Usa el usuario temporal de escritura
// `yieldfit-reparacion` (docs/operaciones.md). Solo imprime números y presetId.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { comprobarBackupReciente } from './lib/backupReciente.js';
import { exercisePresets } from '../data/exercisePresets.js';

const SERVICIO_LLAVERO = 'yieldfit-reparacion';

// Al renombrar un preset en data/exercisePresets.js, se añade aquí su nombre anterior.
const RENOMBRADOS = [{ presetId: 'elevacion-piernas', antes: 'Elevación de piernas colgado' }];

const desarrollo = process.argv.includes('--desarrollo');
const aplicar = process.argv.includes('--aplicar');

const nombreActual = (presetId) => {
  const preset = exercisePresets.find((p) => p.presetId === presetId);
  if (!preset) throw new Error(`${presetId} no está en data/exercisePresets.js`);
  return preset.nombre;
};

const filtro = ({ presetId, antes }) => ({ presetId, nombre: antes });

const main = async () => {
  if (!desarrollo && aplicar) {
    const backup = comprobarBackupReciente();
    console.log(`Backup previo: ${backup.nombre} (hace ${backup.minutos} min)`);
  }

  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  console.log(`Base: ${db.databaseName} · ${aplicar ? 'APLICANDO CAMBIOS' : 'SIMULACIÓN (no escribe nada)'}`);
  const ejercicios = db.collection('exercises');

  for (const r of RENOMBRADOS) {
    const ahora = nombreActual(r.presetId);
    const total = await ejercicios.countDocuments({ presetId: r.presetId });
    const pendientes = await ejercicios.countDocuments(filtro(r));
    console.log(`${r.presetId}: ${total} con ese preset · con el nombre anterior exacto: ${pendientes}`);
    if (!aplicar || pendientes === 0) continue;
    const hecho = await ejercicios.updateMany(filtro(r), { $set: { nombre: ahora, updatedAt: new Date() } });
    console.log(`  renombrados: ${hecho.modifiedCount}`);
  }

  if (!aplicar) {
    console.log('\nPara aplicarlo, repite con --aplicar.');
    return;
  }
  let quedan = 0;
  for (const r of RENOMBRADOS) quedan += await ejercicios.countDocuments(filtro(r));
  console.log(`Comprobación: pendientes ${quedan}`);
  if (quedan > 0) throw new Error(`Quedan ${quedan} sin renombrar. Vuelve a ejecutarlo.`);
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
