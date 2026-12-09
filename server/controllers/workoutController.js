import mongoose from 'mongoose';
import Workout from '../models/Workout.js';
import Exercise from '../models/Exercise.js';
import Session from '../models/Session.js';
import EntrenoPlanificado from '../models/EntrenoPlanificado.js';
import Carpeta from '../models/Carpeta.js';
import { nombreCopia } from '../../compartido/carpetas.js';
import { MAX_WIDGETS } from '../data/catalogoWidgets.js';
import { conservarCalentamientos } from '../utils/calentamientosRutina.js';

// Comprueba que todos los exerciseIds existan y pertenezcan al usuario.
// Recibe la lista de objetos {exerciseId, numSeries, ...} del workout.
// Extrae los exerciseId únicos y consulta de una vez con countDocuments.
const verificarOwnershipDeEjercicios = async (ejercicios, userId) => {
  if (!ejercicios || ejercicios.length === 0) {
    return true;
  }

  // Usamos Set para deduplicar: si el usuario repite un ejercicio en la rutina
  // (válido), solo necesitamos verificarlo una vez.
  const exerciseIds = [...new Set(ejercicios.map((e) => String(e.exerciseId)))];

  const count = await Exercise.countDocuments({
    _id: { $in: exerciseIds },
    userId,
  });

  return count === exerciseIds.length;
};

// La carpeta que llega en una petición (bloque 16), como leerLugar en las sesiones:
//   - undefined: no se toca ({ sinCambio: true });
//   - null o '': sin carpeta ({ carpetaId: undefined });
//   - un id de una carpeta del usuario: { carpetaId };
//   - otra cosa: { error }.
const leerCarpeta = async (valor, userId) => {
  if (valor === undefined) return { sinCambio: true };
  if (valor === null || valor === '') return { carpetaId: undefined };
  if (!mongoose.isValidObjectId(valor) || !(await Carpeta.exists({ _id: valor, userId }))) {
    return { error: 'La carpeta indicada no existe o no pertenece al usuario' };
  }
  return { carpetaId: valor };
};
const carpetaNoValida = (res, message) => res.status(400).json({ error: 'Validation Error', message });

// Asigna el campo orden a cada ejercicio según su posición en el array.
// El servidor es la fuente de verdad del orden: ignora lo que envíe el cliente.
const reasignarOrden = (ejercicios) => {
  return ejercicios.map((ej, index) => ({
    ...ej,
    orden: index,
  }));
};

// GET /api/workouts
// Devuelve todas las rutinas del usuario, ordenadas por fecha de creación descendente.
export const list = async (req, res, next) => {
  try {
    const workouts = await Workout.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ workouts });
  } catch (error) {
    next(error);
  }
};

// GET /api/workouts/resumen?ids=a,b
// Lo que necesita el widget Próximo entrenamiento (antes "Empezar rutina", bloque 9d) de la rutina
// del siguiente plan, en una petición: { resumenes: { <id>: { nombre, ejercicios: [{ nombre, numSeries }], ultimaSesion } } }.
//   - ejercicios: con su nombre (la lista normal de rutinas solo trae ids) y en su orden; los que
//     ya no existen no salen;
//   - ultimaSesion: la fecha de la sesión más reciente de esa rutina, o null.
// Las rutinas ajenas o borradas no salen. Como mucho MAX_WIDGETS ids (los que caben en un
// dashboard). La última sesión, una consulta por rutina con el índice { userId, workoutId, fecha }
// (bloque 11d): lee un documento, sin series.
export const resumen = async (req, res, next) => {
  try {
    const ids = [...new Set(String(req.query.ids ?? '').split(',').filter(Boolean))];
    if (ids.length === 0 || ids.length > MAX_WIDGETS || !ids.every((id) => mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `ids tiene que ser una lista de 1 a ${MAX_WIDGETS} ids separados por comas`,
      });
    }
    const rutinas = await Workout.find({ _id: { $in: ids }, userId: req.user._id })
      .populate('ejercicios.exerciseId', 'nombre')
      .lean();
    const ultimas = await Promise.all(
      rutinas.map((r) =>
        Session.findOne({ userId: req.user._id, workoutId: r._id }, { fecha: 1, _id: 0 }).sort({ fecha: -1 }).lean()
      )
    );
    const resumenes = {};
    rutinas.forEach((r, i) => {
      resumenes[r._id] = {
        nombre: r.nombre,
        ejercicios: [...r.ejercicios]
          .sort((a, b) => a.orden - b.orden)
          // populate deja null si el ejercicio ya no existe.
          .filter((ej) => ej.exerciseId)
          .map((ej) => ({ nombre: ej.exerciseId.nombre, numSeries: ej.numSeries })),
        ultimaSesion: ultimas[i]?.fecha ?? null,
      };
    });
    res.status(200).json({ resumenes });
  } catch (error) {
    next(error);
  }
};

