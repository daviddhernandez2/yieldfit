import mongoose from 'mongoose';
import Session from '../models/Session.js';
import Exercise from '../models/Exercise.js';
import PesoCorporal from '../models/PesoCorporal.js';
import { MUSCULOS, OPCIONES_PERFIL_RESISTENCIA } from '../models/Exercise.js';
import { MAX_SEMANAS_RACHA, calcularActividad } from '../utils/actividad.js';
import { calcularVolumen, ventanaDeLectura } from '../utils/volumen.js';
import { PERIODOS_VOLUMEN } from '../../compartido/volumen.js';
import { zonaValida } from '../utils/zona.js';
import { pesoEnFecha } from '../../compartido/pesoCorporal.js';
import { calcularListaFuerza, calcularDetalleFuerza } from '../utils/fuerza.js';
import { leerFecha, leerLugarFiltro } from '../utils/parametros.js';

// GET /api/estadisticas/actividad?zona=Europe/Madrid
// Datos de los widgets Frecuencia semanal y Racha del Dashboard (bloque 9d):
// { actividad: { semanas: [{ inicio, sesiones, segundos }] (32), racha: { semanas, masDe, estado } } }.
// El cálculo, en utils/actividad.js.
//
// No crece con el historial: lee solo `fecha` y `duracionSegundos` de las sesiones de las
// últimas MAX_SEMANAS_RACHA + 1 semanas (2 años), con el índice { userId, fecha }.
export const actividad = async (req, res, next) => {
  try {
    const zona = req.query.zona ?? 'UTC';
    if (!zonaValida(zona)) {
      return res.status(400).json({ error: 'Validation Error', message: 'zona horaria no válida' });
    }
    const ahora = new Date();
    // Una semana de margen más: la semana en curso y la frontera de la zona horaria.
    const desde = new Date(ahora.getTime() - (MAX_SEMANAS_RACHA + 2) * 7 * 24 * 60 * 60 * 1000);
    const sesiones = await Session.find(
      { userId: req.user._id, fecha: { $gte: desde } },
      { fecha: 1, duracionSegundos: 1, _id: 0 }
    ).lean();
    res.status(200).json({ actividad: calcularActividad(sesiones, zona, ahora) });
  } catch (error) {
    next(error);
  }
};

// Puntos de la historia de récords que se devuelven (la gráfica en escalones del widget). Con
// más récords que estos, la gráfica empieza en el más antiguo de los que caben.
const MAX_HISTORIA_RECORD = 24;

// GET /api/estadisticas/record?exerciseId=…
// Datos del widget "Récord de un ejercicio" (bloque 9d):
// { record: { nombre, actual, historia: [{ fecha, valor, anterior, sessionId }], total } }
//   - actual: la marca de ahora (Exercise.record1RM), o null si aún no hay récord;
//   - historia: los récords de ese ejercicio, del más nuevo al más antiguo (como mucho 24);
//   - total: cuántos récords lleva en total.
// Solo ejercicios de fuerza: el cardio no tiene 1RM (400). Un ejercicio ajeno o inexistente, 404.
//
// No crece con el historial sino con los récords: lee solo las sesiones que tienen algún récord y
// en las que está este ejercicio, con el índice parcial 'records_por_ejercicio' (models/Session.js). Por eso la consulta incluye
// 'ejercicios.esPR': true (la condición del índice parcial), además del $elemMatch que exige que
// el récord sea de este ejercicio, y lo nombra con hint: sin él, MongoDB podía elegir el índice
// de todas las sesiones del ejercicio. Sin las series.
export const record = async (req, res, next) => {
  try {
    const { exerciseId } = req.query;
    if (!mongoose.isValidObjectId(exerciseId)) {
      return res.status(400).json({ error: 'Validation Error', message: 'exerciseId tiene que ser un id válido' });
    }
    const ejercicio = await Exercise.findOne({ _id: exerciseId, userId: req.user._id }, { nombre: 1, tracking: 1, record1RM: 1 }).lean();
    if (!ejercicio) {
      return res.status(404).json({ error: 'Not Found', message: 'Ejercicio no encontrado' });
    }
    if (ejercicio.tracking !== '1RM') {
      return res.status(400).json({ error: 'Validation Error', message: 'Solo los ejercicios de fuerza tienen récord' });
    }

    const filtro = {
      userId: req.user._id,
      'ejercicios.esPR': true,
      ejercicios: { $elemMatch: { exerciseId: ejercicio._id, esPR: true } },
    };
    const [sesiones, total] = await Promise.all([
      Session.find(filtro, { fecha: 1, ejercicios: { $elemMatch: { exerciseId: ejercicio._id } } })
        .sort({ fecha: -1 })
        .limit(MAX_HISTORIA_RECORD)
        .hint('records_por_ejercicio')
        .lean(),
      Session.countDocuments(filtro).hint('records_por_ejercicio'),
    ]);
    const historia = sesiones.map((s) => ({
      fecha: s.fecha,
      valor: s.ejercicios[0].mejor1RM,
      anterior: s.ejercicios[0].prAnterior,
      sessionId: s._id,
    }));
    res.status(200).json({
      record: { nombre: ejercicio.nombre, actual: ejercicio.record1RM ?? null, historia, total },
    });
  } catch (error) {
    next(error);
  }
};

