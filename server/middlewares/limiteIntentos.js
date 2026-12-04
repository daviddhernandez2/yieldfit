import { rateLimit } from 'express-rate-limit';

// Límite de intentos en el login y el registro (bloque 11, DECISIONS.md 0035).
// Sin límite, cualquiera podía probar contraseñas contra una cuenta sin parar.
//
// Los contadores viven en la memoria del servidor: un reinicio de Render los pone a cero.
// Con una sola instancia es suficiente; con varias habría que llevarlos a una base
// compartida (p. ej. Redis).

const QUINCE_MINUTOS = 15 * 60 * 1000;
const UNA_HORA = 60 * 60 * 1000;

// Respuesta común: 429 con el mismo formato de error que el resto de la API y los minutos
// que faltan, que el formulario muestra tal cual.
const responder = (req, res, next, opciones) => {
  const minutos = Math.ceil((req.rateLimit.resetTime - Date.now()) / 60000);
  res.status(opciones.statusCode).json({
    error: 'Too Many Requests',
    message: `${opciones.message} Vuelve a intentarlo en ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`,
  });
};

// Login: 5 intentos FALLIDOS cada 15 minutos por IP y email. Los correctos no cuentan
// (skipSuccessfulRequests), así que un usuario que se equivoca una vez no se bloquea.
// La clave junta IP y email: frena a quien prueba contraseñas desde una conexión, sin que
// esa persona pueda bloquear con sus fallos a otros usuarios que entran desde otra IP.
// Límite conocido: un ataque repartido entre muchas IP no se frena así (haría falta un
// bloqueo por cuenta, con su propio riesgo de que un tercero bloquee la tuya).
export const limiteLogin = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${req.ip}|${String(req.body?.email ?? '').toLowerCase().trim()}`,
  message: 'Demasiados intentos de inicio de sesión.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Registro: 5 cuentas por hora y por IP. Frena la creación masiva de cuentas (cada una
// clona 59 ejercicios en la base) sin molestar a una persona que se registra.
export const limiteRegistro = rateLimit({
  windowMs: UNA_HORA,
  limit: 5,
  message: 'Demasiados registros desde esta conexión.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Reportes de fallos (bloque 11b): 5 por hora y por USUARIO, no por IP (va después de
// requireAuth). Suficiente para contar varios fallos seguidos; frena a quien quiera llenar
// la bandeja. Los envíos rechazados por datos no válidos (400) no cuentan.
export const limiteReportes = rateLimit({
  windowMs: UNA_HORA,
  limit: 5,
  skipFailedRequests: true,
  keyGenerator: (req) => String(req.user._id),
  message: 'Has enviado muchos reportes seguidos.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Rutas que vuelven a pedir la contraseña con la sesión ya abierta (bloque 11b): borrar la
// cuenta y cambiar la contraseña. Sin límite, quien encontrara una sesión abierta podría
// probar contraseñas aquí sin parar. 5 fallos cada 15 minutos por usuario, como el login; un
// acierto no cuenta. El contador es COMPARTIDO entre las dos rutas: las dos adivinan la misma
// contraseña, así que no deben sumar 5 + 5 intentos.
export const limiteConfirmarContrasena = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.user._id),
  message: 'Demasiados intentos con una contraseña incorrecta.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Pedir un enlace de recuperación (bloque 11b). Dos límites encadenados:
//   - por EMAIL, 3 por hora: que nadie pueda llenar de emails el buzón de otra persona
//     pidiendo enlaces con su dirección (y protege el cupo de 100 envíos al día de Resend);
//   - por IP, 5 por hora: que nadie recorra emails desde una conexión.
// Cuentan todas las peticiones, exista o no la cuenta: si solo contaran las de cuentas que
// existen, el 429 revelaría cuáles existen.
const emailDelCuerpo = (req) => String(req.body?.email ?? '').toLowerCase().trim();

export const limiteRecuperacionEmail = rateLimit({
  windowMs: UNA_HORA,
  limit: 3,
  keyGenerator: (req) => `email|${emailDelCuerpo(req)}`,
  message: 'Ya has pedido varios enlaces para este email.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

export const limiteRecuperacionIp = rateLimit({
  windowMs: UNA_HORA,
  limit: 5,
  message: 'Demasiadas peticiones de recuperación desde esta conexión.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Poner la contraseña nueva con el enlace: 10 cada 15 minutos por IP. El token no se puede
// adivinar (256 bits), pero así ni siquiera se puede intentar a gran escala.
export const limiteRestablecer = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: 10,
  message: 'Demasiados intentos.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Importar desde Strong (bloque 7b): 10 vistas previas por hora y por USUARIO (va después de
// requireAuth). Cada una lee un CSV de hasta 5 MB: es el trabajo más caro de la API para el
// servidor, y una persona que importa su historial necesita una o dos. Cuentan también las que
// fallan (un CSV roto de 5 MB cuesta lo mismo de leer).
export const limiteVistaPreviaImportar = rateLimit({
  windowMs: UNA_HORA,
  limit: 10,
  keyGenerator: (req) => String(req.user._id),
  message: 'Has pedido muchas vistas previas de la importación seguidas.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Importar de verdad (bloque 7b): 5 por hora y por usuario, con su propio contador. Es la
// operación más cara de la API (lee el CSV otra vez y escribe miles de documentos en una
// transacción). Una persona importa una vez y, como mucho, deshace y repite: 5 deja margen para
// equivocarse dos veces. Cuentan también las que fallan, por lo mismo que la vista previa.
export const limiteImportar = rateLimit({
  windowMs: UNA_HORA,
  limit: 5,
  keyGenerator: (req) => String(req.user._id),
  message: 'Has hecho muchas importaciones seguidas.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Deshacer una importación (bloque 7b): 10 por hora y por usuario, con su propio contador. Borra
// las sesiones del lote y recalcula los récords de sus ejercicios: menos que importar (no lee el
// CSV ni crea nada), pero el recálculo lee todo el historial de esos ejercicios.
export const limiteDeshacerImportacion = rateLimit({
  windowMs: UNA_HORA,
  limit: 10,
  keyGenerator: (req) => String(req.user._id),
  message: 'Has deshecho muchas importaciones seguidas.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

// Renovar la sesión (bloque 12a): 60 por minuto y por IP, igual en la web y en la app (el límite va
// en la ruta, no en el modo). Adivinar un token es imposible (256 bits), así que esto no protege
// las cuentas: protege la base. Cada /refresh con un token inventado hace una consulta, y sin
// límite se podría saturar Atlas mandándolos sin parar. 60 por minuto sobra para un uso normal
// (la web renueva al abrir y cada 15 minutos; varias pestañas o una red compartida no llegan).
// Cuentan también las que fallan, que son justo las que se quieren frenar.
const UN_MINUTO = 60 * 1000;
export const LIMITE_RENOVAR = 60;
export const limiteRenovar = rateLimit({
  windowMs: UN_MINUTO,
  limit: LIMITE_RENOVAR,
  message: 'Demasiadas renovaciones de sesión desde esta conexión.',
  handler: responder,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
