import mongoose from 'mongoose';
import { LIMITES_PESO } from '../../compartido/pesoCorporal.js';

// Registro de peso corporal (bloque 13, D4). Una colección aparte y no un array en User: con años
// de registros, el array crecería sin límite dentro del documento que se lee en cada petición.
// User.peso es una copia del último registro (utils/pesoCorporal.js).
const pesoCorporalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // El día del registro, a las 00:00 UTC (compartido/pesoCorporal.js → diaUTC, que explica por
    // qué UTC y no la zona del usuario).
    fecha: {
      type: Date,
      required: true,
    },
    kg: {
      type: Number,
      required: [true, 'El peso es obligatorio'],
      min: [LIMITES_PESO.min, `El peso debe ser al menos ${LIMITES_PESO.min} kg`],
      max: [LIMITES_PESO.max, `El peso no puede superar los ${LIMITES_PESO.max} kg`],
    },
  },
  {
    timestamps: true,
  }
);

// Un registro por día: volver a registrar el mismo día lo sustituye (el controlador hace upsert).
// También sirve para todas las consultas: los de un usuario por fecha, en los dos sentidos.
pesoCorporalSchema.index({ userId: 1, fecha: 1 }, { unique: true });

const PesoCorporal = mongoose.model('PesoCorporal', pesoCorporalSchema);

export default PesoCorporal;