// Hasta cuántas semanas atrás se puede mirar el volumen: 10 años (la flecha ‹ de la sección).
const MAX_SEMANAS_VOLUMEN = 520;
// Los largos de periodo que se aceptan (1 = una semana; 4, 13, 26 y 52, los rangos).
const SEMANAS_PERIODO = PERIODOS_VOLUMEN.map((p) => p.semanas);

// Los ejercicios (de este usuario) que aparecen en unas sesiones, como Map id → ejercicio. Solo
// los campos que se piden. Uno borrado no está y no cuenta, como en el progreso (0020).
const ejerciciosDe = async (userId, sesiones, campos) => {
  const ids = [...new Set(sesiones.flatMap((s) => s.ejercicios.map((ej) => String(ej.exerciseId))))];
  if (!ids.length) return new Map();
  const lista = await Exercise.find({ userId, _id: { $in: ids } }, campos).lean();
  return new Map(lista.map((ej) => [String(ej._id), ej]));
};

// El filtro de lugar (bloque 19, ?lugar=<id>) de Volumen y Fuerza. Sin él, todos los lugares; las
// sesiones sin lugar solo cuentan así. El récord (record1RM) nunca se filtra: es tuyo en cualquier sitio.
const lugarNoValido = (res) => res.status(400).json({ error: 'Validation Error', message: 'lugar tiene que ser un id válido' });

// GET /api/estadisticas/volumen?zona=Europe/Madrid&semanas=1&semana=0&lugar=<id>?
// La sección Volumen de Inicio (bloque 13d), de un periodo: una semana (`semanas=1`, la `semana`
// semanas antes de la actual: 0 = esta) o la media semanal de las `semanas` semanas completas
// anteriores (4, 13, 26 o 52; entonces `semana` tiene que ser 0). Series efectivas por músculo, su
// tendencia, qué aporta cada ejercicio, "sin detallar", el reparto por perfil y el tonelaje por
// ejercicio. { volumen } con la forma de calcularVolumen (utils/volumen.js).
//
// Se calcula al leer (13, "Cómo se calcula"): los músculos y el perfil son editables y un agregado
// guardado habría que rehacerlo en cada cambio. No crece con el historial: lee como mucho un año
// de sesiones (el rango más largo), solo los campos que cuentan, con el índice { userId, fecha }.
export const volumen = async (req, res, next) => {
  try {
    const zona = req.query.zona ?? 'UTC';
    if (!zonaValida(zona)) {
      return res.status(400).json({ error: 'Validation Error', message: 'zona horaria no válida' });
    }
    const semanas = Number(req.query.semanas ?? 1);
    if (!SEMANAS_PERIODO.includes(semanas)) {
      return res.status(400).json({ error: 'Validation Error', message: `semanas tiene que ser uno de: ${SEMANAS_PERIODO.join(', ')}` });
    }
    const semana = Number(req.query.semana ?? 0);
    if (!Number.isInteger(semana) || semana < 0 || semana > MAX_SEMANAS_VOLUMEN || (semanas > 1 && semana !== 0)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `semana tiene que ser un entero entre 0 y ${MAX_SEMANAS_VOLUMEN} (0 con un rango de semanas)`,
      });
    }
    const lugar = leerLugarFiltro(req.query.lugar);
    if (lugar === undefined) return lugarNoValido(res);
    const ahora = new Date();
    const { desde, hasta } = ventanaDeLectura(semana, zona, ahora, semanas);
    const sesiones = await Session.find(
      { userId: req.user._id, fecha: { $gte: desde, $lt: hasta }, ...(lugar && { lugarId: lugar }) },
      {
        _id: 0,
        fecha: 1,
        'ejercicios.exerciseId': 1,
        'ejercicios.trackingSnapshot': 1,
        'ejercicios.sumaPesoCorporalSnapshot': 1,
        'ejercicios.sets.peso': 1,
        'ejercicios.sets.reps': 1,
        'ejercicios.sets.tipoSerie': 1,
      }
    ).lean();
    const ejercicios = await ejerciciosDe(req.user._id, sesiones, {
      nombre: 1,
      musculos: 1,
      grupoMuscular: 1,
      perfilResistencia: 1,
      cargaPorLado: 1,
      sumaPesoCorporal: 1,
    });
    // El peso corporal (para el tonelaje), solo si algún ejercicio lo suma (dominadas, fondos), y
    // solo hasta el final de la ventana: pesoEnFecha usa el último registro anterior a cada sesión.
    const conCorporal = sesiones.some((s) => s.ejercicios.some((ej) => ej.sumaPesoCorporalSnapshot ?? ejercicios.get(String(ej.exerciseId))?.sumaPesoCorporal));
    const registros = conCorporal
      ? await PesoCorporal.find({ userId: req.user._id, fecha: { $lt: hasta } }, { _id: 0, fecha: 1, kg: 1 }).sort({ fecha: 1 }).lean()
      : [];
    const pesoEn = (fecha) => pesoEnFecha(registros, fecha)?.kg ?? null;
    const perfiles = OPCIONES_PERFIL_RESISTENCIA.map((o) => o.value);
    res.status(200).json({ volumen: calcularVolumen({ sesiones, ejercicios, musculos: MUSCULOS, perfiles, zona, semana, semanas, ahora, pesoEn }) });
  } catch (error) {
    next(error);
  }
};

