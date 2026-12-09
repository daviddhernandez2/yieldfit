// Pruebas del panel de datos de la sesión en curso (13f). Desde la raíz:
//   node compartido/panelDatos.test.js
import { pesoParaBatir, repsDeHoy, mejorA, volumenDeHoy, musculosPrincipales, panelDeEjercicio, incrementoDe, textoResumenPanel, textoAccesiblePanel, textoPesoPanel } from './panelDatos.js';
import { sesionReducer } from './sesionActiva.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// --- Para batirlo ---
ok('para batir 102,5 a 8 reps, de 2,5 en 2,5', pesoParaBatir(102.5, 8), { peso: 82.5, unaRM: 104.5 });
ok('igualarlo no es batirlo: sube un escalón', pesoParaBatir(calcular(80, 6), 6).peso, 82.5);
ok('mancuernas, de 1 en 1', pesoParaBatir(40, 10, { incremento: 1 }).peso, 31);
ok('con peso corporal, el lastre', pesoParaBatir(110, 5, { pesoCorporal: 80 }).peso, 15);
ok('si basta tu peso, lastre 0', pesoParaBatir(80, 5, { pesoCorporal: 80 }).peso, 0);
ok('sin récord, nada', pesoParaBatir(null, 8), null);
ok('sin reps, nada', pesoParaBatir(100, null), null);
ok('incremento: mancuernas 1, resto 2,5', [incrementoDe({ cargaPorLado: true }), incrementoDe({ cargaPorLado: false })], [1, 2.5]);
function calcular(peso, reps) { return peso * (1 + reps / 30); }

// --- La sesión de ejemplo ---
const id = 'press';
const sets = (...xs) => xs.map(([peso, reps, completada, tipoSerie], i) => ({ id: `s${i}`, peso, reps, completada, ...(tipoSerie && { tipoSerie }) }));
const sesionCon = (setsHoy, extra = {}) => ({
  ejercicios: [{ exerciseId: id, sets: setsHoy }, { exerciseId: 'fondos', sets: sets([0, 10, true]) }],
  anteriores: { [id]: { fecha: '2026-12-01', sets: [{ peso: 40, reps: 10, tipoSerie: 'calentamiento' }, { peso: 80, reps: 8 }, { peso: 80, reps: 6 }] } },
  contexto: {
    datos: {
      [id]: { record1RM: 102.5, mejoresPorReps: [100, 95, 90, 88, 85, 82.5, 81, 80], tendencia: [{ fecha: '2026-11-01', valor: 96 }, { fecha: '2026-12-01', valor: 100 }],
        musculos: [{ musculo: 'triceps', factor: 0.5 }, { musculo: 'pecho', factor: 1 }, { musculo: 'deltoides-anterior', factor: 0.5 }], cargaPorLado: false },
      fondos: { record1RM: null, mejoresPorReps: [], tendencia: [], musculos: [{ musculo: 'triceps', factor: 1 }, { musculo: 'pecho', factor: 0.5 }], sumaPesoCorporal: true },
    },
    volumen: { pecho: 9, triceps: 4, 'deltoides-anterior': 3 },
    pesoCorporal: 78,
    ...extra,
  },
});

// --- Reps de hoy ---
ok('reps: las de la siguiente serie la vez anterior', repsDeHoy(sesionCon(sets([40, 10, false, 'calentamiento'], ['', '', false], ['', '', false])), 0), 8);
ok('reps: empareja por tipo (la 2.ª serie con la 2.ª)', repsDeHoy(sesionCon(sets([80, 8, true], ['', '', false])), 0), 6);
ok('reps: sin vez anterior para esa serie, la última de hoy', repsDeHoy(sesionCon(sets([80, 8, true], [80, 6, true], [80, 5, true], ['', '', false])), 0), 5);
ok('reps: todas hechas, la última de hoy', repsDeHoy(sesionCon(sets([80, 8, true], [80, 7, true])), 0), 7);
{
  const nueva = sesionCon(sets(['', '', false]));
  nueva.anteriores = {};
  ok('reps: sin nada, null', repsDeHoy(nueva, 0), null);
}

// --- Mejor marca, volumen y músculos ---
ok('mejorA: con al menos N reps', mejorA([100, 95, 90], 2), 95);
ok('mejorA: más reps que las que hay, la última', mejorA([100, 95, 90], 12), 90);
ok('mejorA: sin datos', mejorA([], 5), null);
ok('músculos: los de mayor factor, dos', musculosPrincipales([{ musculo: 'triceps', factor: 0.5 }, { musculo: 'pecho', factor: 1 }, { musculo: 'delt', factor: 0.5 }]), ['pecho', 'triceps']);
ok('volumen de hoy: todas las hechas de la sesión, sin calentamiento', volumenDeHoy(sesionCon(sets([40, 10, true, 'calentamiento'], [80, 8, true], ['', '', false]))),
  { triceps: 1.5, pecho: 1.5, 'deltoides-anterior': 0.5 });

