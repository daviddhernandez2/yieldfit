// Los detalles del ejercicio del bloque 13 que el usuario puede editar: músculos, convención de
// carga, marca, perfil de resistencia, notas y "Ocultar ficha". Lo usan crear y editar (controllers/exerciseController.js);
// está aquí, y no dentro del controlador, para poder probarlo sin base de datos.
//
// Tres estados para músculos y perfil (DECISIONS 0072):
//   - campo ausente: nunca se rellenó. Es lo único que rellenan las migraciones
//     (migrar:musculos, migrar:perfiles).
//   - `musculos: []` o `perfilResistencia: null`: el usuario lo quitó a propósito ("sin detallar",
//     "sin clasificar"). Ninguna migración lo toca.
//   - un valor: el que sea.
// Por eso al quitar NUNCA se borra el campo (nada de `|| undefined` ni `$unset`): se volvería
// "nunca se rellenó" y una migración lo pisaría. La prueba (detallesEjercicio.test.js) lo vigila.
//
// Que un campo "venga" en la petición se decide con Object.hasOwn, no con su valor: `false` en
// cargaPorLado es un valor, y '' o null en el perfil es "quitarlo", no "no tocarlo".
// La marca y la descripción sí se borran al vaciarlas: ninguna migración las rellena, así que no
// necesitan el tercer estado. Los valores los valida el schema.

const viene = (body, campo) => Object.hasOwn(body, campo);
const esVacio = (valor) => valor === null || valor === undefined || valor === '' || (Array.isArray(valor) && valor.length === 0);

export const aplicarDetalles = (exercise, body) => {
  // En Express 5, req.body es undefined si la petición no trae cuerpo.
  const datos = body ?? {};
  if (viene(datos, 'musculos')) exercise.musculos = esVacio(datos.musculos) ? [] : datos.musculos;
  if (viene(datos, 'cargaPorLado')) exercise.cargaPorLado = datos.cargaPorLado;
  if (viene(datos, 'sumaPesoCorporal')) exercise.sumaPesoCorporal = datos.sumaPesoCorporal;
  if (viene(datos, 'marca')) exercise.marca = esVacio(datos.marca) ? undefined : datos.marca;
  if (viene(datos, 'perfilResistencia')) exercise.perfilResistencia = esVacio(datos.perfilResistencia) ? null : datos.perfilResistencia;
  // Notas y "Ocultar ficha" (D12).
  if (viene(datos, 'descripcion')) exercise.descripcion = esVacio(datos.descripcion) ? undefined : datos.descripcion;
  if (viene(datos, 'fichaOculta')) exercise.fichaOculta = datos.fichaOculta;
};

// Las marcas que el usuario ya ha escrito, para el autocompletado (D6). Sin repetir las que solo
// cambian en mayúsculas ("Hammer" y "hammer" serían dos sugerencias para lo mismo): se queda la
// primera. Ordenadas como las ve una persona (sin distinguir mayúsculas ni tildes).
export const marcasParaSugerir = (marcas) => {
  const vistas = new Map();
  for (const marca of marcas) {
    if (typeof marca !== 'string' || !marca.trim()) continue;
    const clave = marca.trim().toLocaleLowerCase('es');
    if (!vistas.has(clave)) vistas.set(clave, marca.trim());
  }
  return [...vistas.values()].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
};