// --- Sección Fuerza de Inicio (bloque 13e) ---

// El `desde` del periodo: el cliente lo calcula con su reloj (compartido/rangos.js), como en el
// progreso. Sin él, todo el historial. Devuelve la fecha, null (todo) o undefined si no es válida.
const desdeDelPeriodo = (valor) => {
  const fecha = leerFecha(valor);
  if (fecha === null) return undefined;
  return fecha ?? null;
};
const desdeNoValido = (res) =>
  res.status(400).json({ error: 'Validation Error', message: 'desde tiene que ser una fecha válida (p. ej. 2026-09-08)' });

// La fecha del último récord de cada ejercicio: Map(exerciseId → fecha). Lee solo las sesiones con
// algún récord, con el índice parcial { userId, 'ejercicios.esPR', fecha } (por eso la condición
// 'ejercicios.esPR': true va en el primer $match): no crece con cada entreno sino con cada récord.
const fechasDeRecord = async (userId) => {
  const filas = await Session.aggregate([
    { $match: { userId, 'ejercicios.esPR': true } },
    { $unwind: '$ejercicios' },
    { $match: { 'ejercicios.esPR': true } },
    { $group: { _id: '$ejercicios.exerciseId', fecha: { $max: '$fecha' } } },
  ]);
  return new Map(filas.map((f) => [String(f._id), f.fecha]));
};

// GET /api/estadisticas/fuerza?desde=…&lugar=<id>?
// La lista de la sección: { fuerza: [{ exerciseId, nombre, presetId, grupoMuscular, sesiones,
// actual, kgMes, cambio, record, distanciaRecord, enRecord, fechaRecord, puntos }] }, los más
// entrenados del periodo primero. El cálculo, en utils/fuerza.js.
//
// Lee de cada sesión del periodo solo la fecha y, de cada ejercicio, su id y su mejor1RM (sin las
// series), con el índice { userId, fecha }. Con "Total" son todas las sesiones, pero con tan pocos
// campos que años de historial siguen siendo poco; cada serie vuelve reducida a 60 puntos.
export const fuerza = async (req, res, next) => {
  try {
    const desde = desdeDelPeriodo(req.query.desde);
    if (desde === undefined) return desdeNoValido(res);
    const lugar = leerLugarFiltro(req.query.lugar);
    if (lugar === undefined) return lugarNoValido(res);
    const userId = req.user._id;
    const [ejercicios, sesiones, fechasRecord] = await Promise.all([
      Exercise.find({ userId, tracking: '1RM' }, { nombre: 1, presetId: 1, grupoMuscular: 1, record1RM: 1 }).lean(),
      Session.find(
        { userId, ...(desde && { fecha: { $gte: desde } }), ...(lugar && { lugarId: lugar }) },
        { _id: 0, fecha: 1, 'ejercicios.exerciseId': 1, 'ejercicios.mejor1RM': 1 }
      )
        .sort({ fecha: 1 })
        .lean(),
      fechasDeRecord(userId),
    ]);
    res.status(200).json({ fuerza: calcularListaFuerza({ sesiones, ejercicios, fechasRecord }) });
  } catch (error) {
    next(error);
  }
};

