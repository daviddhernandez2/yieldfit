import mongoose from 'mongoose';
import { PICTOGRAMA_POR_PRESET } from '../../compartido/pictogramas.js';
import { FACTORES, errorMusculos } from '../../compartido/musculos.js';
import { EJEMPLOS_PERFIL } from '../data/exercisePresets.js';
import { LARGO_DESCRIPCION, LARGO_MARCA } from '../../compartido/ejercicios.js';

// Valores permitidos de grupoMuscular y tipo, con el texto que ve el usuario.
// Son la ÚNICA fuente de verdad: el schema los usa como enum y el cliente los recibe
// de GET /api/exercises/opciones (DECISIONS.md, 0024). El cliente no tiene copias.
//   - value: lo que se guarda en la base. No se cambia nunca: hay documentos que lo usan.
//   - label: lo que se muestra. Se puede cambiar sin migrar nada (p. ej. tildes).
//   - disponible: false → la app lo muestra como "Próximamente" y no deja elegirlo
//     (DECISIONS.md, 0030). Sin el campo, está disponible.
// Un valor nuevo solo exige desplegar el servidor: el cliente lo mostrará solo.
export const OPCIONES_GRUPO_MUSCULAR = [
  { value: 'Pecho', label: 'Pecho' },
  { value: 'Espalda', label: 'Espalda' },
  { value: 'Hombros', label: 'Hombros' },
  { value: 'Brazos', label: 'Brazos' },
  { value: 'Piernas', label: 'Piernas' },
  { value: 'Core', label: 'Core' },
  { value: 'Cardio', label: 'Cardio' },
];

export const OPCIONES_TIPO = [
  { value: 'Peso corporal', label: 'Peso corporal' },
  { value: 'Pesas libres', label: 'Pesas libres' },
  { value: 'Maquinas', label: 'Máquinas' },
  // Máquinas que se cargan con discos (p. ej. Hammer Strength), no con placas. Bloque 2.
  { value: 'Maquinas de discos', label: 'Máquinas de discos' },
  { value: 'Poleas', label: 'Poleas' },
  // Bloqueado hasta el bloque 6b: la sesión activa aún no sabe registrar tiempo y distancia.
  // Para desbloquearlo, basta con quitar `disponible: false`.
  { value: 'Cardio', label: 'Cardio', disponible: false },
];

// Músculos que puede trabajar un ejercicio (bloque 13, D2): 16, el nivel de detalle al que existen
// las referencias de volumen (ir más fino, como la cabeza larga del tríceps, no tiene datos detrás y
// complica la edición en el móvil). Mismo patrón que los grupos: value fijo, label editable. `zona`
// agrupa la lista en el formulario y, desde el 13g, el volumen por grupo grande (radar y tabla): los
// 6 grupos, que no se guardan en ningún documento. No sustituye a grupoMuscular, que usan los pictogramas,
// los filtros, el emparejamiento de Strong y los snapshots.
export const OPCIONES_MUSCULO = [
  { value: 'pecho', label: 'Pecho', zona: 'Pecho' },
  { value: 'dorsal', label: 'Dorsal', zona: 'Espalda' },
  { value: 'espalda-alta', label: 'Espalda alta (trapecio y romboides)', zona: 'Espalda' },
  { value: 'erectores', label: 'Erectores (lumbar)', zona: 'Espalda' },
  { value: 'deltoides-anterior', label: 'Deltoides anterior', zona: 'Hombros' },
  { value: 'deltoides-lateral', label: 'Deltoides lateral', zona: 'Hombros' },
  { value: 'deltoides-posterior', label: 'Deltoides posterior', zona: 'Hombros' },
  { value: 'biceps', label: 'Bíceps', zona: 'Brazos' },
  { value: 'triceps', label: 'Tríceps', zona: 'Brazos' },
  { value: 'antebrazo', label: 'Antebrazo', zona: 'Brazos' },
  { value: 'cuadriceps', label: 'Cuádriceps', zona: 'Piernas' },
  { value: 'isquios', label: 'Isquiotibiales', zona: 'Piernas' },
  { value: 'gluteo', label: 'Glúteo', zona: 'Piernas' },
  { value: 'aductores', label: 'Aductores', zona: 'Piernas' },
  // Etiqueta "Pantorrilla" desde el 2026-12-07: incluye el sóleo. El valor no cambia (hay datos).
  { value: 'gemelos', label: 'Pantorrilla (gemelos y sóleo)', zona: 'Piernas' },
  { value: 'abdomen', label: 'Abdomen', zona: 'Core' },
];
export const MUSCULOS = OPCIONES_MUSCULO.map((o) => o.value);

