import mongoose from 'mongoose';
import Session from '../models/Session.js';
import Exercise from '../models/Exercise.js';
import Workout from '../models/Workout.js';
import Lugar from '../models/Lugar.js';
import { mejor1RMDeEjercicio } from '../../compartido/unaRM.js';
import { evaluarEjercicioEnSesion, recalcularRecords } from '../utils/records.js';
import { pesoCorporalEn } from '../utils/pesoCorporal.js';
import { zonaValida } from '../utils/zona.js';
import { seriesAnteriores } from '../utils/seriesAnteriores.js';
import PesoCorporal from '../models/PesoCorporal.js';
import { pesoEnFecha } from '../../compartido/pesoCorporal.js';
import { mejoresPorReps, ultimos1RM } from '../utils/fuerza.js';
import { desdeEstaSemana, seriesDeEstaSemana } from '../utils/volumen.js';

// Verifica que el workoutId (si viene) pertenezca al usuario.
const verificarOwnershipDeWorkout = async (workoutId, userId) => {
  if (!workoutId) return true;
  const count = await Workout.countDocuments({ _id: workoutId, userId });
  return count === 1;
};

// El lugar de la sesión que manda el cliente (bloque 19), al crear y al editar:
//   - sin el campo (undefined): no se toca → { sinCambio: true };
//   - null o '': sin lugar → { lugarId: undefined };
//   - un id: tiene que ser un lugar del usuario → { lugarId }.
// Devuelve { error } con el mensaje si no vale.
const leerLugar = async (valor, userId) => {
  if (valor === undefined) return { sinCambio: true };
  if (valor === null || valor === '') return { lugarId: undefined };
  if (!mongoose.isValidObjectId(valor) || !(await Lugar.exists({ _id: valor, userId }))) {
    return { error: 'El lugar indicado no existe o no pertenece al usuario' };
  }
  return { lugarId: valor };
};

// Construye los subdocumentos sessionExercise; la validación de los ejercicios que comparten crear
// y editar (bloque 13-4c, D8).
//
// Los snapshots (nombre, tracking, pictograma, peso corporal) son la foto del ejercicio cuando se
// hizo la sesión (0004): un ejercicio NUEVO los toma del Exercise de hoy, y uno que ya estaba en la
// sesión (`anteriores`, al editar) conserva los suyos aunque luego se renombrara o se borrara.
// Cuál ya estaba se sabe por el `_id` del subdocumento que devuelve el cliente, y solo si sigue
// siendo el mismo ejercicio. Así, editar no reescribe el historial con los nombres de hoy.
//
// Devuelve { ejercicios, records }, donde records es la marca actual de cada ejercicio NUEVO
// (Map id → record1RM o null) para decidir los récords sin otra consulta al crear.
// Devuelve null si alguno de los nuevos es ajeno o inexistente.
const construirEjercicios = async (ejerciciosInput, userId, anteriores = []) => {
  if (!ejerciciosInput || ejerciciosInput.length === 0) {
    return { ejercicios: [], records: new Map() };
  }

  // Los que ya estaban, por su _id; cada uno se puede reutilizar una sola vez.
  const previos = new Map(anteriores.map((ej) => [String(ej._id), ej]));
  const previoDe = (ejInput) => {
    const previo = ejInput._id != null ? previos.get(String(ejInput._id)) : undefined;
    if (!previo || String(previo.exerciseId) !== String(ejInput.exerciseId)) return null;
    previos.delete(String(ejInput._id));
    return previo;
  };
  const conPrevio = ejerciciosInput.map((ejInput) => ({ ejInput, previo: previoDe(ejInput) }));

  // Los nuevos, en una sola query. Validación de ownership: todos deben ser del usuario.
  const idsNuevos = conPrevio.filter((x) => !x.previo).map((x) => x.ejInput.exerciseId);
  const ejerciciosDelUsuario = idsNuevos.length
    ? await Exercise.find({ _id: { $in: idsNuevos }, userId })
    : [];
  if (ejerciciosDelUsuario.length !== new Set(idsNuevos.map(String)).size) {
    return null;
  }
  const exercisesById = new Map(ejerciciosDelUsuario.map((ex) => [String(ex._id), ex]));

  // El orden lo da la posición. Los datos de las series vienen tal cual (los valida el modelo).
  // Solo se copian los campos conocidos: esPR y prAnterior los decide el servidor, nunca el cliente.
  const ejercicios = conPrevio.map(({ ejInput, previo }, index) => {
    const sets = ejInput.sets || [];
    const foto = previo
      ? {
          _id: previo._id,
          nombreSnapshot: previo.nombreSnapshot,
          trackingSnapshot: previo.trackingSnapshot,
          presetIdSnapshot: previo.presetIdSnapshot,
          grupoMuscularSnapshot: previo.grupoMuscularSnapshot,
          sumaPesoCorporalSnapshot: previo.sumaPesoCorporalSnapshot || undefined,
        }
      : (() => {
          const exercise = exercisesById.get(String(ejInput.exerciseId));
          return {
            nombreSnapshot: exercise.nombre,
            trackingSnapshot: exercise.tracking,
            // Pictograma (bloque 10). Sin presetId, el campo no se guarda (undefined).
            presetIdSnapshot: exercise.presetId,
            grupoMuscularSnapshot: exercise.grupoMuscular,
            // Dominadas y fondos (bloque 13, D3): su 1RM necesita el peso corporal en la fecha de la
            // sesión, y se calcula después, cuando ya se conoce la fecha. Sin el campo si es false.
            sumaPesoCorporalSnapshot: exercise.sumaPesoCorporal || undefined,
          };
        })();
    return {
      exerciseId: ejInput.exerciseId,
      ...foto,
      descansoSegundos: ejInput.descansoSegundos ?? previo?.descansoSegundos,
      orden: index,
      mejor1RM: foto.sumaPesoCorporalSnapshot ? null : mejor1RMDeEjercicio({ trackingSnapshot: foto.trackingSnapshot, sets }),
      sets,
    };
  });
  const records = new Map(
    ejerciciosDelUsuario.map((ex) => [String(ex._id), ex.record1RM ?? null])
  );
  return { ejercicios, records };
};

