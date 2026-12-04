import mongoose from 'mongoose';
import PesoCorporal from '../models/PesoCorporal.js';
import Session from '../models/Session.js';
import User from '../models/User.js';
import { pesoEnFecha } from '../../compartido/pesoCorporal.js';
import { mejor1RMDeEjercicio } from '../../compartido/unaRM.js';
import { recalcularRecords } from './records.js';

// User.peso es una copia del último registro de peso (bloque 13, D4), como record1RM lo es de las
// sesiones: se puede reconstruir siempre desde PesoCorporal y solo la escribe el servidor. Se llama
// después de crear, cambiar o borrar un registro. Sin registros, se quita el campo.
export const actualizarCopiaPeso = async (userId, session) => {
  const ultimo = await PesoCorporal.findOne({ userId }, { kg: 1 }, { session }).sort({ fecha: -1 });
  const cambio = ultimo ? { $set: { peso: ultimo.kg } } : { $unset: { peso: 1 } };
  await User.updateOne({ _id: userId }, cambio, { session });
};

// Todos los registros de un usuario, del más antiguo al más reciente (lo que espera pesoEnFecha).
// Son pocos y pequeños (uno al día como mucho), así que se leen enteros.
export const registrosDePeso = (userId, session) =>
  PesoCorporal.find({ userId }, { _id: 0, fecha: 1, kg: 1 }, { session }).sort({ fecha: 1 }).lean();

// El peso corporal (kg) que corresponde a una fecha, o null si el usuario no tiene registros. Lo
// usa el guardado de una sesión: dos consultas cortas con el índice { userId, fecha } en vez de
// leer todos los registros. Misma regla que pesoEnFecha: el último en esa fecha o antes y, si no
// hay, el primero.
export const pesoCorporalEn = async (userId, fecha, session) => {
  const anterior = await PesoCorporal.findOne({ userId, fecha: { $lte: fecha } }, { kg: 1 }, { session }).sort({ fecha: -1 });
  if (anterior) return anterior.kg;
  const primero = await PesoCorporal.findOne({ userId }, { kg: 1 }, { session }).sort({ fecha: 1 });
  return primero?.kg ?? null;
};

// Qué sesiones cambian de 1RM con estos registros de peso. Pura (sin base de datos), con pruebas.
//   sesiones: [{ _id, fecha, ejercicios: [{ exerciseId, trackingSnapshot, sumaPesoCorporalSnapshot, sets, mejor1RM }] }]
//   registros: los del usuario, de más antiguo a más reciente.
// Devuelve { cambios: [{ _id, set: { 'ejercicios.1.mejor1RM': 105 } }], exerciseIds: Set }: solo
// las sesiones cuyo 1RM cambia, y los ejercicios a los que hay que recalcular los récords.
export const cambios1RMPorPeso = (sesiones, registros) => {
  const cambios = [];
  const exerciseIds = new Set();
  for (const s of sesiones) {
    const kg = pesoEnFecha(registros, s.fecha)?.kg ?? null;
    const set = {};
    s.ejercicios.forEach((ej, i) => {
      if (!ej.sumaPesoCorporalSnapshot) return;
      const nuevo = mejor1RMDeEjercicio(ej, kg);
      if (nuevo === (ej.mejor1RM ?? null)) return;
      set[`ejercicios.${i}.mejor1RM`] = nuevo;
      exerciseIds.add(String(ej.exerciseId));
    });
    if (Object.keys(set).length) cambios.push({ _id: s._id, set });
  }
  return { cambios, exerciseIds };
};

// Tras crear, cambiar o borrar el registro de peso del día `fecha`, recalcula el 1RM de las
// sesiones a las que les cambia el peso corporal, y los récords de esos ejercicios (D4).
//
// Qué sesiones: las que usaban ese registro o pasan a usarlo, es decir, desde `fecha` hasta el
// registro siguiente. Si no hay ninguno anterior, también todas las de antes, porque usan el primer
// registro (aproximado). Solo se miran las sesiones con algún ejercicio que suma el peso corporal.
// Coste: lee, con sus series, las sesiones de ese tramo que tienen alguno de esos ejercicios, con el
// índice { userId, fecha }; con un registro a la semana, una o dos sesiones. El caso caro, cambiar
// el primer registro, recorre todo lo anterior, y es raro.
//
// `session` es la transacción: el registro de peso y el recálculo van juntos.
export const recalcular1RMPorPeso = async ({ userId, fecha, session }) => {
  const registros = await registrosDePeso(userId, session);
  const hayAnterior = registros.some((r) => r.fecha < fecha);
  const siguiente = registros.find((r) => r.fecha > fecha);

  const tramo = {};
  if (hayAnterior) tramo.$gte = fecha;
  if (siguiente) tramo.$lt = siguiente.fecha;
  const filtro = { userId, 'ejercicios.sumaPesoCorporalSnapshot': true };
  if (Object.keys(tramo).length) filtro.fecha = tramo;

  const sesiones = await Session.find(filtro, {
    fecha: 1,
    'ejercicios.exerciseId': 1,
    'ejercicios.trackingSnapshot': 1,
    'ejercicios.sumaPesoCorporalSnapshot': 1,
    'ejercicios.sets': 1,
    'ejercicios.mejor1RM': 1,
  }, { session }).lean();

  const { cambios, exerciseIds } = cambios1RMPorPeso(sesiones, registros);
  if (cambios.length) {
    await Session.bulkWrite(
      cambios.map(({ _id, set }) => ({ updateOne: { filter: { _id, userId }, update: { $set: set } } })),
      { session }
    );
    await recalcularRecords({ db: mongoose.connection.db, userId, exerciseIds: [...exerciseIds], session });
  }
  return { sesionesCambiadas: cambios.length };
};
