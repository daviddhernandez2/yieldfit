// Pruebas de los récords provisionales (bloque 14). Desde mobile/:  node src/sesion/provisionales.test.js

import { recordsProvisionales } from './provisionales.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const sesion = {
  ejercicios: [
    { exerciseId: 'banca', exerciseNombre: 'Press banca' },
    { exerciseId: 'dominadas', exerciseNombre: 'Dominadas' },
    { exerciseId: 'remo', exerciseNombre: 'Remo' },
    { exerciseId: 'cinta', exerciseNombre: 'Cinta' },
  ],
  contexto: {
    pesoCorporal: 80,
    datos: {
      banca: { record1RM: 110 },
      dominadas: { record1RM: 100, sumaPesoCorporal: true },
      remo: { record1RM: null },
    },
  },
};
const envio = {
  ejercicios: [
    { exerciseId: 'banca', sets: [{ peso: 100, reps: 5 }, { peso: 120, reps: 5, tipoSerie: 'calentamiento' }] }, // 116,67 (el calentamiento no cuenta)
    { exerciseId: 'dominadas', sets: [{ peso: 10, reps: 5 }] }, // (80 + 10) × (1 + 5/30) = 105
    { exerciseId: 'remo', sets: [{ peso: 60, reps: 10 }] }, // 80: primera marca, no es récord
    { exerciseId: 'cinta', sets: [{ peso: 0, reps: 0 }] }, // cardio: sin datos
  ],
};

const r = recordsProvisionales(sesion, envio);
ok('récords: banca y dominadas (con el peso corporal), no la primera marca ni el cardio', r.records, [
  { exerciseId: 'banca', nombre: 'Press banca', anterior: 110, nuevo: 116.67 },
  { exerciseId: 'dominadas', nombre: 'Dominadas', anterior: 100, nuevo: 105 },
]);
ok('mejores de este entreno, para los siguientes', r.mejores, { banca: 116.67, dominadas: 105, remo: 80 });

// Un segundo entreno sin subir: la marca a batir es la del primero.
const r2 = recordsProvisionales(sesion, { ejercicios: [{ exerciseId: 'banca', sets: [{ peso: 100, reps: 6 }] }, { exerciseId: 'remo', sets: [{ peso: 60, reps: 12 }] }] }, [r]);
ok('el segundo sin subir: bate al primero, que es la marca ahora (también la primera de remo)', r2.records, [
  { exerciseId: 'banca', nombre: 'Press banca', anterior: 116.67, nuevo: 120 },
  { exerciseId: 'remo', nombre: 'Remo', anterior: 80, nuevo: 84 },
]);
ok('sin peso corporal: dominadas no cuenta', recordsProvisionales({ ...sesion, contexto: { ...sesion.contexto, pesoCorporal: null } }, envio).mejores.dominadas, undefined);
ok('sesión sin contexto: ningún récord', recordsProvisionales({ ejercicios: [] }, envio), { records: [], mejores: {} });

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
