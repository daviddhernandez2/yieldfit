// Diagnóstico de SOLO LECTURA: ¿hay ejercicios con perfil de resistencia, y alguno con un valor del
// enum antiguo? (bloque 13b, antes del merge que despliega el enum nuevo)
//
// Uso (desde /server):
//   npm run diagnostico:perfiles                    → producción (usuario de backup, solo lectura)
//   npm run diagnostico:perfiles -- --desarrollo    → base de desarrollo (MONGO_URI del .env)
//
// El 2026-12-07 los valores pasaron de ascendente/descendente/campana/plano a alargado/medio/
// acortado/constante sin migrar, porque nadie tenía el campo. Si alguno tuviera un valor antiguo,
// con el enum nuevo ese ejercicio no se podría guardar (save() valida el documento entero), así que
// se comprueba antes de desplegar.
//
// Solo imprime números y valores del enum: ni emails, ni nombres, ni ids. Sin modelos de Mongoose
// salvo la lista de valores del enum.

import { conectar, desconectar, ocultarCredenciales } from './lib/conexion.js';
import { OPCIONES_PERFIL_RESISTENCIA } from '../models/Exercise.js';

const SERVICIO_LLAVERO = 'yieldfit-backup';
const desarrollo = process.argv.includes('--desarrollo');

const VALORES = OPCIONES_PERFIL_RESISTENCIA.map((o) => o.value);
// null es "sin clasificar a propósito" (DECISIONS 0072): válido, se cuenta aparte.
const VALIDOS = [...VALORES, null];

const main = async () => {
  const db = await conectar({ desarrollo, servicioLlavero: SERVICIO_LLAVERO });
  const ejercicios = db.collection('exercises');

  const porValor = await ejercicios
    .aggregate([
      { $match: { perfilResistencia: { $exists: true } } },
      { $group: { _id: '$perfilResistencia', n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray();
  const fuera = porValor.filter((v) => !VALIDOS.includes(v._id));

  console.log(`Base: ${db.databaseName} (solo lectura)`);
  console.log(`Ejercicios: ${await ejercicios.countDocuments()} · con el campo: ${porValor.reduce((s, v) => s + v.n, 0)}`);
  for (const v of porValor) {
    const nota = v._id === null ? '  (sin clasificar a propósito)' : VALIDOS.includes(v._id) ? '' : '  ← fuera del enum actual';
    console.log(`  ${JSON.stringify(v._id)}: ${v.n}${nota}`);
  }
  console.log(`Con un valor fuera del enum actual: ${fuera.reduce((s, v) => s + v.n, 0)}`);
};

main()
  .catch((error) => {
    console.error(`Diagnóstico fallido: ${ocultarCredenciales(error.message)}`);
    process.exitCode = 1;
  })
  .finally(desconectar);
