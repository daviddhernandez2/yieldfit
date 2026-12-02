// Pruebas de compartido/ejercicios.js (bloque 12c). Desde la raíz: node compartido/ejercicios.test.js
import { MENSAJE_BORRAR_EJERCICIO, puedeCrearEjercicio, tipoPorDefecto, tiposParaElegir, tituloBorrarEjercicio } from './ejercicios.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const catalogo = [{ nombre: 'Press banca' }, { nombre: ' Sentadilla ' }];
ok('título de borrar', tituloBorrarEjercicio('Press banca'), '¿Eliminar «Press banca»?');
ok('el mensaje dice que las sesiones lo conservan', MENSAJE_BORRAR_EJERCICIO.includes('conservan'), true);
ok('crear: algo nuevo', puedeCrearEjercicio(catalogo, 'Dominadas'), true);
ok('crear: ya existe, sin mayúsculas ni espacios', [puedeCrearEjercicio(catalogo, 'press BANCA '), puedeCrearEjercicio(catalogo, 'sentadilla')], [false, false]);
ok('crear: con menos de 2 letras, no', [puedeCrearEjercicio(catalogo, ''), puedeCrearEjercicio(catalogo, ' a ')], [false, false]);

const opciones = { tipos: [{ value: 'Cardio', label: 'Cardio', disponible: false }, { value: 'Máquinas', label: 'Máquinas' }, { value: 'Pesas libres', label: 'Pesas libres' }] };
ok('tipo por defecto: Pesas libres', tipoPorDefecto(opciones), 'Pesas libres');
ok('sin Pesas libres: el primero disponible, nunca el cardio', tipoPorDefecto({ tipos: opciones.tipos.slice(0, 2) }), 'Máquinas');
ok('el cardio se ve pero no se elige', tiposParaElegir(opciones)[0], { value: 'Cardio', label: 'Cardio (próximamente)', disponible: false, disabled: true });

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
