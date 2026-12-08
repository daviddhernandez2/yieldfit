// Pruebas de compartido/ejercicios.js (bloque 12c). Desde la raíz: node compartido/ejercicios.test.js
import { MENSAJE_BORRAR_EJERCICIO, ofreceMarca, puedeCrearEjercicio, sugerenciasMarca, tipoPorDefecto, tiposParaElegir, tituloBorrarEjercicio } from './ejercicios.js';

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

// --- Marca (D6) ---
ok('la marca solo con máquinas y poleas', ['Maquinas', 'Maquinas de discos', 'Poleas', 'Pesas libres', 'Peso corporal'].map(ofreceMarca), [true, true, true, false, false]);
const marcas = ['Technogym', 'Hammer Strength', 'Life Fitness', 'Matrix'];
ok('sin escribir, sin sugerencias', sugerenciasMarca(marcas, '  '), { opciones: [], talCual: false });
ok('las que contienen lo escrito, en su orden, con la parte que coincide',
  sugerenciasMarca(marcas, 'tr'), { opciones: [{ marca: 'Hammer Strength', inicio: 8, fin: 10 }, { marca: 'Matrix', inicio: 2, fin: 4 }], talCual: true });
ok('las que empiezan así van primero', sugerenciasMarca(marcas, 'm').opciones.map((o) => o.marca), ['Matrix', 'Technogym', 'Hammer Strength']);
ok('sin mayúsculas ni tildes, y la coincidencia sigue en su sitio', sugerenciasMarca(['Életon'], 'ele').opciones, [{ marca: 'Életon', inicio: 0, fin: 3 }]);
ok('si lo escrito ya es una de ellas, sin "tal cual"', sugerenciasMarca(marcas, 'technogym ').talCual, false);
ok('una marca nueva: solo "tal cual"', sugerenciasMarca(marcas, 'Gym80'), { opciones: [], talCual: true });

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
