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

// GET /api/estadisticas/volumen?zona=Europe/Madrid&semanas=1&semana=0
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
    const ahora = new Date();
    const { desde, hasta } = ventanaDeLectura(semana, zona, ahora, semanas);
    const sesiones = await Session.find(
      { userId: req.user._id, fecha: { $gte: desde, $lt: hasta } },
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