// Perfil de resistencia (bloque 13, D11): con qué longitud del músculo primario la carga hace más
// palanca. Opcional: sin el campo, el ejercicio queda sin clasificar.
// Desde el 2026-12-07 los valores dicen la longitud del músculo y no "ascendente/descendente/
// campana/plano": en la literatura esas palabras describen la curva de FUERZA, y con ese sentido
// salían al revés (la sentadilla es "ascendente" como curva de fuerza y aquí era "descendente").
// Se cambió sin migrar: nadie tenía el campo (comprobado en producción, solo lectura).
// No es la longitud a la que trabaja el músculo: la extensión de tríceps sobre la cabeza tiene la
// palanca máxima a mitad del recorrido (medio), aunque la cabeza larga trabaja estirada todo el rato.
// Los ejemplos entre paréntesis salen de la lista de los presets (EJEMPLOS_PERFIL), no se escriben
// aquí: así no pueden contradecirla.
const ejemplos = (perfil) => EJEMPLOS_PERFIL[perfil].join(', ');
export const OPCIONES_PERFIL_RESISTENCIA = [
  { value: 'alargado', label: 'Más duro con el músculo estirado', ayuda: `La carga pesa más al inicio, con el músculo alargado (${ejemplos('alargado')})` },
  { value: 'medio', label: 'Más duro a mitad del recorrido', ayuda: `La carga pesa más en el centro (${ejemplos('medio')})` },
  { value: 'acortado', label: 'Más duro con el músculo contraído', ayuda: `La carga pesa más al final, con el músculo acortado (${ejemplos('acortado')})` },
  { value: 'constante', label: 'Parecido en todo el recorrido', ayuda: `Poleas y máquinas con leva (${ejemplos('constante')})` },
];

// ¿Se puede elegir este tipo al crear un ejercicio o al cambiarle el tipo? Un valor que no
// está en la lista devuelve true: lo rechazará el enum del schema con su propio mensaje.
export const tipoDisponible = (tipo) =>
  OPCIONES_TIPO.find((opcion) => opcion.value === tipo)?.disponible !== false;

const GRUPOS_MUSCULARES = OPCIONES_GRUPO_MUSCULAR.map((o) => o.value);
const TIPOS = OPCIONES_TIPO.map((o) => o.value);

const TRACKINGS = ['1RM', 'tiempo_distancia'];

// Un músculo del mapa del ejercicio: primario (factor 1) o secundario (0,5).
const musculoSchema = new mongoose.Schema(
  {
    musculo: { type: String, required: true, enum: { values: MUSCULOS, message: 'Músculo no válido' } },
    factor: { type: Number, required: true, enum: { values: FACTORES, message: 'El factor es 1 (primario) o 0,5 (secundario)' } },
  },
  { _id: false }
);

