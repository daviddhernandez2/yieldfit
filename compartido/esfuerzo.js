// Esfuerzo por serie (bloque 5c, DECISIONS 0056): el RPE y la preferencia de cómo verlo. Es la
// única fuente de verdad (en compartido/ desde el bloque 12, antes en server/utils): el modelo Session
// valida con esRpeValido, y la web y la app reciben el rango y las opciones con
// GET /api/exercises/opciones (no los copian a mano).
//
// Solo se guarda el RPE (Rate of Perceived Exertion: de 1 a 10, cuánto costó la serie). El RIR
// (Reps In Reserve: repeticiones que quedaban) es 10 − RPE y se calcula al mostrarlo: así no hay
// dos datos que puedan contradecirse.

// Escala completa, de 1 a 10 (decisión de David; al principio era de 6 a 10, la zona habitual en
// powerlifting). Cambiarla aquí basta: el cliente pinta los valores con este rango.
export const RPE = { min: 1, max: 10, paso: 0.5 };

// ¿Es un RPE permitido? De 1 a 10 en pasos de 0,5. Vacío (undefined o null) también vale: el
// esfuerzo es opcional en cada serie.
export const esRpeValido = (valor) => {
  if (valor === undefined || valor === null) return true;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return false;
  if (valor < RPE.min || valor > RPE.max) return false;
  // En pasos de 0,5: el doble del valor tiene que ser un número entero.
  return Number.isInteger(valor / RPE.paso);
};

// Cómo ve cada usuario el esfuerzo (Perfil). "no": no aparece en ningún sitio, aunque haya datos.
export const OPCIONES_ESFUERZO = [
  { value: 'no', label: 'No mostrar' },
  { value: 'rpe', label: 'RPE' },
  { value: 'rir', label: 'RIR' },
];
export const VALORES_ESFUERZO = OPCIONES_ESFUERZO.map((o) => o.value);
export const ESFUERZO_POR_DEFECTO = 'no';

// ---------------------------------------------------------------------------
// Conversión y formato para mostrarlo (antes en client/src/utils/esfuerzo.js). La web y la app
// siguen recibiendo el rango y las opciones con GET /api/exercises/opciones, como hasta ahora.
//
// Se guarda siempre el RPE. El RIR (repeticiones que quedaban) es 10 − RPE y solo se muestra.
// `modo` es la preferencia del usuario: 'no' (no mostrar), 'rpe' o 'rir'.

// Los dos se miden sobre 10: con RPE 10 no quedaba ninguna repetición (RIR 0).
const ESCALA = 10;

export const rpeARir = (rpe) => ESCALA - rpe;

// ¿Se muestra el esfuerzo? Con "no mostrar", en ningún sitio, aunque la serie lo tenga.
export const seMuestra = (modo) => modo === 'rpe' || modo === 'rir';

// El número que se ve para un RPE guardado, según el modo: 8,5 en RPE es 1,5 en RIR.
// Con coma decimal, como el resto de la app. Sin RPE, null.
export const valorEsfuerzo = (rpe, modo) => {
  if (rpe === undefined || rpe === null || !seMuestra(modo)) return null;
  const numero = modo === 'rir' ? rpeARir(rpe) : rpe;
  return numero.toLocaleString('es-ES', { maximumFractionDigits: 1 });
};

// "RPE 8,5" / "RIR 1,5". Sin RPE o con "no mostrar", cadena vacía.
export const formatEsfuerzo = (rpe, modo) => {
  const valor = valorEsfuerzo(rpe, modo);
  return valor === null ? '' : `${modo.toUpperCase()} ${valor}`;
};

// Los valores que se pueden elegir, a partir del rango del servidor ({ min, max, paso }), en el
// orden en que se ven: RPE de menos a más esfuerzo (6 … 10); RIR de más a menos repeticiones
// que quedaban (4 … 0), que es el mismo orden de esfuerzo. Cada uno: { rpe, etiqueta }.
export const valoresEsfuerzo = (rango, modo) => {
  const valores = [];
  // Se cuenta en pasos enteros para no acumular errores de coma flotante (6 + 0,5 + 0,5…).
  const pasos = Math.round((rango.max - rango.min) / rango.paso);
  for (let i = 0; i <= pasos; i++) {
    const rpe = rango.min + i * rango.paso;
    valores.push({ rpe, etiqueta: valorEsfuerzo(rpe, modo) });
  }
  return valores;
};