// Notas: una vacía o solo con espacios no se guarda; así "tiene nota" es simplemente que exista
// el campo (el Historial y "la última vez" lo usan). Si no es texto, se deja tal cual para que la
// validación del modelo responda 400.
const limpiarNotas = (notas) => (typeof notas === 'string' ? notas.trim() || undefined : notas);

// Los ejercicios de fuerza de una lista (los únicos con récords), como texto y sin repetir.
const idsDeFuerza = (ejercicios) => [
  ...new Set(ejercicios.filter((ej) => ej.trackingSnapshot === '1RM').map((ej) => String(ej.exerciseId))),
];

// 1RM de los ejercicios que suman el peso corporal (bloque 13, D3 y D4): con el peso del usuario en
// la fecha de la sesión. Solo se consulta si hay alguno.
const aplicarPesoCorporal = async (session, userId) => {
  const conPesoCorporal = session.ejercicios.filter((ej) => ej.sumaPesoCorporalSnapshot);
  if (!conPesoCorporal.length) return;
  const kg = await pesoCorporalEn(userId, session.fecha);
  for (const ej of conPesoCorporal) ej.mejor1RM = mejor1RMDeEjercicio(ej, kg);
};

// Marca los récords de una sesión NUEVA comparando con la marca guardada de cada ejercicio
// (utils/records.js). Modifica `ejercicios` (añade esPR y prAnterior) y devuelve las marcas
// nuevas que hay que guardar en los ejercicios: Map id → record1RM.
// `excluidos`: ejercicios con fecha atrasada, que se recalculan enteros aparte.
const marcarRecordsNuevos = (ejercicios, records, excluidos) => {
  const nuevos = new Map();
  for (const id of new Set(ejercicios.map((ej) => String(ej.exerciseId)))) {
    if (excluidos.has(id)) continue;
    const anterior = records.get(id) ?? null;
    const { record, indicePR, prAnterior } = evaluarEjercicioEnSesion(anterior, ejercicios, id);
    if (indicePR !== null) {
      ejercicios[indicePR].esPR = true;
      ejercicios[indicePR].prAnterior = prAnterior;
    }
    if (record !== anterior) nuevos.set(id, record);
  }
  return nuevos;
};

const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 50;

// El cursor señala la última sesión ya enviada: "<fecha ISO>_<id>". Devuelve
// { fecha, id }, o null si no tiene ese formato.
const leerCursor = (cursor) => {
  const separador = cursor.lastIndexOf('_');
  const fecha = new Date(cursor.slice(0, separador));
  const id = cursor.slice(separador + 1);
  if (separador < 1 || Number.isNaN(fecha.getTime()) || !mongoose.isValidObjectId(id)) return null;
  return { fecha, id: new mongoose.Types.ObjectId(id) };
};

