import mongoose from 'mongoose';
import Carpeta from '../models/Carpeta.js';
import Workout from '../models/Workout.js';
import { errorNombreCarpeta } from '../../compartido/carpetas.js';

// Carpetas de rutinas (bloque 16). Todas las consultas filtran por el usuario.

const invalido = (res, message) => res.status(400).json({ error: 'Validation Error', message });
const noEncontrada = (res) => res.status(404).json({ error: 'Not Found', message: 'Carpeta no encontrada' });
// El índice único (models/Carpeta.js) no deja repetir un nombre: lo dice el código 11000 de MongoDB.
const repetida = (res) => res.status(409).json({ error: 'Conflict', message: 'Ya tienes una carpeta con ese nombre' });
const esRepetida = (error) => error?.code === 11000;
const aJson = (c) => ({ _id: c._id, nombre: c.nombre, orden: c.orden });

// GET /api/carpetas → { carpetas: [{ _id, nombre, orden }] }, en su orden.
export const list = async (req, res, next) => {
  try {
    const carpetas = await Carpeta.find({ userId: req.user._id }, { nombre: 1, orden: 1 }).sort({ orden: 1, _id: 1 }).lean();
    res.status(200).json({ carpetas });
  } catch (error) {
    next(error);
  }
};

// POST /api/carpetas  { nombre } → 201 { carpeta }. Va al final de la lista.
export const create = async (req, res, next) => {
  try {
    const { nombre } = req.body ?? {};
    const error = errorNombreCarpeta(nombre);
    if (error) return invalido(res, error);
    // Al final: una más que la última. Dos altas a la vez podrían compartir orden; no rompe nada
    // (la lista desempata por _id) y el siguiente reordenar lo deja limpio.
    const ultima = await Carpeta.findOne({ userId: req.user._id }, { orden: 1 }).sort({ orden: -1 }).lean();
    const carpeta = await Carpeta.create({ userId: req.user._id, nombre, orden: ultima ? ultima.orden + 1 : 0 });
    res.status(201).json({ carpeta: aJson(carpeta) });
  } catch (error) {
    if (esRepetida(error)) return repetida(res);
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// PATCH /api/carpetas/:id  { nombre } → { carpeta }: renombrar.
export const update = async (req, res, next) => {
  try {
    const { nombre } = req.body ?? {};
    const error = errorNombreCarpeta(nombre);
    if (error) return invalido(res, error);
    const carpeta = await Carpeta.findOne({ _id: req.params.id, userId: req.user._id });
    if (!carpeta) return noEncontrada(res);
    carpeta.nombre = nombre;
    await carpeta.save();
    res.status(200).json({ carpeta: aJson(carpeta) });
  } catch (error) {
    if (error.name === 'CastError') return noEncontrada(res);
    if (esRepetida(error)) return repetida(res);
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// PUT /api/carpetas/orden  { ids: [...] } → { carpetas }: el nuevo orden, todas las del usuario.
// Tienen que venir todas y solo las suyas: si otro dispositivo creó o quitó una mientras tanto, 409
// y el cliente vuelve a pedir la lista (mejor que dejar dos con el mismo orden).
export const ordenar = async (req, res, next) => {
  try {
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || ids.some((id) => !mongoose.isValidObjectId(id))) return invalido(res, 'Manda la lista de carpetas en su orden');
    const suyas = await Carpeta.find({ userId: req.user._id }, { _id: 1 }).lean();
    const mismas = new Set(ids.map(String));
    if (mismas.size !== ids.length || suyas.length !== ids.length || suyas.some((c) => !mismas.has(String(c._id)))) {
      return res.status(409).json({ error: 'Conflict', message: 'Tus carpetas han cambiado. Vuelve a intentarlo.' });
    }
    await Carpeta.bulkWrite(ids.map((id, orden) => ({ updateOne: { filter: { _id: id, userId: req.user._id }, update: { $set: { orden } } } })));
    const carpetas = await Carpeta.find({ userId: req.user._id }, { nombre: 1, orden: 1 }).sort({ orden: 1, _id: 1 }).lean();
    res.status(200).json({ carpetas });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/carpetas/:id → 204
// Quita la carpeta y deja sus rutinas sin carpeta, todo o nada: no se borra ninguna rutina.
export const remove = async (req, res, next) => {
  const transaccion = await mongoose.startSession();
  try {
    let encontrada = false;
    await transaccion.withTransaction(async () => {
      const carpeta = await Carpeta.findOneAndDelete({ _id: req.params.id, userId: req.user._id }, { session: transaccion });
      encontrada = Boolean(carpeta);
      if (!carpeta) return;
      await Workout.updateMany({ userId: req.user._id, carpetaId: carpeta._id }, { $unset: { carpetaId: 1 } }, { session: transaccion });
    });
    if (!encontrada) return noEncontrada(res);
    res.status(204).send();
  } catch (error) {
    if (error.name === 'CastError') return noEncontrada(res);
    next(error);
  } finally {
    await transaccion.endSession();
  }
};
