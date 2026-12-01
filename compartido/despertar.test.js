// Pruebas del aviso "despertando el servidor" (bloque 12c). Sin dependencias: desde la raíz,
//   node compartido/despertar.test.js
// Con un umbral de 20 ms en vez de 4 s, para no esperar.

import { crearTablonDespertar } from './despertar.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

{
  const t = crearTablonDespertar(20);
  let avisos = 0;
  t.suscribirse(() => avisos++);
  const fin = t.vigilarPeticion();
  fin();
  await esperar(40);
  ok('una petición rápida no avisa', [t.estaDespertando(), avisos], [false, 0]);
}
{
  const t = crearTablonDespertar(20);
  let avisos = 0;
  t.suscribirse(() => avisos++);
  const fin = t.vigilarPeticion();
  await esperar(40);
  ok('una petición lenta: despertando', [t.estaDespertando(), avisos], [true, 1]);
  fin();
  ok('al terminar, ya no', [t.estaDespertando(), avisos], [false, 2]);
  fin();
  ok('terminar dos veces no resta de más', [t.estaDespertando(), avisos], [false, 2]);
}
{
  const t = crearTablonDespertar(20);
  const a = t.vigilarPeticion();
  const b = t.vigilarPeticion();
  await esperar(40);
  a();
  ok('con dos lentas, sigue mientras quede una', t.estaDespertando(), true);
  b();
  ok('…y se apaga con la última', t.estaDespertando(), false);
}
{
  const t = crearTablonDespertar(20);
  let avisos = 0;
  const quitar = t.suscribirse(() => avisos++);
  quitar();
  const fin = t.vigilarPeticion();
  await esperar(40);
  fin();
  ok('quien se da de baja no recibe avisos', avisos, 0);
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