// GET /api/sessions?cursor=…&limite=…
// Sesiones del usuario de la más reciente a la más antigua, de `limite` en `limite`
// (20 por defecto, 50 como máximo). Devuelve { sessions, siguienteCursor }: para la
// página siguiente se repite la petición con ese cursor; null significa que no hay más.
//
// Paginación por cursor y no por número de página (DECISIONS.md, 0027): si se guarda
// una sesión mientras el usuario está en el Historial, con páginas se repetiría una
// sesión al pasar de página; con el cursor ("las anteriores a esta") no. Y usa el
// índice { userId, fecha } directamente, sin saltarse documentos.
export const list = async (req, res, next) => {
  try {
    const limite = req.query.limite === undefined ? LIMITE_POR_DEFECTO : Number(req.query.limite);
    if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MAXIMO) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `limite tiene que ser un número entero entre 1 y ${LIMITE_MAXIMO}`,
      });
    }

    const filtro = { userId: req.user._id };
    if (req.query.cursor !== undefined) {
      const cursor = leerCursor(String(req.query.cursor));
      if (!cursor) {
        return res.status(400).json({ error: 'Validation Error', message: 'cursor no válido' });
      }
      // "Anteriores a la última enviada". Dos sesiones pueden tener la misma fecha: en
      // ese caso desempata el _id, que también entra en el orden.
      filtro.$or = [
        { fecha: { $lt: cursor.fecha } },
        { fecha: cursor.fecha, _id: { $lt: cursor.id } },
      ];
    }

    // Se pide una de más para saber si hay otra página sin hacer un count aparte.
    const encontradas = await Session.find(filtro)
      .sort({ fecha: -1, _id: -1 })
      .limit(limite + 1);
    const sessions = encontradas.slice(0, limite);
    const ultima = sessions.at(-1);
    const siguienteCursor =
      encontradas.length > limite ? `${ultima.fecha.toISOString()}_${ultima._id}` : null;

    res.status(200).json({ sessions, siguienteCursor });
  } catch (error) {
    next(error);
  }
};

const MAX_DIAS_CALENDARIO = 366;


// GET /api/sessions/days?desde=…&hasta=…&zona=Europe/Madrid
// Días entrenados en un rango, para el calendario (bloque 8, DECISIONS.md 0033). Solo
// devuelve el día y el id y nombre de cada sesión, nunca las series:
//   { dias: [{ dia: '2026-11-03', sesiones: [{ _id, nombre }] }] }
// `desde` entra en el rango y `hasta` no (como un mes: del día 1 al día 1 del siguiente).
//
// Zona horaria: las fechas se guardan en UTC. Una sesión a las 00:30 en Madrid es el día
// anterior en UTC, así que se agrupa por el día en la zona del usuario (la envía el
// cliente; sin ella, UTC). El rango está limitado a un año: la respuesta no crece con el
// historial (0015).
export const days = async (req, res, next) => {
  try {
    const desde = new Date(req.query.desde);
    const hasta = new Date(req.query.hasta);
    const zona = req.query.zona ?? 'UTC';
    const dias = (hasta - desde) / (24 * 60 * 60 * 1000);
    if (Number.isNaN(dias) || dias <= 0 || dias > MAX_DIAS_CALENDARIO) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `desde y hasta tienen que ser fechas válidas, con hasta posterior y como mucho ${MAX_DIAS_CALENDARIO} días después`,
      });
    }
    if (!zonaValida(zona)) {
      return res.status(400).json({ error: 'Validation Error', message: 'zona horaria no válida' });
    }

    // Usa el índice { userId, fecha }. $dateToString convierte cada fecha al día en la zona
    // del usuario, y $group junta las sesiones de un mismo día.
    const resultado = await Session.aggregate([
      { $match: { userId: req.user._id, fecha: { $gte: desde, $lt: hasta } } },
      { $sort: { fecha: 1 } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$fecha', timezone: zona } },
          // Lo justo para el calendario (bloque 8b): la hora sale de `fecha` y el número de
          // ejercicios se cuenta aquí ($size), sin traer los ejercicios ni sus series. Son
          // unos 120 bytes por sesión: un año entero sigue siendo una respuesta pequeña.
          sesiones: {
            $push: {
              _id: '$_id',
              nombre: '$nombre',
              // La rutina de la que salió (bloque 8c): un plan de esa rutina ese día está hecho.
              workoutId: '$workoutId',
              fecha: '$fecha',
              duracionSegundos: '$duracionSegundos',
              numEjercicios: { $size: { $ifNull: ['$ejercicios', []] } },
              // ¿Algún ejercicio de la sesión fue récord? (bloque 4b). '$ejercicios.esPR' da la
              // lista de los esPR que existen (solo los récords lo tienen): un booleano, no la lista.
              tienePR: { $in: [true, { $ifNull: ['$ejercicios.esPR', []] }] },
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, dia: '$_id', sesiones: 1 } },
    ]);

    res.status(200).json({ dias: resultado });
  } catch (error) {
    next(error);
  }
};

const LIMITE_RECORDS = 5;
const MAX_RECORDS = 20;

