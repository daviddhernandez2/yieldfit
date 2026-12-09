// Pruebas de compartido/periodos.js (antes rangos.js). Desde la raíz: node compartido/periodos.test.js
process.env.TZ = 'Europe/Madrid';

const {
  PERIODOS, PERIODOS_FRECUENCIA, normalizarPeriodo, desdeDePeriodo, esDia, hoyLocal, errorPersonalizado,
  limitesPersonalizado, diasDePeriodo, lunesDeDia, semanasPersonalizadas,
} = await import('./periodos.js');

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

// La lista
ok('una lista: 1M, 3M, 6M, 1A y Total', PERIODOS.map((p) => p.etiqueta), ['1M', '3M', '6M', '1A', 'Total']);
ok('frecuencia: 3M, 6M y 1A', PERIODOS_FRECUENCIA.map((p) => p.valor), ['3M', '6M', '1A']);
ok('antiguos: 1S → 1M, 5A y 10A → Total', ['1S', '5A', '10A', '3M', 'PERSONALIZADO'].map(normalizarPeriodo), ['1M', 'TOTAL', 'TOTAL', '3M', 'PERSONALIZADO']);

// La fecha de inicio
const ahora = new Date('2026-11-23T10:00:00Z');
// Cruza el cambio de hora (25 oct): se conserva la hora LOCAL (11:00 en Madrid), que en
// octubre, con horario de verano, son las 09:00 UTC.
ok('1 mes (cruza el cambio de hora)', desdeDePeriodo('1M', ahora), '2026-10-23T09:00:00.000Z');
ok('3 meses', desdeDePeriodo('3M', ahora), '2026-08-23T09:00:00.000Z');
ok('6 meses', desdeDePeriodo('6M', ahora), '2026-05-23T09:00:00.000Z');
ok('1 año', desdeDePeriodo('1A', ahora), '2025-11-23T10:00:00.000Z');
ok('Total: sin límite', desdeDePeriodo('TOTAL', ahora), undefined);
ok('un 1S guardado cuenta como 1M', desdeDePeriodo('1S', ahora), '2026-10-23T09:00:00.000Z');
ok('un 10A guardado cuenta como Total', desdeDePeriodo('10A', ahora), undefined);
ok('desconocido: sin límite', desdeDePeriodo('3D', ahora), undefined);

// Personalizado
ok('días válidos', [esDia('2026-12-09'), esDia('2026-02-30'), esDia('2026-1-5'), esDia(null)], [true, false, false, false]);
ok('hoy en el reloj del dispositivo (Madrid, 23:30 UTC = día siguiente)', hoyLocal(new Date('2026-12-08T23:30:00Z')), '2026-12-09');
ok('personalizado válido', errorPersonalizado({ desde: '2026-09-15', hasta: '2026-12-02' }, '2026-12-09'), null);
ok('el mismo día vale', errorPersonalizado({ desde: '2026-12-02', hasta: '2026-12-02' }), null);
ok('al revés', errorPersonalizado({ desde: '2026-12-02', hasta: '2026-09-15' }), 'Desde no puede ser posterior a Hasta');
ok('en el futuro', errorPersonalizado({ desde: '2026-12-02', hasta: '2026-12-10' }, '2026-12-09'), 'Hasta no puede ser posterior a hoy');
ok('sin hoy (servidor), el futuro no se mira', errorPersonalizado({ desde: '2026-12-02', hasta: '2027-01-10' }), null);
ok('formato malo', errorPersonalizado({ desde: '15/09/2026', hasta: '2026-12-02' }), 'Las fechas tienen que ser días válidos (AAAA-MM-DD)');
ok('sin fechas', errorPersonalizado(), 'Las fechas tienen que ser días válidos (AAAA-MM-DD)');
// En Madrid (UTC+1 en invierno, +2 en verano): de las 00:00 del primer día al último instante del último.
ok('límites en la hora local', limitesPersonalizado({ desde: '2026-09-15', hasta: '2026-12-02' }), {
  desde: '2026-09-14T22:00:00.000Z',
  hasta: '2026-12-02T22:59:59.999Z',
});
ok('la hoja abre con las fechas del periodo (3M)', diasDePeriodo('3M', new Date('2026-12-09T10:00:00Z')), { desde: '2026-09-09', hasta: '2026-12-09' });
ok('con Total, desde la primera sesión', diasDePeriodo('TOTAL', new Date('2026-12-09T10:00:00Z'), '2023-03-14'), { desde: '2023-03-14', hasta: '2026-12-09' });

// Volumen: semanas enteras
ok('el lunes de un miércoles y de un domingo', [lunesDeDia('2026-12-09'), lunesDeDia('2026-12-13'), lunesDeDia('2026-12-07')], ['2026-12-07', '2026-12-07', '2026-12-07']);
ok('de junio a agosto: 11 semanas, la última (17 ago) hace 16', semanasPersonalizadas({ desde: '2026-06-10', hasta: '2026-08-20' }, '2026-12-09'), { semanas: 11, semana: 16 });
ok('la semana pasada sola', semanasPersonalizadas({ desde: '2026-11-30', hasta: '2026-12-06' }, '2026-12-09'), { semanas: 1, semana: 1 });
ok('la semana de hoy no entra', semanasPersonalizadas({ desde: '2026-11-30', hasta: '2026-12-08' }, '2026-12-09'), { error: 'La semana de hoy no cuenta: va a medias' });
ok('52 semanas sí', semanasPersonalizadas({ desde: '2025-12-08', hasta: '2026-12-06' }, '2026-12-09'), { semanas: 52, semana: 1 });
ok('53 no', semanasPersonalizadas({ desde: '2025-12-01', hasta: '2026-12-06' }, '2026-12-09'), { error: 'Como mucho 52 semanas (un año)' });
ok('al revés, el error de siempre', semanasPersonalizadas({ desde: '2026-08-20', hasta: '2026-06-10' }, '2026-12-09'), { error: 'Desde no puede ser posterior a Hasta' });

console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} fallo(s).`);
process.exitCode = fallos === 0 ? 0 : 1;