// GET /api/estadisticas/fuerza/:exerciseId?desde=…&lugar=<id>?
// El detalle de un ejercicio: { fuerza: { …lo de la lista, recordsPorReps, intensidad, relativa,
// esfuerzo } }, o { fuerza: null } si no tiene sesiones en el periodo. Un ejercicio ajeno o
// inexistente, 404; uno de cardio, 400 (no tiene 1RM).
//
// Lee TODAS las sesiones con este ejercicio (los récords por repeticiones son de todo el historial y
// la intensidad necesita el mejor 1RM de antes del periodo), con el índice { userId,
// 'ejercicios.exerciseId', fecha }, y de cada una solo ese ejercicio ($filter, que se queda con
// todas sus apariciones; $elemMatch solo devolvería la primera). Crece con las veces que se ha
// hecho ESTE ejercicio, no con todo el historial: ~100 al año entrenándolo dos veces por semana.
export const fuerzaEjercicio = async (req, res, next) => {
  try {
    const { exerciseId } = req.params;
    if (!mongoose.isValidObjectId(exerciseId)) {
      return res.status(404).json({ error: 'Not Found', message: 'Ejercicio no encontrado' });
    }
    const desde = desdeDelPeriodo(req.query.desde);
    if (desde === undefined) return desdeNoValido(res);
    const lugar = leerLugarFiltro(req.query.lugar);
    if (lugar === undefined) return lugarNoValido(res);
    const userId = req.user._id;
    const ejercicio = await Exercise.findOne(
      { _id: exerciseId, userId },
      { nombre: 1, presetId: 1, grupoMuscular: 1, record1RM: 1, tracking: 1 }
    ).lean();
    if (!ejercicio) {
      return res.status(404).json({ error: 'Not Found', message: 'Ejercicio no encontrado' });
    }
    if (ejercicio.tracking !== '1RM') {
      return res.status(400).json({ error: 'Validation Error', message: 'Solo los ejercicios de fuerza tienen estas estadísticas' });
    }
    const [sesiones, registros] = await Promise.all([
      Session.aggregate([
        { $match: { userId, 'ejercicios.exerciseId': ejercicio._id } },
        { $sort: { fecha: 1 } },
        {
          $project: {
            _id: 0,
            fecha: 1,
            lugarId: 1,
            ejercicios: {
              $map: {
                input: { $filter: { input: '$ejercicios', cond: { $eq: ['$$this.exerciseId', ejercicio._id] } } },
                in: {
                  exerciseId: '$$this.exerciseId',
                  mejor1RM: '$$this.mejor1RM',
                  esPR: '$$this.esPR',
                  sumaPesoCorporalSnapshot: '$$this.sumaPesoCorporalSnapshot',
                  sets: {
                    $map: {
                      input: '$$this.sets',
                      as: 's',
                      in: { peso: '$$s.peso', reps: '$$s.reps', rpe: '$$s.rpe', tipoSerie: '$$s.tipoSerie' },
                    },
                  },
                },
              },
            },
          },
        },
      ]),
      // El peso corporal, para la fuerza relativa y la carga de dominadas y fondos. Pocos registros
      // (uno al día como mucho).
      PesoCorporal.find({ userId }, { _id: 0, fecha: 1, kg: 1 }).sort({ fecha: 1 }).lean(),
    ]);
    const pesoEn = (fecha) => pesoEnFecha(registros, fecha)?.kg ?? null;
    const conRecord = sesiones.findLast((s) => s.ejercicios.some((ej) => ej.esPR));
    res.status(200).json({
      fuerza: calcularDetalleFuerza({
        sesiones,
        ejercicio,
        desde,
        fechaRecord: conRecord?.fecha ?? null,
        pesoEn,
        // Con un lugar, solo sus sesiones cuentan para el periodo; los récords por repeticiones y el
        // mejor 1RM de referencia de la intensidad siguen siendo de todas (un récord es un récord).
        ...(lugar && { cuenta: (s) => String(s.lugarId) === String(lugar) }),
      }),
    });
  } catch (error) {
    next(error);
  }
};