// GET /api/sessions/records?limite=5
// Los récords personales más recientes (widget "Nuevos récords" del Dashboard, bloque 9d), del
// más nuevo al más antiguo: { records: [{ sessionId, fecha, exerciseId, nombre, anterior,
// nuevo }] }, con el 1RM estimado anterior y el nuevo (bloque 4b).
//
// No crece con el historial: el índice parcial { userId, 'ejercicios.esPR', fecha } solo tiene
// las sesiones con algún récord, y se leen como mucho `limite` sesiones (sin series).
export const records = async (req, res, next) => {
  try {
    const limite = req.query.limite === undefined ? LIMITE_RECORDS : Number(req.query.limite);
    if (!Number.isInteger(limite) || limite < 1 || limite > MAX_RECORDS) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `limite tiene que ser un número entero entre 1 y ${MAX_RECORDS}`,
      });
    }
    const sesiones = await Session.find(
      { userId: req.user._id, 'ejercicios.esPR': true },
      {
        fecha: 1,
        'ejercicios.exerciseId': 1,
        'ejercicios.nombreSnapshot': 1,
        'ejercicios.esPR': 1,
        'ejercicios.prAnterior': 1,
        'ejercicios.mejor1RM': 1,
      }
    )
      .sort({ fecha: -1 })
      .limit(limite)
      .lean();

    // Una sesión puede tener varios récords: se aplanan y se recortan al límite.
    const lista = sesiones
      .flatMap((s) =>
        s.ejercicios
          .filter((ej) => ej.esPR)
          .map((ej) => ({
            sessionId: s._id,
            fecha: s.fecha,
            exerciseId: ej.exerciseId,
            nombre: ej.nombreSnapshot,
            anterior: ej.prAnterior,
            nuevo: ej.mejor1RM,
          }))
      )
      .slice(0, limite);
    res.status(200).json({ records: lista });
  } catch (error) {
    next(error);
  }
};

const MAX_EJERCICIOS_ANTERIORES = 30;

// Los ids de ?exerciseIds=a,b,c sin repetir, o null si la lista no es válida (vacía, más de
// MAX_EJERCICIOS_ANTERIORES o algún id mal formado). Lo comparten previous-sets y contexto.
const leerIdsEjercicios = (req) => {
  const ids = [...new Set(String(req.query.exerciseIds ?? '').split(',').filter(Boolean))];
  if (ids.length === 0 || ids.length > MAX_EJERCICIOS_ANTERIORES || !ids.every((id) => mongoose.isValidObjectId(id))) return null;
  return ids;
};
const idsNoValidos = (res) =>
  res.status(400).json({
    error: 'Validation Error',
    message: `exerciseIds tiene que ser una lista de 1 a ${MAX_EJERCICIOS_ANTERIORES} ids separados por comas`,
  });

// Para cada ejercicio, las series de la ÚLTIMA sesión guardada que lo incluye: { <id>: { fecha, sets } }.
// Una consulta por ejercicio, en paralelo. Cada una usa el índice { userId, ejercicios.exerciseId,
// fecha } y lee un solo documento; $elemMatch en la proyección devuelve solo ese ejercicio.
const leerAnteriores = async (userId, ids) => {
  const ultimas = await Promise.all(
    ids.map((id) =>
      Session.findOne({ userId, 'ejercicios.exerciseId': id }, { fecha: 1, ejercicios: { $elemMatch: { exerciseId: id } } })
        .sort({ fecha: -1 })
        .lean()
    )
  );
  const anteriores = {};
  ultimas.forEach((sesion, i) => {
    if (!sesion) return;
    // Qué se envía de cada serie (con el rpe y el tipo, 13c), en utils/seriesAnteriores.js.
    anteriores[ids[i]] = { fecha: sesion.fecha, sets: seriesAnteriores(sesion.ejercicios[0].sets) };
  });
  return anteriores;
};

// GET /api/sessions/previous-sets?exerciseIds=a,b,c
// Para cada ejercicio, las series de la ÚLTIMA sesión guardada que lo incluye, en
// cualquier rutina (DECISIONS.md, 0029). La sesión activa lo pide al abrirse para
// mostrar en cada serie lo que se hizo la vez anterior.
// Devuelve { anteriores: { <exerciseId>: { fecha, sets } } }; los ejercicios que no se
// han hecho nunca no aparecen. Solo busca en las sesiones del usuario: un id ajeno
// simplemente no encuentra nada.
// Desde el 13f la web y la app nuevas piden contexto, que lo incluye; esta se queda para las
// versiones de la app que ya están instaladas (TestFlight).
export const previousSets = async (req, res, next) => {
  try {
    const ids = leerIdsEjercicios(req);
    if (!ids) return idsNoValidos(res);
    res.status(200).json({ anteriores: await leerAnteriores(req.user._id, ids) });
  } catch (error) {
    next(error);
  }
};

