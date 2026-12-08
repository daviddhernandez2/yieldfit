import mongoose from 'mongoose';
import EntrenoPlanificado from '../models/EntrenoPlanificado.js';
import Workout from '../models/Workout.js';
import { textoDia } from '../../compartido/pesoCorporal.js';
import { MAX_PLANES_FUTUROS } from '../../compartido/planificador.js';
import { leerCambioPlan, leerConsulta, leerPlanNuevo, primerDiaPermitido } from '../utils/planificados.js';

// Entrenamientos planificados del Calendario (bloque 8c). Todas las consultas filtran por el
// usuario; la rutina de un plan nuevo se comprueba que sea suya.

const invalido = (res, message) => res.status(400).json({ error: 'Validation Error', message });
const noEncontrado = (res) => res.status(404).json({ error: 'Not Found', message: 'Plan no encontrado' });

// Lo que ve el cliente de un plan: la fecha como día ('AAAA-MM-DD') y, de su rutina, el nombre y
// cuántos ejercicios tiene (las filas de Próximos). La rutina se lee aparte, de una vez para todos
// los planes, en lugar de guardar una copia del nombre: si se renombra, el plan lo enseña al día.
const conRutinas = async (planes, userId) => {
  const ids = [...new Set(planes.map((p) => String(p.workoutId)))];
  const rutinas = await Workout.aggregate([
    // aggregate no convierte los ids como find: se pasan ya como ObjectId.
    { $match: { _id: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) }, userId } },
    { $project: { nombre: 1, numEjercicios: { $size: { $ifNull: ['$ejercicios', []] } } } },
  ]);
  const porId = new Map(rutinas.map((r) => [String(r._id), r]));
  // Un plan cuya rutina ya no existe no debería quedar (se borran con ella), pero si queda, no sale.
  return planes
    .filter((p) => porId.has(String(p.workoutId)))
    .map((p) => {
      const r = porId.get(String(p.workoutId));
      return { _id: p._id, fecha: textoDia(p.fecha), workoutId: p.workoutId, nombre: r.nombre, numEjercicios: r.numEjercicios, nota: p.nota };
    });
};

// GET /api/planificados?desde=AAAA-MM-DD&hasta=AAAA-MM-DD  → los de un rango (el calendario)
// GET /api/planificados?desde=AAAA-MM-DD&limite=3          → los primeros desde un día (Próximos)
// Por fecha, y dentro de un día, en el orden en que se crearon.
export const list = async (req, res, next) => {
  try {
    const consulta = leerConsulta(req.query);
    if (consulta.error) return invalido(res, consulta.error);
    const fecha = consulta.hasta ? { $gte: consulta.desde, $lt: consulta.hasta } : { $gte: consulta.desde };
    let query = EntrenoPlanificado.find({ userId: req.user._id, fecha }, { fecha: 1, workoutId: 1, nota: 1 }).sort({ fecha: 1, _id: 1 });
    // Un rango ya está acotado (como mucho 400 días y 200 planes futuros); los primeros, por límite.
    if (consulta.limite) query = query.limit(consulta.limite);
    const planes = await query.lean();
    res.status(200).json({ planificados: await conRutinas(planes, req.user._id) });
  } catch (error) {
    next(error);
  }
};

// POST /api/planificados  { fecha, workoutId, nota?, semanas? }
// Un día suelto o, con semanas, ese día y los mismos de las semanas siguientes (copias normales).
export const create = async (req, res, next) => {
  try {
    const leido = leerPlanNuevo(req.body);
    if (leido.error) return invalido(res, leido.error);
    const { fechas, workoutId, nota } = leido;

    const rutina = await Workout.exists({ _id: workoutId, userId: req.user._id });
    if (!rutina) return res.status(404).json({ error: 'Not Found', message: 'Rutina no encontrada' });

    // El límite cuenta los de hoy en adelante: los pasados no crecen (no se pueden crear).
    const futuros = await EntrenoPlanificado.countDocuments({ userId: req.user._id, fecha: { $gte: primerDiaPermitido() } });
    if (futuros + fechas.length > MAX_PLANES_FUTUROS) {
      return invalido(res, `No se pueden tener más de ${MAX_PLANES_FUTUROS} entrenamientos planificados`);
    }

    // insertMany valida cada uno con el modelo; si uno fallara, no se guarda ninguno (ordered).
    const creados = await EntrenoPlanificado.insertMany(fechas.map((fecha) => ({ userId: req.user._id, fecha, workoutId, nota })));
    res.status(201).json({ planificados: await conRutinas(creados, req.user._id) });
  } catch (error) {
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// PATCH /api/planificados/:id  { fecha?, nota? }
// Mover un plan (otro día, de hoy en adelante; también uno que no se hizo) o cambiar su nota. Empezar
// antes un plan de otro día (widget Próximo entrenamiento) es moverlo a hoy.
export const update = async (req, res, next) => {
  try {
    const leido = leerCambioPlan(req.body);
    if (leido.error) return invalido(res, leido.error);
    const plan = await EntrenoPlanificado.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) return noEncontrado(res);
    plan.set(leido.cambios);
    if (leido.quitarNota) plan.nota = undefined;
    await plan.save();
    const [respuesta] = await conRutinas([plan], req.user._id);
    res.status(200).json({ planificado: respuesta });
  } catch (error) {
    if (error.name === 'CastError') return noEncontrado(res);
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// DELETE /api/planificados/:id  (sin confirmación en el cliente: se rehace en un momento)
export const remove = async (req, res, next) => {
  try {
    const { deletedCount } = await EntrenoPlanificado.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (deletedCount === 0) return noEncontrado(res);
    res.status(204).send();
  } catch (error) {
    if (error.name === 'CastError') return noEncontrado(res);
    next(error);
  }
};
