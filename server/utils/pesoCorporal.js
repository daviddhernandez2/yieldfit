import PesoCorporal from '../models/PesoCorporal.js';
import User from '../models/User.js';

// User.peso es una copia del último registro de peso (bloque 13, D4), como record1RM lo es de las
// sesiones: se puede reconstruir siempre desde PesoCorporal y solo la escribe el servidor. Se llama
// después de crear, cambiar o borrar un registro. Sin registros, se quita el campo.
export const actualizarCopiaPeso = async (userId, session) => {
  const ultimo = await PesoCorporal.findOne({ userId }, { kg: 1 }, { session }).sort({ fecha: -1 });
  const cambio = ultimo ? { $set: { peso: ultimo.kg } } : { $unset: { peso: 1 } };
  await User.updateOne({ _id: userId }, cambio, { session });
};