// GET /api/sessions/contexto?exerciseIds=a,b,c&zona=Europe/Madrid
// Todo lo que la sesión en curso necesita de antes, en UNA petición al empezar (13f, D10 del bloque
// 13): se guarda en la sesión, así que no hay llamadas entre series y vale sin conexión (bloque 14).
// Devuelve:
//   anteriores: lo de previous-sets;
//   datos: { <id>: { record1RM, mejoresPorReps, tendencia, musculos, sumaPesoCorporal, cargaPorLado } },
//     solo de los de fuerza:
//     - record1RM: la marca actual (Exercise.record1RM) o null;
//     - mejoresPorReps: [kg o null] × MAX_REPS_PANEL, la posición i con al menos i + 1 reps;
//     - tendencia: el 1RM de las últimas SESIONES_TENDENCIA_PANEL sesiones, [{ fecha, valor }];
//     - musculos: su mapa [{ musculo, factor }] (para sumar lo de hoy al volumen);
//     - sumaPesoCorporal y cargaPorLado: cómo se lee su peso (el 1RM en directo y el redondeo);
//   volumen: { <musculo>: series } de esta semana, de los músculos de esos ejercicios, sin hoy;
//   pesoCorporal: el último registro en kg o null (el 1RM en directo de dominadas y fondos);
//   ultimoLugarId: el lugar de la última sesión o null, el que se propone al empezar (bloque 19).
// Lee todo el historial de esos ejercicios (mejoresPorReps y la tendencia), pero una sola vez por
// sesión, con el índice { userId, ejercicios.exerciseId, fecha } y solo sus series.
export const contexto = async (req, res, next) => {
  try {
    const ids = leerIdsEjercicios(req);
    if (!ids) return idsNoValidos(res);
    const zona = req.query.zona ?? 'UTC';
    if (!zonaValida(zona)) return res.status(400).json({ error: 'Validation Error', message: 'zona horaria no válida' });
    const userId = req.user._id;
    const ahora = new Date();

    const [anteriores, pedidos, ultimoPeso, ultimaSesion] = await Promise.all([
      leerAnteriores(userId, ids),
      Exercise.find({ userId, _id: { $in: ids } }, { tracking: 1, record1RM: 1, musculos: 1, sumaPesoCorporal: 1, cargaPorLado: 1 }).lean(),
      PesoCorporal.findOne({ userId }, { _id: 0, kg: 1 }).sort({ fecha: -1 }).lean(),
      // El lugar que se propone (bloque 19): el de la última sesión, tenga o no. Un documento, con el
      // índice { userId, fecha }.
      Session.findOne({ userId }, { _id: 0, lugarId: 1 }).sort({ fecha: -1 }).lean(),
    ]);
    const deFuerza = pedidos.filter((ej) => ej.tracking === '1RM');
    const idsFuerza = deFuerza.map((ej) => ej._id);
    const musculos = [...new Set(deFuerza.flatMap((ej) => (ej.musculos ?? []).map((m) => m.musculo)))];

    const [historial, registros, semana] = await Promise.all([
      idsFuerza.length
        ? Session.aggregate([
            { $match: { userId, 'ejercicios.exerciseId': { $in: idsFuerza } } },
            { $sort: { fecha: 1 } },
            {
              $project: {
                _id: 0,
                fecha: 1,
                ejercicios: {
                  $map: {
                    input: { $filter: { input: '$ejercicios', cond: { $in: ['$$this.exerciseId', idsFuerza] } } },
                    in: {
                      exerciseId: '$$this.exerciseId',
                      mejor1RM: '$$this.mejor1RM',
                      sumaPesoCorporalSnapshot: '$$this.sumaPesoCorporalSnapshot',
                      sets: { $map: { input: '$$this.sets', as: 's', in: { peso: '$$s.peso', reps: '$$s.reps', tipoSerie: '$$s.tipoSerie' } } },
                    },
                  },
                },
              },
            },
          ])
        : [],
      // Todo el peso corporal solo si algún ejercicio lo suma (pocos registros: uno al día como mucho).
      deFuerza.some((ej) => ej.sumaPesoCorporal)
        ? PesoCorporal.find({ userId }, { _id: 0, fecha: 1, kg: 1 }).sort({ fecha: 1 }).lean()
        : [],
      musculos.length
        ? Session.find(
            { userId, fecha: { $gte: desdeEstaSemana(zona, ahora) } },
            { _id: 0, fecha: 1, 'ejercicios.exerciseId': 1, 'ejercicios.trackingSnapshot': 1, 'ejercicios.sets.reps': 1, 'ejercicios.sets.tipoSerie': 1 }
          ).lean()
        : [],
    ]);
    const pesoEn = (fecha) => pesoEnFecha(registros, fecha)?.kg ?? null;
    // Los músculos de los ejercicios de las sesiones de la semana (no solo los pedidos): un músculo
    // suma lo de todos los ejercicios que lo trabajan.
    const idsSemana = [...new Set(semana.flatMap((s) => s.ejercicios.map((ej) => String(ej.exerciseId))))];
    const mapas = idsSemana.length ? await Exercise.find({ userId, _id: { $in: idsSemana } }, { musculos: 1 }).lean() : [];

    const datos = Object.fromEntries(
      deFuerza.map((ej) => {
        const id = String(ej._id);
        return [
          id,
          {
            record1RM: ej.record1RM ?? null,
            mejoresPorReps: mejoresPorReps(historial, id, pesoEn),
            tendencia: ultimos1RM(historial, id),
            musculos: ej.musculos ?? [],
            sumaPesoCorporal: Boolean(ej.sumaPesoCorporal),
            cargaPorLado: Boolean(ej.cargaPorLado),
          },
        ];
      })
    );
    const volumen = seriesDeEstaSemana({
      sesiones: semana,
      ejercicios: new Map(mapas.map((ej) => [String(ej._id), ej])),
      musculos,
      zona,
      ahora,
    });
    res.status(200).json({ anteriores, datos, volumen, pesoCorporal: ultimoPeso?.kg ?? null, ultimoLugarId: ultimaSesion?.lugarId ?? null });
  } catch (error) {
    next(error);
  }
};

