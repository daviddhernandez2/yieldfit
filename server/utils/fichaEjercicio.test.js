// Pruebas de la ficha del detalle del ejercicio (bloque 13b, D12). Sin dependencias ni base de
// datos: desde /server,
//   node utils/fichaEjercicio.test.js

import { fichaDe, presetDe } from './fichaEjercicio.js';
import { FICHAS_PRESETS } from '../data/fichasPresets.js';
import { exercisePresets } from '../data/exercisePresets.js';
import { explicarMusculos } from '../../compartido/acciones.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// El press de banca con barra es un preset de pesas libres con ficha.
const banca = { presetId: 'banca-barra', tipo: 'Pesas libres' };

ok('un preset con ficha la devuelve entera', fichaDe(banca)?.variante, FICHAS_PRESETS['banca-barra'].variante);
ok('con su mismo tipo, no está fuera de lugar', fichaDe(banca)?.tipoDistinto, false);
ok('si el usuario le cambia el tipo, la ficha lo avisa (y el texto sigue viajando)',
  [fichaDe({ ...banca, tipo: 'Maquinas' })?.tipoDistinto, typeof fichaDe({ ...banca, tipo: 'Maquinas' })?.variante], [true, 'string']);
ok('un ejercicio propio o importado (sin presetId): sin ficha', fichaDe({ tipo: 'Pesas libres' }), null);
ok('un preset sin ficha (cardio, se escriben en el 6b): sin ficha', fichaDe({ presetId: 'cinta', tipo: 'Cardio' }), null);
ok('no modifica la ficha compartida', 'tipoDistinto' in FICHAS_PRESETS['banca-barra'], false);

// --- Lo del preset para el formulario ---
ok('el tipo y los músculos del preset, aunque el usuario los haya cambiado',
  presetDe({ presetId: 'banca-barra', tipo: 'Maquinas', musculos: [] }).tipo, 'Pesas libres');
ok('los músculos del preset tienen al menos un primario', presetDe(banca).musculos.some((m) => m.factor === 1), true);
ok('las planchas (sin mapa): lista vacía', presetDe({ presetId: 'plancha', tipo: 'Peso corporal' })?.musculos, []);
ok('un ejercicio propio: null', presetDe({ tipo: 'Poleas' }), null);


ok('el perfil del preset, aunque el usuario cambie el suyo', presetDe({ ...banca, perfilResistencia: 'medio' }).perfilResistencia, 'alargado');
ok('un preset sin perfil (plancha): null', presetDe({ presetId: 'plancha', tipo: 'Peso corporal' }).perfilResistencia, null);

// --- Las acciones del preset ("Por qué estos músculos") ---
ok('el preset manda sus acciones (ids)', presetDe(banca).acciones,
  { principales: ['aduccion-horizontal-hombro'], secundarias: ['extension-codo'], excepciones: [] });
ok('un preset sin acciones (plancha): null', presetDe({ presetId: 'plancha', tipo: 'Peso corporal' })?.acciones, null);
ok('las excepciones viajan con su referencia (rumano)', presetDe({ presetId: 'rumano', tipo: 'Pesas libres' }).acciones.excepciones.map((e) => e.ref), ['Bourne et al. 2017']);

// Lo que se lee acción por acción nunca contradice el mapa: en todos los presets, juntar lo que da
// cada acción (el factor mayor) y aplicar las excepciones da exactamente sus músculos.
const contradicen = exercisePresets.filter((p) => {
  const preset = presetDe({ presetId: p.presetId, tipo: p.tipo });
  if (!preset?.acciones) return false;
  const { acciones, excepciones } = explicarMusculos(preset.acciones);
  const juntos = new Map();
  for (const a of acciones) for (const { musculo, factor } of a.da) juntos.set(musculo, Math.max(juntos.get(musculo) ?? 0, factor));
  for (const { musculo, factor } of excepciones) juntos.set(musculo, factor);
  const orden = (l) => l.map((m) => `${m.musculo}:${m.factor}`).sort();
  return JSON.stringify(orden([...juntos].map(([musculo, factor]) => ({ musculo, factor })))) !== JSON.stringify(orden(preset.musculos));
}).map((p) => p.presetId);
ok('la explicación por acciones coincide con el mapa en todos los presets', contradicen, []);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
