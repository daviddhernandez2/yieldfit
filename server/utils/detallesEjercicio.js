// Los detalles del ejercicio del bloque 13 que el usuario puede editar: músculos, convención de
// carga, marca y perfil de resistencia. Lo usan crear y editar (controllers/exerciseController.js);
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
// La marca sí se borra al vaciarla: ninguna migración la rellena, así que no necesita el tercer
// estado. Los valores los valida el schema.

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
};