// GET /api/sessions/previous-note?workoutId=…
// "La nota de la última vez" (bloque 11d): la nota de la sesión más reciente de esa rutina, si
// la tiene. Decisión de David: solo la sesión anterior; si esa no tiene nota, no se busca más
// atrás (una nota de hace meses ya no describe cómo vas). La sesión activa lo pide al empezar.
// Devuelve { notaAnterior: { texto, fecha } } o { notaAnterior: null }. Usa el índice
// { userId, workoutId, fecha } y lee un solo documento, sin series. Una rutina ajena no
// encuentra nada (el filtro es por userId).
export const previousNote = async (req, res, next) => {
  try {
    const { workoutId } = req.query;
    if (!mongoose.isValidObjectId(workoutId)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'workoutId tiene que ser un id válido',
      });
    }
    const ultima = await Session.findOne({ userId: req.user._id, workoutId }, { fecha: 1, notas: 1 })
      .sort({ fecha: -1 })
      .lean();
    const notaAnterior = ultima?.notas ? { texto: ultima.notas, fecha: ultima.fecha } : null;
    res.status(200).json({ notaAnterior });
  } catch (error) {
    next(error);
  }
};

// GET /api/sessions/:id
// Devuelve una sesión concreta del usuario.
export const getOne = async (req, res, next) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Sesión no encontrada',
      });
    }

    res.status(200).json({ session });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Sesión no encontrada',
      });
    }
    next(error);
  }
};

// La sesión que ya se guardó con este clienteId (bloque 14), o null.
const yaGuardadaConClienteId = (userId, clienteId) =>
  typeof clienteId === 'string' ? Session.findOne({ userId, clienteId: { $eq: clienteId.trim(), $type: 'string' } }) : null;

// ¿El error es el del índice cliente_unico? (dos envíos con el mismo clienteId a la vez).
const esDuplicadoDeCliente = (error) => error?.code === 11000 && Boolean(error.keyPattern?.clienteId);

