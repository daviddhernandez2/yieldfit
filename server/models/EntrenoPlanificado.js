import mongoose from 'mongoose';
import { MAX_NOTA_PLAN } from '../../compartido/planificador.js';

// Un entrenamiento planificado (bloque 8c): qué rutina toca qué día. Una colección aparte, como el
// peso corporal: con años de planes, un array en User o en Workout crecería sin límite.
//
// "Repetir cada semana durante N semanas" crea N documentos normales, sin nada que los una
// (decisión de David): así cada uno se mueve o se quita por separado, sin reglas de repetición
// con excepciones. Si está hecho o no, no se guarda: se deduce de las sesiones de ese día
// (compartido/planificador.js → estadoPlan), así que borrar o importar sesiones no lo descuadra.
const entrenoPlanificadoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // El día, a las 00:00 UTC (compartido/pesoCorporal.js → diaUTC). Es un día del calendario del
    // usuario, no un instante: la API lo recibe y lo devuelve como 'AAAA-MM-DD'.
    fecha: {
      type: Date,
      required: true,
    },
    // La rutina. Si se borra, se borran sus planes (workoutController → remove).
    workoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workout',
      required: true,
    },
    nota: {
      type: String,
      trim: true,
      maxlength: [MAX_NOTA_PLAN, `La nota no puede superar los ${MAX_NOTA_PLAN} caracteres`],
    },
  },
  {
    timestamps: true,
  }
);

// Todas las consultas: los planes de un usuario en un rango de días (el mes o el año del
// calendario) o desde hoy (Próximos). No es único: se puede planificar más de una rutina un día.
entrenoPlanificadoSchema.index({ userId: 1, fecha: 1 });

const EntrenoPlanificado = mongoose.model('EntrenoPlanificado', entrenoPlanificadoSchema);

export default EntrenoPlanificado;