// GET /api/workouts/:id
// Devuelve una rutina concreta del usuario. 404 si no existe o es ajena.
export const getOne = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!workout) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }

    res.status(200).json({ workout });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }
    next(error);
  }
};

// POST /api/workouts
// Crea una nueva rutina. Valida ownership de los ejercicios y reasigna el orden.
// El modelo exige al menos 1 ejercicio (validación a nivel de schema).
export const create = async (req, res, next) => {
  try {
    const { nombre, ejercicios = [], icono, carpetaId } = req.body;

    const carpeta = await leerCarpeta(carpetaId, req.user._id);
    if (carpeta.error) return carpetaNoValida(res, carpeta.error);

    const ownershipOk = await verificarOwnershipDeEjercicios(ejercicios, req.user._id);
    if (!ownershipOk) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Alguno de los ejercicios no existe o no pertenece al usuario',
      });
    }

    // Reasignamos orden según el índice. Si el cliente envía orden, se sobrescribe.
    const ejerciciosOrdenados = reasignarOrden(ejercicios);

    const workout = new Workout({
      userId: req.user._id,
      nombre,
      // null o '' = sin icono. Un valor que no está en la lista lo rechaza el enum (400).
      icono: icono || undefined,
      carpetaId: carpeta.carpetaId,
      ejercicios: ejerciciosOrdenados,
    });
    await workout.save();

    res.status(201).json({ workout });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Datos no válidos',
        details: messages,
      });
    }
    next(error);
  }
};

// PUT /api/workouts/:id
// Actualiza una rutina. Si se modifican ejercicios, se revalida ownership y se reasigna orden.
export const update = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!workout) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }

    const { nombre, ejercicios, icono, carpetaId } = req.body;

    const carpeta = await leerCarpeta(carpetaId, req.user._id);
    if (carpeta.error) return carpetaNoValida(res, carpeta.error);

    if (ejercicios !== undefined) {
      const ownershipOk = await verificarOwnershipDeEjercicios(ejercicios, req.user._id);
      if (!ownershipOk) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Alguno de los ejercicios no existe o no pertenece al usuario',
        });
      }
      // Lo que no venga en la petición (los calentamientos en Lite) se queda como estaba.
      workout.ejercicios = reasignarOrden(conservarCalentamientos(ejercicios, workout.ejercicios));
    }

    if (nombre !== undefined) workout.nombre = nombre;
    // Sin el campo en la petición, el icono no cambia; con null o '', se quita.
    if (icono !== undefined) workout.icono = icono || undefined;
    if (!carpeta.sinCambio) workout.carpetaId = carpeta.carpetaId;

    await workout.save();

    res.status(200).json({ workout });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Datos no válidos',
        details: messages,
      });
    }
    next(error);
  }
};

// POST /api/workouts/:id/copia → 201 { workout }
// Duplicar una rutina (bloque 16): la copia entera (icono, carpeta y ejercicios con sus series,
// descansos y calentamientos) como "Torso (copia)", que guarda de qué plantilla viene. Si se duplica
// una copia, apunta a la original: así las variantes de una rutina no forman una cadena. La hace el
// servidor para copiar todo tal cual, sin depender de lo que tenga el cliente.
export const copia = async (req, res, next) => {
  try {
    const original = await Workout.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!original) {
      return res.status(404).json({ error: 'Not Found', message: 'Rutina no encontrada' });
    }
    const workout = await Workout.create({
      userId: req.user._id,
      nombre: nombreCopia(original.nombre),
      icono: original.icono,
      carpetaId: original.carpetaId,
      plantillaId: original.plantillaId ?? original._id,
      // Sin el _id de cada ejercicio: los de la copia son suyos.
      ejercicios: original.ejercicios.map(({ _id, ...ej }) => ej),
    });
    res.status(201).json({ workout });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Not Found', message: 'Rutina no encontrada' });
    }
    next(error);
  }
};

// DELETE /api/workouts/:id
// Borra una rutina del usuario. Las sesiones existentes basadas en ella no se ven
// afectadas porque las sesiones guardan snapshots independientes de la rutina.
export const remove = async (req, res, next) => {
  // Transacción: la rutina y sus entrenamientos planificados (8c), todo o nada: un plan sin rutina
  // no se podría empezar. (Hasta el 8c quitaba también su widget "Empezar rutina"; ahora ese widget
  // es Próximo entrenamiento y no apunta a ninguna rutina.)
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await Workout.deleteOne({ _id: req.params.id, userId: req.user._id }, { session });
      if (result.deletedCount === 0) return;
      await EntrenoPlanificado.deleteMany({ userId: req.user._id, workoutId: req.params.id }, { session });
      // Sus copias (bloque 16) dejan de decir "de …": la plantilla ya no existe.
      await Workout.updateMany({ userId: req.user._id, plantillaId: req.params.id }, { $unset: { plantillaId: 1 } }, { session });
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }

    res.status(204).send();
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Rutina no encontrada',
      });
    }
    next(error);
  } finally {
    await session.endSession();
  }
};