// POST /api/sessions
// Crea una nueva sesión. Valida ownership de workoutId (si viene) y de todos los
// exerciseId. Rellena los snapshots (nombre, tracking) leyendo el estado actual
// de cada Exercise. El modelo exige al menos 1 ejercicio.
// Con clienteId (la app, bloque 14) es idempotente: si ya hay una sesión del usuario con ese id,
// responde 200 con ella en vez de 201 con una nueva.
export const create = async (req, res, next) => {
  try {
    const { workoutId, nombre, fecha, duracionSegundos, notas, lugarId, clienteId, ejercicios = [] } = req.body;

    // Idempotente con clienteId (bloque 14): si ya está, 200 con la que existe, sin tocar nada. Es lo
    // que pasa cuando la app reintenta un envío que sí llegó pero cuya respuesta se perdió.
    const existente = await yaGuardadaConClienteId(req.user._id, clienteId);
    if (existente) return res.status(200).json({ session: existente });

    const workoutOk = await verificarOwnershipDeWorkout(workoutId, req.user._id);
    if (!workoutOk) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'La rutina indicada no existe o no pertenece al usuario',
      });
    }

    const lugar = await leerLugar(lugarId, req.user._id);
    if (lugar.error) {
      return res.status(400).json({ error: 'Validation Error', message: lugar.error });
    }

    const construidos = await construirEjercicios(ejercicios, req.user._id);
    if (construidos === null) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Alguno de los ejercicios no existe o no pertenece al usuario',
      });
    }

    const session = new Session({
      userId: req.user._id,
      workoutId,
      nombre,
      fecha,
      duracionSegundos,
      notas: limpiarNotas(notas),
      lugarId: lugar.lugarId,
      clienteId,
      ejercicios: construidos.ejercicios,
    });
    // Se valida antes de usar session.fecha en la consulta de abajo: una fecha no válida
    // responde 400 (ValidationError, en el catch) en lugar de consultar con undefined.
    await session.validate();

    await aplicarPesoCorporal(session, req.user._id);

    // Récords (bloque 4b). Lo normal es que la sesión sea la más reciente de sus ejercicios,
    // y basta con compararla con la marca guardada (record1RM). Si ya hay una sesión POSTERIOR
    // de alguno de ellos (una sesión guardada con fecha atrasada: hoy la app no lo hace, pero
    // podría pasar con la app del iPhone sin conexión), comparar con la marca no vale: ese
    // ejercicio se recalcula entero. La consulta usa el índice
    // { userId, 'ejercicios.exerciseId', fecha } y normalmente no encuentra nada.
    const ids1RM = idsDeFuerza(construidos.ejercicios);
    const conPosteriores = ids1RM.length
      ? await Session.distinct('ejercicios.exerciseId', {
          userId: req.user._id,
          'ejercicios.exerciseId': { $in: ids1RM },
          fecha: { $gt: session.fecha },
        })
      : [];
    // distinct devuelve TODOS los ejercicios de esas sesiones: solo interesan los de esta.
    const atrasados = new Set(conPosteriores.map(String).filter((id) => ids1RM.includes(id)));

    // El guardado de la sesión y de las marcas, todo o nada: si fallara a mitad, una marca
    // podría subir sin que existiera la sesión que la batió. withTransaction puede repetir la
    // función ante errores transitorios: por eso las marcas se recalculan dentro.
    // Si dos sesiones del mismo ejercicio se guardaran a la vez, las dos compararían con la
    // misma marca; $max deja bien record1RM y `npm run migrar:pr` corregiría las marcas de
    // las sesiones. Con un usuario por cuenta no ocurre en la práctica.
    const transaccion = await mongoose.startSession();
    try {
      await transaccion.withTransaction(async () => {
        for (const ej of session.ejercicios) {
          ej.esPR = undefined;
          ej.prAnterior = undefined;
        }
        const nuevos = marcarRecordsNuevos(session.ejercicios, construidos.records, atrasados);
        await session.save({ session: transaccion });
        if (nuevos.size) {
          await Exercise.bulkWrite(
            [...nuevos].map(([id, record]) => ({
              updateOne: { filter: { _id: id, userId: req.user._id }, update: { $max: { record1RM: record } } },
            })),
            { session: transaccion }
          );
        }
        if (atrasados.size) {
          await recalcularRecords({
            db: mongoose.connection.db,
            userId: req.user._id,
            exerciseIds: [...atrasados],
            session: transaccion,
          });
        }
      });
    } finally {
      await transaccion.endSession();
    }

    // Si se recalcularon ejercicios atrasados, las marcas de esta sesión pueden haber
    // cambiado en la base: se devuelve lo guardado.
    const guardada = atrasados.size ? await Session.findById(session._id) : session;
    res.status(201).json({ session: guardada });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Datos no válidos',
        details: messages,
      });
    }
    // Dos envíos con el mismo clienteId a la vez: el segundo choca con el índice y la transacción
    // se deshace entera (ni sesión ni marcas). Se responde como si hubiera llegado después.
    if (esDuplicadoDeCliente(error)) {
      const existente = await yaGuardadaConClienteId(req.user._id, req.body.clienteId).catch(() => null);
      if (existente) return res.status(200).json({ session: existente });
    }
    next(error);
  }
};

