import mongoose from 'mongoose';
import { MAX_NOMBRE_LUGAR } from '../../compartido/lugares.js';

// Un lugar donde entrena el usuario (bloque 19): "Gimnasio Centro", "Casa", "Hotel"… Solo el
// nombre: sin tipo ni GPS (decidido al planificar). Las sesiones lo referencian con `lugarId`, sin
// copiar el nombre: si se renombra, cambia en todo el historial, y si se quita, sus sesiones se
// quedan sin lugar (lugarController → remove). Como mucho MAX_LUGARES por usuario.
const lugarSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    nombre: {
      type: String,
      required: [true, 'Escribe el nombre del lugar'],
      trim: true,
      maxlength: [MAX_NOMBRE_LUGAR, `El nombre no puede superar los ${MAX_NOMBRE_LUGAR} caracteres`],
    },
  },
  {
    timestamps: true,
  }
);

// Un nombre por usuario, sin distinguir mayúsculas ni acentos ("Casa" y "casa" chocan): la
// colación en español con fuerza 1 compara solo las letras base. Es la garantía de verdad: dos
// altas a la vez con el mismo nombre no pasan las dos. También sirve para listar los del usuario.
lugarSchema.index({ userId: 1, nombre: 1 }, { unique: true, collation: { locale: 'es', strength: 1 } });

// La colección se llama 'lugares': sin el tercer argumento, Mongoose la llamaría 'lugars'.
const Lugar = mongoose.model('Lugar', lugarSchema, 'lugares');

export default Lugar;
