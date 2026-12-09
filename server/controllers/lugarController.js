import mongoose from 'mongoose';
import Lugar from '../models/Lugar.js';
import Session from '../models/Session.js';
import { MAX_LUGARES, errorNombreLugar } from '../../compartido/lugares.js';

// Lugares del entrenamiento (bloque 19). Todas las consultas filtran por el usuario.

const invalido = (res, message) => res.status(400).json({ error: 'Validation Error', message });
const noEncontrado = (res) => res.status(404).json({ error: 'Not Found', message: 'Lugar no encontrado' });
// El índice único (models/Lugar.js) no deja repetir un nombre: lo dice el código 11000 de MongoDB.
const repetido = (res) => res.status(409).json({ error: 'Conflict', message: 'Ya tienes un lugar con ese nombre' });
const esRepetido = (error) => error?.code === 11000;

// La misma colación que el índice: así el orden es el alfabético en español y la consulta usa el
// índice { userId, nombre } para ordenar.
const COLACION = { locale: 'es', strength: 1 };

// GET /api/lugares → { lugares: [{ _id, nombre }] }, por orden alfabético. Como mucho 20.
export const list = async (req, res, next) => {
  try {
    const lugares = await Lugar.find({ userId: req.user._id }, { nombre: 1 }).collation(COLACION).sort({ nombre: 1 }).lean();
    res.status(200).json({ lugares });
  } catch (error) {
    next(error);
  }
};

// POST /api/lugares  { nombre } → 201 { lugar }
export const create = async (req, res, next) => {
  try {
    const { nombre } = req.body ?? {};
    const error = errorNombreLugar(nombre);
    if (error) return invalido(res, error);
    // El límite se mira antes de crear. Dos altas a la vez podrían dejar 21: no rompe nada.
    if ((await Lugar.countDocuments({ userId: req.user._id })) >= MAX_LUGARES) {
      return invalido(res, `Como mucho puedes tener ${MAX_LUGARES} lugares. Quita alguno en Perfil.`);
    }
    const lugar = await Lugar.create({ userId: req.user._id, nombre });
    res.status(201).json({ lugar: { _id: lugar._id, nombre: lugar.nombre } });
  } catch (error) {
    if (esRepetido(error)) return repetido(res);
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// PATCH /api/lugares/:id  { nombre } → { lugar }
// Renombrar. Las sesiones guardan el id, no el nombre: el nuevo se ve en todo el historial.
export const update = async (req, res, next) => {
  try {
    const { nombre } = req.body ?? {};
    const error = errorNombreLugar(nombre);
    if (error) return invalido(res, error);
    const lugar = await Lugar.findOne({ _id: req.params.id, userId: req.user._id });
    if (!lugar) return noEncontrado(res);
    lugar.nombre = nombre;
    await lugar.save();
    res.status(200).json({ lugar: { _id: lugar._id, nombre: lugar.nombre } });
  } catch (error) {
    if (error.name === 'CastError') return noEncontrado(res);
    if (esRepetido(error)) return repetido(res);
    if (error.name === 'ValidationError') return invalido(res, Object.values(error.errors)[0].message);
    next(error);
  }
};

// DELETE /api/lugares/:id → 204
// Quita el lugar y deja sus sesiones sin lugar, todo o nada (decidido al planificar: no se borra
// ninguna sesión). La consulta de las sesiones lleva $type para poder usar el índice parcial
// { userId, lugarId } (models/Session.js), como las del lote de importación.
export const remove = async (req, res, next) => {
  const transaccion = await mongoose.startSession();
  try {
    let encontrado = false;
    await transaccion.withTransaction(async () => {
      const lugar = await Lugar.findOneAndDelete({ _id: req.params.id, userId: req.user._id }, { session: transaccion });
      encontrado = Boolean(lugar);
      if (!lugar) return;
      await Session.updateMany(
        { userId: req.user._id, lugarId: { $eq: lugar._id, $type: 'objectId' } },
        { $unset: { lugarId: 1 } },
        { session: transaccion }
      );
    });
    if (!encontrado) return noEncontrado(res);
    res.status(204).send();
  } catch (error) {
    if (error.name === 'CastError') return noEncontrado(res);
    next(error);
  } finally {
    await transaccion.endSession();
  }
};
