import mongoose from 'mongoose';
import PesoCorporal from '../models/PesoCorporal.js';
import { diaUTC, diaUTCDe } from '../../compartido/pesoCorporal.js';
import { actualizarCopiaPeso, recalcular1RMPorPeso } from '../utils/pesoCorporal.js';

// Como mucho tantos registros por petición: con uno al día son casi 3 años. La gráfica (13e) pide
// un rango con `desde`, así que no debería llegar al límite; si llega, devuelve los más recientes.
const MAX_REGISTROS = 1000;

const noEncontrado = (res) => res.status(404).json({ error: 'Not Found', message: 'Registro no encontrado' });

// GET /api/peso-corporal?desde=AAAA-MM-DD
// Los registros del usuario de más antiguo a más reciente (el orden que necesita pesoEnFecha).
export const list = async (req, res, next) => {
  try {
    const filtro = { userId: req.user._id };
    if (req.query.desde !== undefined) {
      const desde = diaUTC(req.query.desde);
      if (!desde) {
        return res.status(400).json({ error: 'Validation Error', message: 'La fecha "desde" no es válida' });
      }
      filtro.fecha = { $gte: desde };
    }
    // Los más recientes primero para que el límite corte por el lado antiguo, y luego se invierten.
    const registros = await PesoCorporal.find(filtro, { fecha: 1, kg: 1 }).sort({ fecha: -1 }).limit(MAX_REGISTROS).lean();
    res.status(200).json({ registros: registros.reverse() });
  } catch (error) {
    next(error);
  }
};

// POST /api/peso-corporal  { fecha: 'AAAA-MM-DD', kg }
// Registra el peso de un día. Si ese día ya tenía registro, lo sustituye (D4: uno por día), así que
// sirve también para corregirlo. La fecha la manda el cliente porque "hoy" depende de su zona; no
// se aceptan días futuros (con un día de margen: en algunas zonas ya es mañana en UTC).
export const create = async (req, res, next) => {
  try {
    const { fecha: texto, kg } = req.body ?? {};
    const fecha = diaUTC(texto);
    if (!fecha) {
      return res.status(400).json({ error: 'Validation Error', message: 'La fecha no es válida (AAAA-MM-DD)' });
    }
    const manana = diaUTCDe();
    manana.setUTCDate(manana.getUTCDate() + 1);
    if (fecha > manana) {
      return res.status(400).json({ error: 'Validation Error', message: 'No se puede registrar el peso de un día futuro' });
    }
    if (typeof kg !== 'number' || !Number.isFinite(kg)) {
      return res.status(400).json({ error: 'Validation Error', message: 'El peso tiene que ser un número' });
    }

    // El registro, la copia en User.peso y el 1RM de dominadas y fondos, todo o nada.
    // Upsert atómico: dos peticiones a la vez para el mismo día no crean dos registros (y el índice
    // único lo garantiza igualmente). runValidators para que se apliquen los límites del modelo.
    let registro;
    const transaccion = await mongoose.startSession();
    try {
      await transaccion.withTransaction(async () => {
        registro = await PesoCorporal.findOneAndUpdate(
          { userId: req.user._id, fecha },
          { $set: { kg } },
          { upsert: true, new: true, runValidators: true, projection: { fecha: 1, kg: 1 }, session: transaccion }
        );
        await actualizarCopiaPeso(req.user._id, transaccion);
        await recalcular1RMPorPeso({ userId: req.user._id, fecha, session: transaccion });
      });
    } finally {
      await transaccion.endSession();
    }
    res.status(200).json({ registro });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation Error', message: Object.values(error.errors)[0].message });
    }
    next(error);
  }
};

// DELETE /api/peso-corporal/:id
export const remove = async (req, res, next) => {
  try {
    let registro;
    const transaccion = await mongoose.startSession();
    try {
      await transaccion.withTransaction(async () => {
        registro = await PesoCorporal.findOneAndDelete({ _id: req.params.id, userId: req.user._id }, { session: transaccion });
        if (!registro) return;
        await actualizarCopiaPeso(req.user._id, transaccion);
        await recalcular1RMPorPeso({ userId: req.user._id, fecha: registro.fecha, session: transaccion });
      });
    } finally {
      await transaccion.endSession();
    }
    if (!registro) return noEncontrado(res);
    res.status(204).end();
  } catch (error) {
    if (error.name === 'CastError') return noEncontrado(res);
    next(error);
  }
};
