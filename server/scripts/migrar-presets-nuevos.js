// Añade a los usuarios que ya existen los presets que se crearon después de que se registraran
// (bloque 13a-bis: "Extensión lumbar en banco 45°"). Al registrarse se clonan todos los presets
// (utils/presets.js); los que llegan más tarde solo los reciben las cuentas nuevas sin esto.
//
// Uso (desde /server):
//   npm run migrar:presets-nuevos                              → producción, SIMULACIÓN (no escribe)
//   npm run migrar:presets-nuevos -- --aplicar                 → producción, aplica los cambios
//   npm run migrar:presets-nuevos -- --desarrollo [--aplicar]  → base de desarrollo (MONGO_URI del .env)
//
// Solo los presets de PRESETS_NUEVOS, nunca todo el catálogo: quien borró un preset no tiene que
// recuperarlo. A cada usuario se le añade un preset si no tiene ya un ejercicio con ese presetId
// ni uno propio con el mismo nombre y grupo (lo habría creado a mano). Así se puede repetir sin
// efecto y no usa una transacción: si se corta a mitad, basta con volver a lanzarlo. Al terminar,
// repite el recuento y exige 0 pendientes.
//
// Protecciones: sin --aplicar no escribe nada; en producción con --aplicar exige un backup de hace
// menos de 60 minutos (se comprueba antes de conectar). Usa el usuario temporal de escritura
// `yieldfit-reparacion` (docs/operaciones.md). Solo imprime números y presetId.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { comprobarBackupReciente } from './lib/backupReciente.js';
import { exercisePresets } from '../data/exercisePresets.js';
import { documentoDePreset } from '../utils/presets.js';

const SERVICIO_LLAVERO = 'yieldfit-reparacion';

// Los presets añadidos después del lanzamiento. Al crear uno nuevo, se añade aquí su presetId.
const PRESETS_NUEVOS = ['extension-lumbar'];

const desarrollo = process.argv.includes('--desarrollo');
const aplicar = process.argv.includes('--aplicar');

// Para cada preset nuevo, los usuarios que no lo tienen.
const pendientes = async (db) => {
  const usuarios = await db.collection('users').distinct('_id');
  const resultado = [];
  for (const presetId of PRESETS_NUEVOS) {
    const preset = exercisePresets.find((p) => p.presetId === presetId);
    if (!preset) throw new Error(`${presetId} no está en data/exercisePresets.js`);
    const yaLoTienen = new Set(
      (await db.collection('exercises').distinct('userId', {
        $or: [{ presetId }, { nombre: preset.nombre, grupoMuscular: preset.grupoMuscular }],
      })).map(String)
    );
    resultado.push({ preset, sinEl: usuarios.filter((id) => !yaLoTienen.has(String(id))) });
  }
  return resultado;
};

const main = async () => {
  if (!desarrollo && aplicar) {
    const backup = comprobarBackupReciente();
    console.log(`Backup previo: ${backup.nombre} (hace ${backup.minutos} min)`);
  }

  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  console.log(`Base: ${db.databaseName} · ${aplicar ? 'APLICANDO CAMBIOS' : 'SIMULACIÓN (no escribe nada)'}`);

  for (const { preset, sinEl } of await pendientes(db)) {
    console.log(`${preset.presetId}: usuarios que no lo tienen: ${sinEl.length}`);
    if (!aplicar || sinEl.length === 0) continue;
    const ahora = new Date();
    const r = await db.collection('exercises').insertMany(
      sinEl.map((userId) => ({ ...documentoDePreset(preset, userId), createdAt: ahora, updatedAt: ahora }))
    );
    console.log(`  añadidos: ${r.insertedCount}`);
  }

  if (!aplicar) {
    console.log('\nPara aplicarlo, repite con --aplicar.');
    return;
  }
  const quedan = (await pendientes(db)).reduce((n, p) => n + p.sinEl.length, 0);
  console.log(`Comprobación: pendientes ${quedan}`);
  if (quedan > 0) throw new Error(`Quedan ${quedan} sin añadir. Vuelve a ejecutarlo.`);
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