// PUT /api/sessions/:id (bloque 13-4c, D8)
// Edita una sesión del historial: fecha, duración, notas, lugar (bloque 19) y los ejercicios con sus
// series (añadir, quitar, reordenar, cambiar peso, reps, RPE y tipo). El nombre, la rutina y `importacion` no
// cambian: una sesión importada sigue siéndolo y "deshacer la importación" la encuentra.
//
// Lo calculado lo rehace el servidor, nunca lo manda el cliente: el mejor1RM de cada ejercicio
// (con el peso corporal de la nueva fecha si hace falta) y los récords de los ejercicios de fuerza
// de antes y de después (si se quita uno, sus récords también cambian).
//
// Conflictos (web y app a la vez): el cliente manda el `updatedAt` que leyó. Si ya no coincide,
// otro dispositivo la cambió antes: 409 y no se pisa nada. Se comprueba dentro de la transacción,
// así que dos ediciones a la vez no pasan las dos.
export const update = async (req, res, next) => {
  const { fecha, duracionSegundos, notas, lugarId, ejercicios, updatedAt } = req.body;
  if (!updatedAt || Number.isNaN(new Date(updatedAt).getTime())) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Falta la versión de la sesión que se editó (updatedAt)',
    });
  }
  // El lugar se comprueba antes de la transacción: es otra colección y no depende de la sesión.
  let lugar;
  try {
    lugar = await leerLugar(lugarId, req.user._id);
  } catch (error) {
    return next(error);
  }
  if (lugar.error) {
    return res.status(400).json({ error: 'Validation Error', message: lugar.error });
  }
  const transaccion = await mongoose.startSession();
  try {
    let respuesta = null; // [status, cuerpo]
    await transaccion.withTransaction(async () => {
      const session = await Session.findOne({ _id: req.params.id, userId: req.user._id }).session(transaccion);
      if (!session) {
        respuesta = [404, { error: 'Not Found', message: 'Sesión no encontrada' }];
        return;
      }
      if (session.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
        respuesta = [409, {
          error: 'Conflict',
          message: 'Esta sesión ha cambiado en otro dispositivo. Ciérrala y vuelve a abrirla para ver los cambios.',
        }];
        return;
      }

      const idsAntes = idsDeFuerza(session.ejercicios);
      if (ejercicios !== undefined) {
        const construidos = await construirEjercicios(ejercicios, req.user._id, session.ejercicios);
        if (construidos === null) {
          respuesta = [400, {
            error: 'Validation Error',
            message: 'Alguno de los ejercicios no existe o no pertenece al usuario',
          }];
          return;
        }
        session.ejercicios = construidos.ejercicios;
      }
      if (fecha !== undefined) session.fecha = fecha;
      if (duracionSegundos !== undefined) session.duracionSegundos = duracionSegundos;
      if (notas !== undefined) session.notas = limpiarNotas(notas);
      if (!lugar.sinCambio) session.lugarId = lugar.lugarId;

      // Antes de usar session.fecha: una fecha no válida responde 400 (en el catch).
      await session.validate();
      await aplicarPesoCorporal(session, req.user._id);
      await session.save({ session: transaccion });

      // Récords de todo lo que pudo cambiar: los de antes (quitados o con otras series) y los de
      // después (añadidos, o con otra fecha). Se leen ya con esta sesión guardada.
      const ids = [...new Set([...idsAntes, ...idsDeFuerza(session.ejercicios)])];
      if (ids.length) {
        await recalcularRecords({ db: mongoose.connection.db, userId: req.user._id, exerciseIds: ids, session: transaccion });
      }
      respuesta = [200, { session: await Session.findById(session._id).session(transaccion) }];
    });
    res.status(respuesta[0]).json(respuesta[1]);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Not Found', message: 'Sesión no encontrada' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: 'Validation Error', message: 'Datos no válidos', details: messages });
    }
    next(error);
  } finally {
    await transaccion.endSession();
  }
};

// DELETE /api/sessions/:id
// Borra una sesión del usuario. Nadie más la referencia, pero sí afecta a los récords
// (bloque 4b): si la sesión borrada tenía la marca de un ejercicio, o era un error (500 kg en
// vez de 50), los récords posteriores de ese ejercicio cambian. Por eso, en la misma
// transacción, se recalculan los récords de sus ejercicios de fuerza (decisión de David:
// opción b de la 0051). Cuesta leer el historial de esos ejercicios (sin series), pero borrar
// una sesión es raro.
export const remove = async (req, res, next) => {
  const transaccion = await mongoose.startSession();
  try {
    let encontrada = false;
    await transaccion.withTransaction(async () => {
      const borrada = await Session.findOneAndDelete(
        { _id: req.params.id, userId: req.user._id },
        { session: transaccion, projection: { 'ejercicios.exerciseId': 1, 'ejercicios.trackingSnapshot': 1 } }
      );
      encontrada = Boolean(borrada);
      if (!borrada) return;

      const ids1RM = borrada.ejercicios
        .filter((ej) => ej.trackingSnapshot === '1RM')
        .map((ej) => ej.exerciseId);
      if (ids1RM.length) {
        await recalcularRecords({
          db: mongoose.connection.db,
          userId: req.user._id,
          exerciseIds: ids1RM,
          session: transaccion,
        });
      }
    });

    if (!encontrada) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Sesión no encontrada',
      });
    }

    res.status(204).send();
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Sesión no encontrada',
      });
    }
    next(error);
  } finally {
    await transaccion.endSession();
  }
};
