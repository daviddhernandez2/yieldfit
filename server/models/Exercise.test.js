// Pruebas del modelo Exercise. Sin dependencias ni base de datos: desde /server,
//   node models/Exercise.test.js
// Solo construye documentos en memoria (lo que se guardaría), no guarda nada.
//
// Por qué importa que el campo NO exista: las migraciones (migrar:musculos, migrar:perfiles) solo
// rellenan los ejercicios cuyo campo no existe ("nunca se rellenó"). Mongoose crea los arrays con []
// por defecto; sin `default: undefined` en `musculos`, cada ejercicio nuevo nacería con [] y las
// migraciones no lo tocarían nunca.

import Exercise, { OPCIONES_PERFIL_RESISTENCIA } from './Exercise.js';
import { CURVA_PERFIL } from '../../compartido/curvasPerfil.js';
import { exercisePresets } from '../data/exercisePresets.js';
import { documentoDePreset } from '../utils/presets.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const USUARIO = '64b000000000000000000001';
// Las claves que tendría el documento al guardarlo.
const claves = (datos) => Object.keys(new Exercise(datos).toObject());

const propio = { userId: USUARIO, nombre: 'Press en mi máquina', grupoMuscular: 'Pecho', tipo: 'Maquinas' };
ok('un ejercicio creado sin músculos no tiene el campo (no es [])', claves(propio).includes('musculos'), false);
ok('ni perfil de resistencia', claves(propio).includes('perfilResistencia'), false);

// La plancha es un preset sin mapa ni perfil: al clonarlo (insertMany construye el documento igual
// que new Exercise) tampoco puede nacer con [].
const plancha = documentoDePreset(exercisePresets.find((p) => p.presetId === 'plancha'), USUARIO);
ok('el clon de un preset sin mapa no tiene el campo musculos', claves(plancha).includes('musculos'), false);
ok('ni perfil de resistencia', claves(plancha).includes('perfilResistencia'), false);

// Los dos estados "a propósito" (DECISIONS 0072): al quitar, la API guarda null o [] en vez de
// borrar el campo, y el modelo tiene que aceptarlos.
const errorValidacion = async (datos) => {
  const e = new Exercise({ ...propio, ...datos });
  try {
    await e.validate();
    return null;
  } catch (error) {
    return Object.keys(error.errors);
  }
};
ok('perfilResistencia: null es válido', await errorValidacion({ perfilResistencia: null }), null);
ok('musculos: [] es válido', await errorValidacion({ musculos: [] }), null);
ok('y se guardan tal cual, con la clave presente', (({ perfilResistencia, musculos }) => [perfilResistencia, musculos])(new Exercise({ ...propio, perfilResistencia: null, musculos: [] }).toObject()), [null, []]);

// Cada perfil tiene su curva en el formulario (compartido/curvasPerfil.js), y ninguna sobra.
ok('las curvas del formulario son las de los perfiles', Object.keys(CURVA_PERFIL).sort(), OPCIONES_PERFIL_RESISTENCIA.map((o) => o.value).sort());

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
