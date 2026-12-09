import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { ESFUERZO_POR_DEFECTO, VALORES_ESFUERZO } from '../../compartido/esfuerzo.js';
import { PREFERENCIAS_POR_DEFECTO, VALORES_MODO } from '../../compartido/preferencias.js';
import { VALORES_GENERO } from '../../compartido/registro.js';
import { LIMITES_PESO } from '../../compartido/pesoCorporal.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El email no tiene un formato válido'],
    },
    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      minlength: [8, 'La contraseña debe tener al menos 8 caracteres'],
    },
    nombreCompleto: {
      type: String,
      required: [true, 'El nombre completo es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [100, 'El nombre no puede superar los 100 caracteres'],
    },
    fechaNacimiento: {
      type: Date,
      required: [true, 'La fecha de nacimiento es obligatoria'],
    },
    // Desde el bloque 13 (D4), copia del último registro de PesoCorporal: solo la escriben el
    // registro de la cuenta y utils/pesoCorporal.js. El historial está en PesoCorporal.
    peso: {
      type: Number,
      min: [LIMITES_PESO.min, `El peso debe ser al menos ${LIMITES_PESO.min} kg`],
      max: [LIMITES_PESO.max, `El peso no puede superar los ${LIMITES_PESO.max} kg`],
    },
    altura: {
      type: Number,
      min: [100, 'La altura debe ser al menos 100 cm'],
      max: [250, 'La altura no puede superar los 250 cm'],
    },
    genero: {
      type: String,
      enum: {
        values: VALORES_GENERO,
        message: 'Género no válido',
      },
    },
    // Rol (bloque 11b). Ninguna ruta de la API lo acepta: el registro copia solo los campos
    // que conoce, así que nadie puede hacerse admin enviándolo en la petición. Se asigna
    // con `npm run admin` (scripts/asignar-admin.js). Los usuarios anteriores no tienen el
    // campo en la base: Mongoose aplica el valor por defecto al leerlos, sin migración.
    rol: {
      type: String,
      enum: ['usuario', 'admin'],
      default: 'usuario',
    },
    // Último acceso (bloque 11b): al registrarse, iniciar sesión o renovar el token, como
    // mucho una escritura por hora (utils/ultimoAcceso.js). Lo ve el admin en /developer.
    ultimoAcceso: {
      type: Date,
    },
    // Preferencias de la app (bloque 5c). Solo las cambia PUT /api/auth/me/preferencias. Los
    // usuarios anteriores no tienen el campo: Mongoose aplica los valores por defecto al leerlos.
    preferencias: {
      // Cómo ver el esfuerzo por serie: no mostrar, RPE o RIR (compartido/esfuerzo.js).
      esfuerzo: {
        type: String,
        enum: { values: VALORES_ESFUERZO, message: 'Preferencia de esfuerzo no válida' },
        default: ESFUERZO_POR_DEFECTO,
      },
      // Bloque 13 (D7, compartido/preferencias.js). Lo guardado es lo elegido en Pro: el modo Lite
      // no lo cambia, solo decide qué se ve (preferenciasEfectivas), así que al volver a Pro se
      // recupera. Valores por defecto al leer, sin migración.
      modo: {
        type: String,
        enum: { values: VALORES_MODO, message: 'Modo no válido' },
        default: PREFERENCIAS_POR_DEFECTO.modo,
      },
      // Marcar series como calentamiento (D1, 13c).
      tipoSerie: { type: Boolean, default: PREFERENCIAS_POR_DEFECTO.tipoSerie },
      // Ver y editar el perfil de resistencia (D11).
      perfilResistencia: { type: Boolean, default: PREFERENCIAS_POR_DEFECTO.perfilResistencia },
      // Apuntar el lugar de cada sesión y filtrar por él (bloque 19).
      lugar: { type: Boolean, default: PREFERENCIAS_POR_DEFECTO.lugar },
    },
  },
  {
    timestamps: true,
  }
);

// Middleware: hashea la contraseña antes de guardar
// Solo se ejecuta si el campo password ha cambiado (creación o cambio explícito)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método de instancia: compara una contraseña en texto plano con el hash guardado
// Devuelve true si coinciden, false si no
userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Método de instancia: convierte el documento a JSON eliminando datos sensibles
// Se llama automáticamente cuando haces res.json(user)
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.model('User', userSchema);

export default User;