const exerciseSchema = new mongoose.Schema(
  {
    // Referencia al usuario dueño del ejercicio. Indexado porque la query
    // más frecuente del recurso es "dame los ejercicios de este usuario".
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    nombre: {
      type: String,
      required: [true, 'El nombre del ejercicio es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [100, 'El nombre no puede superar los 100 caracteres'],
    },
    grupoMuscular: {
      type: String,
      required: [true, 'El grupo muscular es obligatorio'],
      enum: {
        values: GRUPOS_MUSCULARES,
        message: 'Grupo muscular no válido',
      },
    },
    tipo: {
      type: String,
      required: [true, 'El tipo es obligatorio'],
      enum: {
        values: TIPOS,
        message: 'Tipo no válido',
      },
    },
    // No es required porque se deriva automáticamente del middleware pre('save').
    // Mantenerlo como campo persistido (en lugar de virtual) simplifica las queries
    // del frontend, que pueden filtrar por tracking sin recalcular.
    tracking: {
      type: String,
      enum: {
        values: TRACKINGS,
        message: 'Tracking no válido',
      },
    },
    // Mejor 1RM estimado de todas las sesiones de este ejercicio (bloque 4b). Es una COPIA
    // de lo que dicen las sesiones, guardada para decidir si una sesión nueva es récord sin
    // recorrer el historial. La escribe solo el servidor (utils/records.js): los
    // controladores no la aceptan del cliente. Si alguna vez no cuadra, se reconstruye con
    // `npm run migrar:pr`. No existe hasta la primera sesión con 1RM.
    record1RM: {
      type: Number,
      min: 0,
    },
    // De qué preset viene (bloque 10): solo en los ejercicios clonados al registrarse. Es lo
    // que elige su pictograma, y no el nombre, para que renombrarlo no cambie la figura. Los
    // creados por el usuario (o importados) no lo tienen y muestran la figura de su grupo.
    // Lo escribe solo el servidor (clonado y `npm run migrar:preset`): los controladores no
    // lo aceptan del cliente. El enum son las claves de compartido/pictogramas.js.
    presetId: {
      type: String,
      enum: {
        values: Object.keys(PICTOGRAMA_POR_PRESET),
        message: 'Preset no válido',
      },
    },
    // Mapa de músculos (bloque 13, D2), con las reglas de compartido/musculos.js (al menos 1
    // primario, como mucho 5 músculos). Sin el campo, el ejercicio está "sin detallar" y su volumen cuenta en
    // grupoMuscular; no se adivina nada. Sin snapshot en las sesiones: es una clasificación, y
    // corregirla corrige también el volumen pasado. default undefined: los ejercicios sin mapa
    // no guardan una lista vacía.
    musculos: {
      type: [musculoSchema],
      default: undefined,
      validate: {
        validator: (valor) => errorMusculos(valor) === null,
        message: (props) => errorMusculos(props.value),
      },
    },
    // Convención de carga (bloque 13, D3). cargaPorLado: el peso apuntado es el de una mancuerna
    // o un lado; el tonelaje se multiplica por 2 y el 1RM sigue siendo por lado. sumaPesoCorporal
    // (dominadas, fondos): el peso apuntado es el lastre y la carga real suma el peso corporal de
    // ese día (PesoCorporal). false por defecto; los presets traen el suyo.
    cargaPorLado: { type: Boolean, default: false },
    sumaPesoCorporal: { type: Boolean, default: false },
    // Marca de la máquina (bloque 13, D6), texto libre: el 1RM en una Hammer y en una Technogym no
    // se comparan, así que son dos ejercicios. El formulario solo la ofrece con máquinas y poleas,
    // pero se conserva si cambia el tipo. Sin snapshot: corregir una errata corrige el historial.
    marca: {
      type: String,
      trim: true,
      maxlength: [LARGO_MARCA, `La marca no puede superar los ${LARGO_MARCA} caracteres`],
    },
    // Perfil de resistencia (bloque 13, D11). Opcional: sin el campo, sin clasificar.
    perfilResistencia: {
      type: String,
      enum: {
        values: OPCIONES_PERFIL_RESISTENCIA.map((o) => o.value),
        message: 'Perfil de resistencia no válido',
      },
    },
    // Notas del usuario (bloque 13, D12): "agarre en V", "asiento en el agujero 4". Opcional; es la
    // única descripción de los ejercicios propios e importados. La ficha de los presets NO se guarda
    // aquí: vive en server/data/fichasPresets.js y se añade solo al detalle.
    descripcion: {
      type: String,
      trim: true,
      maxlength: [LARGO_DESCRIPCION, `La descripción no puede superar los ${LARGO_DESCRIPCION} caracteres`],
    },
    // "Ocultar ficha" (D12), a mano. Hace falta además del ocultado automático por cambio de tipo
    // (utils/fichaEjercicio.js) porque otra técnica no siempre cambia el tipo: otro agarre, barra
    // en lugar de mancuernas en un ejercicio que sigue siendo de pesas libres.
    fichaOculta: { type: Boolean, default: false },
  },
  {
    // createdAt y updatedAt gestionados automáticamente por Mongoose.
    timestamps: true,
  }
);

// Regla única para saber cómo se mide un ejercicio. Solo los ejercicios que son
// simultáneamente de grupo Cardio Y tipo Cardio se miden por tiempo/distancia.
// El resto (incluyendo cardio en máquinas usadas como fuerza) se mide por 1RM
// estimado.
// Se exporta porque hay caminos que no pasan por pre('save'): insertMany (el
// clonado de presets) no ejecuta middlewares de documento. Antes esos caminos
// tenían su propia copia de la regla; ahora todos llaman a esta función.
export const derivarTracking = (grupoMuscular, tipo) => {
  if (grupoMuscular === 'Cardio' && tipo === 'Cardio') {
    return 'tiempo_distancia';
  }
  return '1RM';
};

// Recalcula el tracking antes de cada guardado, para que nunca quede
// desalineado si se edita el grupo o el tipo.
exerciseSchema.pre('save', function () {
  this.tracking = derivarTracking(this.grupoMuscular, this.tipo);
});

const Exercise = mongoose.model('Exercise', exerciseSchema);

export default Exercise;