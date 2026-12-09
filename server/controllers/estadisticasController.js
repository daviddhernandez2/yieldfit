import mongoose from 'mongoose';
import Session from '../models/Session.js';
import Exercise from '../models/Exercise.js';
import PesoCorporal from '../models/PesoCorporal.js';
import { MUSCULOS, OPCIONES_PERFIL_RESISTENCIA } from '../models/Exercise.js';
import { MAX_SEMANAS_RACHA, calcularActividad } from '../utils/actividad.js';
import { calcularVolumen, ventanaDeLectura } from '../utils/volumen.js';
import { MAX_SEMANAS_PERSONALIZADO } from '../../compartido/periodos.js';
import { zonaValida } from '../utils/zona.js';
import { pesoEnFecha } from '../../compartido/pesoCorporal.js';
import { calcularListaFuerza, calcularDetalleFuerza } from '../utils/fuerza.js';
import { leerFecha, leerLugarFiltro } from '../utils/parametros.js';

// GET /api/estadisticas/primera → { primera: fecha | null }
// El instante de la primera sesión del usuario (bloque 20): la hoja de Personalizado no deja elegir
// días anteriores, porque no tendrían datos. Una sola sesión, por el índice { userId, fecha }: no
// crece con el historial.
export const primera = async (req, res, next) => {
  try {
    const sesion = await Session.findOne({ userId: req.user._id }, { _id: 0, fecha: 1 }).sort({ fecha: 1 }).lean();
    res.json({ primera: sesion?.fecha ?? null });
  } catch (error) {
    next(error);
  }
};

// GET /api/estadisticas/actividad?zona=Europe/Madrid
// Datos de los widgets Frecuencia semanal y Racha del Dashboard (bloque 9d):
// { actividad: { semanas: [{ inicio, sesiones, segundos }] (53), racha: { semanas, masDe, estado } } }.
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
// semanas antes de la actual: 0 = esta) o la media semanal de `semanas` semanas completas (de 2 a
// MAX_SEMANAS_PERSONALIZADO, 52) que acaban `semana` semanas antes de la actual (0 o 1, la pasada;
// más, un tramo del pasado: Personalizado, bloque 20). Series efectivas por músculo, su
// tendencia, qué aporta cada ejercicio, "sin detallar", el reparto por perfil y el tonelaje por
// ejercicio con el del periodo anterior (13h). { volumen } con la forma de calcularVolumen
// (utils/volumen.js).
//
// Se calcula al leer (13, "Cómo se calcula"): los músculos y el perfil son editables y un agregado
// guardado habría que rehacerlo en cada cambio. No crece con el historial: lee como mucho dos años
// de sesiones (el rango más largo, un año, y el anterior para comparar el tonelaje), solo los campos
// que cuentan, con el índice { userId, fecha }.
export const volumen = async (req, res, next) => {
  try {
    const zona = req.query.zona ?? 'UTC';
    if (!zonaValida(zona)) {
      return res.status(400).json({ error: 'Validation Error', message: 'zona horaria no válida' });
    }
    const semanas = Number(req.query.semanas ?? 1);
    if (!Number.isInteger(semanas) || semanas < 1 || semanas > MAX_SEMANAS_PERSONALIZADO) {
      return res.status(400).json({ error: 'Validation Error', message: `semanas tiene que ser un entero entre 1 y ${MAX_SEMANAS_PERSONALIZADO}` });
    }
    const semana = Number(req.query.semana ?? 0);
    if (!Number.isInteger(semana) || semana < 0 || semana > MAX_SEMANAS_VOLUMEN) {
      return res.status(400).json({ error: 'Validation Error', message: `semana tiene que ser un entero entre 0 y ${MAX_SEMANAS_VOLUMEN}` });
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

// El `desde` y el `hasta` del periodo: el cliente los calcula con su reloj (compartido/periodos.js),
// como en el progreso. Sin desde, todo el historial; sin hasta (bloque 20: solo con Personalizado),
// hasta hoy. Devuelve { desde, hasta } (null si no vienen) o null si alguno no es válido.
const leerPeriodo = (query) => {
  const desde = leerFecha(query.desde);
  const hasta = leerFecha(query.hasta);
  if (desde === null || hasta === null) return null;
  return { desde: desde ?? null, hasta: hasta ?? null };
};
const periodoNoValido = (res) =>
  res.status(400).json({ error: 'Validation Error', message: 'desde y hasta tienen que ser fechas válidas (p. ej. 2026-09-08)' });
// El filtro de fecha de un periodo para Session.find, o {} si no tiene límites.
const filtroFecha = ({ desde, hasta }) =>
  desde || hasta ? { fecha: { ...(desde && { $gte: desde }), ...(hasta && { $lte: hasta }) } } : {};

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

// GET /api/estadisticas/fuerza?desde=…&hasta=…&lugar=<id>?
// La lista de la sección: { fuerza: [{ exerciseId, nombre, presetId, grupoMuscular, sesiones,
// actual, kgMes, cambio, record, distanciaRecord, enRecord, fechaRecord, puntos }] }, los más
// entrenados del periodo primero. El cálculo, en utils/fuerza.js.
//
// Lee de cada sesión del periodo solo la fecha y, de cada ejercicio, su id y su mejor1RM (sin las
// series), con el índice { userId, fecha }. Con "Total" son todas las sesiones, pero con tan pocos
// campos que años de historial siguen siendo poco; cada serie vuelve reducida a 60 puntos.
export const fuerza = async (req, res, next) => {
  try {
    const periodo = leerPeriodo(req.query);
    if (!periodo) return periodoNoValido(res);
    const lugar = leerLugarFiltro(req.query.lugar);
    if (lugar === undefined) return lugarNoValido(res);
    const userId = req.user._id;
    const [ejercicios, sesiones, fechasRecord] = await Promise.all([
      Exercise.find({ userId, tracking: '1RM' }, { nombre: 1, presetId: 1, grupoMuscular: 1, record1RM: 1 }).lean(),
      Session.find(
        { userId, ...filtroFecha(periodo), ...(lugar && { lugarId: lugar }) },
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

// GET /api/estadisticas/fuerza/:exerciseId?desde=…&hasta=…&lugar=<id>?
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
    const periodo = leerPeriodo(req.query);
    if (!periodo) return periodoNoValido(res);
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
        desde: periodo.desde,
        hasta: periodo.hasta,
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
