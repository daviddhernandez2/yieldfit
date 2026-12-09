import mongoose from 'mongoose';
import { MAX_NOMBRE_CARPETA } from '../../compartido/carpetas.js';

// Una carpeta de rutinas (bloque 16): "Gimnasio", "Casa", "Viaje"… Un solo nivel, sin subcarpetas.
// Las rutinas la referencian con `carpetaId`; quitarla deja sus rutinas sin carpeta
// (carpetaController → remove). Sin límite de carpetas (decisión de David, como las rutinas).
//   - orden: su posición en la lista de rutinas (0, 1, 2…). Lo pone el servidor al crearla (al
//     final) y al reordenar (PUT /api/carpetas/orden).
const carpetaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    nombre: {
      type: String,
      required: [true, 'Escribe el nombre de la carpeta'],
      trim: true,
      maxlength: [MAX_NOMBRE_CARPETA, `El nombre no puede superar los ${MAX_NOMBRE_CARPETA} caracteres`],
    },
    orden: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Un nombre por usuario, sin distinguir mayúsculas ni acentos, como los lugares (0086): la
// colación en español con fuerza 1. También sirve para listar las del usuario.
carpetaSchema.index({ userId: 1, nombre: 1 }, { unique: true, collation: { locale: 'es', strength: 1 } });

const Carpeta = mongoose.model('Carpeta', carpetaSchema, 'carpetas');

export default Carpeta;
