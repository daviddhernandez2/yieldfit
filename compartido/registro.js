// Crear cuenta (bloque 12): lo común al registro de la web (pages/Register) y de la app móvil
// (mobile/app/registro.jsx). Antes estaba dentro de la página de la web, y el enum del género,
// copiado a mano en la web y en el modelo User ("si se amplía, hay que sincronizar"); ahora el
// modelo lo lee de aquí. Pruebas en registro.test.js.

// Todos los valores que acepta el modelo User. "prefiero-no-decirlo" existe en la base pero no se
// ofrece en el formulario (dejarlo vacío significa lo mismo).
export const VALORES_GENERO = ['masculino', 'femenino', 'otro', 'prefiero-no-decirlo'];

// Lo que se ofrece en el formulario.
export const OPCIONES_GENERO = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'otro', label: 'Otro' },
];

export const FORMULARIO_REGISTRO_VACIO = {
  email: '',
  password: '',
  passwordConfirm: '',
  nombreCompleto: '',
  fechaNacimiento: '',
  peso: '',
  altura: '',
  genero: '',
};

// El botón se habilita solo con los obligatorios rellenos: evita peticiones que sabemos que fallan.
export const obligatoriosRellenos = (f) => Boolean(f.email && f.password && f.passwordConfirm && f.nombreCompleto && f.fechaNacimiento);

// Validación mínima antes de enviar: solo lo que el servidor no puede saber (que las dos
// contraseñas coinciden). El resto lo valida el modelo y llega su mensaje. null si está bien.
export const validarRegistro = (f) => (f.password !== f.passwordConfirm ? 'Las contraseñas no coinciden.' : null);

// Lo que se envía a POST /api/auth/register: los opcionales vacíos no se envían (Mongoose trata
// distinto '' y undefined), y peso y altura como números (con coma o punto).
export const construirRegistro = (f) => {
  const numero = (v) => Number(String(v).replace(',', '.'));
  return {
    email: f.email.trim(),
    password: f.password,
    nombreCompleto: f.nombreCompleto,
    fechaNacimiento: f.fechaNacimiento,
    ...(f.peso && { peso: numero(f.peso) }),
    ...(f.altura && { altura: numero(f.altura) }),
    ...(f.genero && { genero: f.genero }),
  };
};

// Cambiar la contraseña en Perfil (bloque 11b; en compartido/ desde el 12c, para la app): las
// mismas comprobaciones que el servidor, para avisar sin esperar a la red (el servidor las repite:
// quien decide es él). Devuelve el error o null.
export const CONTRASENA_MINIMO = 8; // el mismo mínimo que el modelo User
export const errorCambioContrasena = ({ actual, nueva, repetida }) => {
  if (!actual || !nueva) return 'Escribe la contraseña actual y la nueva.';
  if (nueva.length < CONTRASENA_MINIMO) return `La contraseña nueva necesita al menos ${CONTRASENA_MINIMO} caracteres.`;
  if (nueva !== repetida) return 'Las dos contraseñas nuevas no coinciden.';
  if (nueva === actual) return 'La contraseña nueva tiene que ser distinta de la actual.';
  return null;
};
