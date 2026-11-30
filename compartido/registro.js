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
