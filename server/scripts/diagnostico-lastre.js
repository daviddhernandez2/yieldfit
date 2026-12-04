// Diagnóstico de SOLO LECTURA antes de migrar (bloque 13, D3): qué usuarios tienen
// series de dominadas o fondos en paralelas con 40 kg o más. Desde el 13, en esos ejercicios el peso
// apuntado es el LASTRE y el 1RM suma el peso corporal: si alguien apuntaba su peso entero, su 1RM
// saldría del doble. No se corrige nada solo: David les pregunta.
//
// Cuándo: después del backup y ANTES del merge a main, con el código antiguo aún desplegado. Así
// las migraciones van seguidas, sin pausa: con el código nuevo desplegado y los récords sin
// recalcular, una dominada nueva sumaría el peso corporal frente a un récord de solo lastre y
// saldría un récord falso.
//
// Uso (desde /server):
//   npm run diagnostico:lastre                    → producción (usuario de backup, solo lectura)
//   npm run diagnostico:lastre -- --desarrollo    → base de desarrollo (MONGO_URI del .env)
//
// IMPRIME EMAILS (para poder escribirles, decisión de David). La salida es solo para la terminal:
// no se copia en el repo, en /docs ni en DECISIONS (el repo es público). Busca los ejercicios por
// presetId y por sumaPesoCorporal, así que sirve antes y después de `migrar:musculos`.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';

const SERVICIO_LLAVERO = 'yieldfit-backup';
const desarrollo = process.argv.includes('--desarrollo');
const UMBRAL = 40;

const main = async () => {
  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  console.log(`Base: ${db.databaseName} · solo lectura · series de ${UMBRAL} kg o más\n`);

  const ejercicios = await db.collection('exercises')
    .find({ $or: [{ presetId: { $in: ['dominadas', 'fondos-paralelas'] } }, { sumaPesoCorporal: true }] },
      { projection: { userId: 1, nombre: 1 } })
    .toArray();
  const nombreDe = new Map(ejercicios.map((e) => [String(e._id), e.nombre]));
  const ids = ejercicios.map((e) => e._id);

  // Por usuario y ejercicio: series totales, series con UMBRAL o más, peso máximo y fechas.
  const filas = await db.collection('sessions').aggregate([
    { $match: { 'ejercicios.exerciseId': { $in: ids } } },
    { $unwind: '$ejercicios' },
    { $match: { 'ejercicios.exerciseId': { $in: ids } } },
    { $unwind: '$ejercicios.sets' },
    { $group: {
      _id: { userId: '$userId', exerciseId: '$ejercicios.exerciseId' },
      series: { $sum: 1 },
      altas: { $sum: { $cond: [{ $gte: ['$ejercicios.sets.peso', UMBRAL] }, 1, 0] } },
      maximo: { $max: '$ejercicios.sets.peso' },
      primera: { $min: '$fecha' },
      ultima: { $max: '$fecha' },
    } },
    { $match: { altas: { $gt: 0 } } },
  ]).toArray();

  if (filas.length === 0) {
    console.log('Nadie: se puede migrar sin preguntar a nadie.');
    return;
  }
  const usuarios = new Map((await db.collection('users')
    .find({ _id: { $in: [...new Set(filas.map((f) => f._id.userId))] } }, { projection: { email: 1, peso: 1 } })
    .toArray()).map((u) => [String(u._id), u]));
  const dia = (d) => d.toISOString().slice(0, 10);
  for (const f of filas) {
    const u = usuarios.get(String(f._id.userId));
    console.log(`${u?.email ?? f._id.userId} (peso en su perfil: ${u?.peso ?? '—'} kg)`);
    console.log(`  ${nombreDe.get(String(f._id.exerciseId))}: ${f.altas} de ${f.series} series con ${UMBRAL} kg o más; máximo ${f.maximo} kg; de ${dia(f.primera)} a ${dia(f.ultima)}`);
  }
  console.log(`\n${new Set(filas.map((f) => String(f._id.userId))).size} usuarios.`);
};

main()
  .catch((error) => {
    console.error(`Diagnóstico abortado: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
