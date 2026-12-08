// Pruebas de aplicarDetalles (bloque 13b, DECISIONS 0072). Sin dependencias ni base de datos: desde
// /server,
//   node utils/detallesEjercicio.test.js
// Trabaja con documentos en memoria y mira lo que se guardaría (toObject).
//
// Lo importante: quitar el perfil o vaciar los músculos deja `null` o `[]` con la clave presente,
// nunca el campo borrado; si no, el ejercicio volvería a "nunca se rellenó" y una migración lo
// pisaría.

import Exercise from '../models/Exercise.js';
import { aplicarDetalles, marcasParaSugerir } from './detallesEjercicio.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const PECHO = [{ musculo: 'pecho', factor: 1 }];
const BICEPS = [{ musculo: 'biceps', factor: 1 }];

// Un ejercicio ya detallado (perfil, músculos, marca y carga por lado), y lo que quedaría tras
// aplicarle `body`. Solo los campos del bloque 13, como se guardarían.
const tras = (body, inicial = {}) => {
  const e = new Exercise({
    userId: '64b000000000000000000001',
    nombre: 'Press en máquina',
    grupoMuscular: 'Pecho',
    tipo: 'Maquinas',
    perfilResistencia: 'alargado',
    musculos: PECHO,
    marca: 'Technogym',
    cargaPorLado: true,
    ...inicial,
  });
  aplicarDetalles(e, body);
  const o = e.toObject();
  const campos = ['musculos', 'cargaPorLado', 'sumaPesoCorporal', 'marca', 'perfilResistencia', 'descripcion', 'fichaOculta'];
  return Object.fromEntries(campos.filter((c) => c in o).map((c) => [c, c === 'musculos' ? o[c].map(({ musculo, factor }) => ({ musculo, factor })) : o[c]]));
};

const SIN_CAMBIOS = { musculos: PECHO, cargaPorLado: true, sumaPesoCorporal: false, marca: 'Technogym', perfilResistencia: 'alargado', fichaOculta: false };

// --- Lo que no viene no se toca ---
ok('cuerpo vacío: no cambia nada', tras({}), SIN_CAMBIOS);
ok('sin cuerpo (Express 5 deja req.body undefined): no cambia nada ni falla', tras(undefined), SIN_CAMBIOS);
ok('un ejercicio sin perfil ni músculos sigue sin los campos (nunca se rellenó)',
  ['musculos', 'perfilResistencia'].map((c) => c in tras({}, { perfilResistencia: undefined, musculos: undefined })), [false, false]);

// --- Perfil: quitar deja null con la clave presente ---
ok('perfil null: se guarda null (sin clasificar a propósito)', tras({ perfilResistencia: null }).perfilResistencia, null);
ok('perfil \'\': también null, no "no viene"', tras({ perfilResistencia: '' }).perfilResistencia, null);
ok('perfil quitado: la clave sigue en el documento', 'perfilResistencia' in tras({ perfilResistencia: '' }), true);
ok('perfil con valor: se guarda', tras({ perfilResistencia: 'medio' }).perfilResistencia, 'medio');

// --- Músculos: vaciar deja [] con la clave presente ---
ok('músculos []: se guarda [] (sin detallar a propósito)', tras({ musculos: [] }).musculos, []);
ok('músculos null: también []', tras({ musculos: null }).musculos, []);
ok('músculos con valor: se guardan', tras({ musculos: BICEPS }).musculos, BICEPS);

// --- Un valor falso que viene sí se aplica ---
ok('cargaPorLado false: se aplica (viene, aunque sea falso)', tras({ cargaPorLado: false }).cargaPorLado, false);

// --- La marca sí se borra al vaciarla (ninguna migración la rellena) ---
ok('marca \'\': se quita el campo', 'marca' in tras({ marca: '' }), false);
ok('marca con valor: se guarda', tras({ marca: 'Hammer' }).marca, 'Hammer');

// --- Notas y "Ocultar ficha" (D12) ---
ok('descripción con valor: se guarda', tras({ descripcion: 'Agarre en V' }).descripcion, 'Agarre en V');
ok('descripción \'\': se quita el campo', 'descripcion' in tras({ descripcion: '' }, { descripcion: 'Agarre en V' }), false);
ok('fichaOculta true: se guarda', tras({ fichaOculta: true }).fichaOculta, true);
ok('fichaOculta false: se aplica (viene, aunque sea falso)', tras({ fichaOculta: false }, { fichaOculta: true }).fichaOculta, false);
{
  const e = new Exercise({ userId: '64b000000000000000000001', nombre: 'Remo', grupoMuscular: 'Espalda', tipo: 'Poleas', descripcion: 'x'.repeat(1001) });
  const error = await e.validate().then(() => null, (err) => err);
  ok('descripción de más de 1000 caracteres: no valida', error?.errors.descripcion?.message, 'La descripción no puede superar los 1000 caracteres');
}

// --- Marcas para el autocompletado (D6) ---
ok('sin repetir las que solo cambian en mayúsculas (se queda la primera)',
  marcasParaSugerir(['Hammer', 'hammer', 'Technogym']), ['Hammer', 'Technogym']);
ok('orden sin distinguir mayúsculas ni tildes', marcasParaSugerir(['technogym', 'Életon', 'Hammer']), ['Életon', 'Hammer', 'technogym']);
ok('sin vacíos ni valores raros', marcasParaSugerir(['', '  ', null, 'Gym80']), ['Gym80']);
ok('sin ninguna', marcasParaSugerir([]), []);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