// --- El panel entero ---
const ahora = new Date('2026-12-09T18:00:00Z');
{
  const p = panelDeEjercicio(sesionCon(sets([80, 8, true], ['', '', false])), 0, ahora);
  ok('panel: reps, récord y mejor a esas reps', [p.reps, p.record, p.mejorHoy], [6, 102.5, 82.5]);
  // 85 × 6 da 102, que no supera 102,5: hace falta el escalón siguiente.
  ok('panel: para batirlo a 6', p.paraBatir, { peso: 87.5, unaRM: 105 });
  ok('panel: sin batir todavía', p.recordHoy, null);
  ok('panel: la tendencia suma el punto de hoy', p.tendencia.puntos.map((x) => x.valor), [96, 100, 101.33]);
  ok('panel: volumen de sus dos músculos principales, antes y hoy', p.volumen, [{ musculo: 'pecho', previas: 9, hoy: 1.5 }, { musculo: 'triceps', previas: 4, hoy: 1.5 }]);
  ok('texto plegado', textoResumenPanel(p), 'Récord 102,5 kg · Para batirlo, 87,5 × 6');
  ok('texto accesible', textoAccesiblePanel(p), 'Récord: 102,5 kilos de 1RM estimado. Para batirlo: 87,5 kilos a 6 repeticiones.');
}
{
  const p = panelDeEjercicio(sesionCon(sets([85, 8, true], ['', '', false])), 0, ahora);
  ok('panel: récord hoy (provisional)', p.recordHoy, { unaRM: 107.67, peso: 85, reps: 8 });
  ok('texto plegado con récord hoy', textoResumenPanel(p), 'Récord hoy: 107,7 kg · antes 102,5');
}
{
  const p = panelDeEjercicio(sesionCon(sets([80, 8, true]), {}), 1, ahora);
  ok('primera vez (fondos, sin récord)', [p.record, p.paraBatir, textoResumenPanel(p)], [null, null, 'Primera vez: hoy marcas la referencia']);
}
{
  const s = sesionCon(sets([80, 8, true]));
  s.contexto.datos.fondos.record1RM = 120;
  s.ejercicios[1].sets = sets(['', '', false]);
  s.anteriores.fondos = { fecha: '2026-12-01', sets: [{ peso: 10, reps: 8 }] };
  const p = panelDeEjercicio(s, 1, ahora);
  ok('dominadas y fondos: el lastre para batirlo', [p.paraBatir.peso, textoPesoPanel(p.paraBatir.peso, true)], [17.5, '+17,5']);
  s.contexto.pesoCorporal = null;
  ok('sin peso corporal registrado, sin para batirlo', panelDeEjercicio(s, 1, ahora).paraBatir, null);
}
ok('sin contexto, sin panel', panelDeEjercicio({ ejercicios: [{ exerciseId: id, sets: [] }] }, 0), null);

// --- Reducer ---
{
  const base = { ejercicios: [{ exerciseId: id, sets: [] }] };
  const contexto = { anteriores: { [id]: { fecha: 'x', sets: [] } }, datos: { [id]: { record1RM: 100 } }, volumen: { pecho: 3 }, pesoCorporal: 70 };
  const guardada = sesionReducer(base, { type: 'guardarContexto', contexto });
  ok('guardarContexto: anteriores y contexto', [Object.keys(guardada.anteriores), guardada.contexto], [[id], { datos: { [id]: { record1RM: 100 } }, volumen: { pecho: 3 }, pesoCorporal: 70 }]);
  const mas = sesionReducer(guardada, { type: 'añadirContexto', contexto: { anteriores: { remo: { fecha: 'y', sets: [] } }, datos: { remo: { record1RM: 80 } }, volumen: { pecho: 99, dorsal: 5 } } });
  ok('añadirContexto: suma el nuevo sin pisar el volumen que ya había', [Object.keys(mas.contexto.datos), mas.contexto.volumen, Object.keys(mas.anteriores)], [[id, 'remo'], { pecho: 3, dorsal: 5 }, [id, 'remo']]);
  ok('añadirContexto sin contexto previo: no lo crea', sesionReducer(base, { type: 'añadirContexto', contexto }), base);
  // El lugar (bloque 19): se propone el de la última sesión solo si no se ha elegido ninguno.
  ok('guardarContexto: propone el lugar de la última sesión', sesionReducer(base, { type: 'guardarContexto', contexto: { ...contexto, ultimoLugarId: 'g1' } }).lugarId, 'g1');
  ok('guardarContexto: guarda el de la última sesión aparte', sesionReducer(base, { type: 'guardarContexto', contexto: { ...contexto, ultimoLugarId: 'g1' } }).ultimoLugarId, 'g1');
  ok('guardarContexto: sin lugar la última vez, null', sesionReducer(base, { type: 'guardarContexto', contexto }).lugarId, null);
  const elegido = sesionReducer(base, { type: 'elegirLugar', lugarId: 'c1' });
  ok('elegirLugar', elegido.lugarId, 'c1');
  ok('guardarContexto no pisa el elegido', sesionReducer(elegido, { type: 'guardarContexto', contexto: { ...contexto, ultimoLugarId: 'g1' } }).lugarId, 'c1');
  ok('guardarContexto no pisa "sin lugar" elegido', sesionReducer(sesionReducer(base, { type: 'elegirLugar', lugarId: null }), { type: 'guardarContexto', contexto: { ...contexto, ultimoLugarId: 'g1' } }).lugarId, null);
}

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
