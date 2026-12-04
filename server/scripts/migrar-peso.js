// Migración del bloque 13 (13a, D4): convierte el peso de cada usuario (User.peso, un único valor)
// en su primer registro de peso corporal (colección pesocorporals), para que el 1RM de dominadas y
// fondos y la gráfica de peso (13e) tengan un punto de partida.
//
// Uso (desde /server):
//   npm run migrar:peso                              → producción, SIMULACIÓN (no escribe)
//   npm run migrar:peso -- --aplicar                 → producción, aplica los cambios
//   npm run migrar:peso -- --desarrollo [--aplicar]  → base de desarrollo (MONGO_URI del .env)
//
// La fecha del registro es el día en que se creó la cuenta (createdAt), no updatedAt como decía el
// plan: hasta el bloque 13 el peso solo se podía poner al registrarse, así que createdAt es cuándo
// se midió de verdad, y updatedAt cambia con cualquier otra cosa del usuario. Las sesiones
// anteriores usan ese mismo registro, marcado como aproximado (compartido/pesoCorporal.js).
//
// Solo crea registro a los usuarios con peso y SIN ningún registro, así que se puede repetir sin
// efecto y no usa una transacción: si se corta a mitad, basta con volver a lanzarlo. Al terminar,
// repite el recuento y exige 0 pendientes.
//
// Protecciones: sin --aplicar no escribe nada; en producción con --aplicar exige un backup de hace
// menos de 60 minutos (se comprueba antes de conectar). Usa el usuario temporal de escritura
// `yieldfit-reparacion` (docs/operaciones.md). Solo imprime números, nunca datos de usuarios.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { comprobarBackupReciente } from './lib/backupReciente.js';
import { diaUTCDe } from '../../compartido/pesoCorporal.js';

const SERVICIO_LLAVERO = 'yieldfit-reparacion';

const desarrollo = process.argv.includes('--desarrollo');
const aplicar = process.argv.includes('--aplicar');

// Los usuarios con peso que todavía no tienen ningún registro.
const pendientes = async (db) => {
  const conPeso = await db
    .collection('users')
    .find({ peso: { $type: 'number' } }, { projection: { peso: 1, createdAt: 1, updatedAt: 1 } })
    .toArray();
  const conRegistro = new Set(
    (await db.collection('pesocorporals').distinct('userId')).map((id) => id.toString())
  );
  return { conPeso: conPeso.length, sinRegistro: conPeso.filter((u) => !conRegistro.has(u._id.toString())) };
};

const main = async () => {
  if (!desarrollo && aplicar) {
    const backup = comprobarBackupReciente();
    console.log(`Backup previo: ${backup.nombre} (hace ${backup.minutos} min)`);
  }

  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  console.log(`Base: ${db.databaseName} · ${aplicar ? 'APLICANDO CAMBIOS' : 'SIMULACIÓN (no escribe nada)'}`);

  const { conPeso, sinRegistro } = await pendientes(db);
  console.log(`Usuarios con peso: ${conPeso} · sin ningún registro de peso: ${sinRegistro.length}`);

  if (!aplicar) {
    console.log('\nPara aplicarlo, repite con --aplicar.');
    return;
  }

  if (sinRegistro.length > 0) {
    const ahora = new Date();
    const registros = sinRegistro.map((u) => ({
      userId: u._id,
      fecha: diaUTCDe(u.createdAt ?? u.updatedAt ?? ahora),
      kg: u.peso,
      createdAt: ahora,
      updatedAt: ahora,
    }));
    // ordered: false para que un choque con el índice único (alguien registró su peso mientras
    // tanto) no pare el resto; ese usuario ya tiene registro y la comprobación lo da por bueno.
    try {
      const r = await db.collection('pesocorporals').insertMany(registros, { ordered: false });
      console.log(`Registros creados: ${r.insertedCount}`);
    } catch (error) {
      if (error.code !== 11000) throw error;
      console.log(`Registros creados: ${error.result?.insertedCount ?? '?'} (algunos ya existían)`);
    }
  }

  const comprobacion = await pendientes(db);
  console.log(`Comprobación: pendientes ${comprobacion.sinRegistro.length}`);
  if (comprobacion.sinRegistro.length > 0) {
    throw new Error(`Quedan ${comprobacion.sinRegistro.length} usuarios sin migrar. Vuelve a ejecutarlo.`);
  }
};

main()
  .catch((error) => {
    console.error(`Migración abortada: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
