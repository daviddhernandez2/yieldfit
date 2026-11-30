// Por dónde viaja el token de renovación: cookie (web) o cuerpo de la respuesta (app móvil).
// Bloque 12a, DECISIONS 0037 (tokens) y docs/auth.md.
//
// En la web, el token de renovación va en una cookie httpOnly: el JavaScript de la página no puede
// leerla, así que un XSS no puede robarla. Una app nativa no tiene un navegador que guarde cookies
// de forma fiable; guarda el token en el almacenamiento seguro del móvil (Keychain / Keystore) y lo
// manda en el cuerpo. Eso es el "modo móvil".
//
// El modo móvil solo se activa si se cumplen las TRES condiciones (decisión de David):
//   1. El método NO es GET ni HEAD. Son los únicos en los que un navegador puede no mandar
//      Origin (una navegación normal, una imagen…); en POST, PUT, PATCH y DELETE la manda siempre.
//   2. Trae la cabecera X-Cliente: movil.
//   3. NO trae cabecera Origin. El JavaScript de una página no puede quitarla (es una cabecera
//      "prohibida"). Así, una web —incluida una maliciosa— nunca puede pedir que el token vaya en
//      el cuerpo, donde su JavaScript lo leería.
// Las rutas que entregan o leen el token (registro, login, /refresh, /logout y cambiar la
// contraseña) son POST o PUT, así que todas funcionan en modo móvil.
// Si falta cualquiera, es modo web: cookie, como siempre.
//
// Lo demás no cambia con el modo: rotación, gracia, detección de reutilización y revocación viven
// en utils/refreshToken.js, y los límites de intentos van en las rutas.

const CABECERA_CLIENTE = 'x-cliente';

const SIN_ORIGIN_EN_NAVEGADOR = new Set(['GET', 'HEAD']);

export const esModoMovil = (req) =>
  !SIN_ORIGIN_EN_NAVEGADOR.has(String(req.method).toUpperCase()) &&
  String(req.headers?.[CABECERA_CLIENTE] ?? '').toLowerCase() === 'movil' &&
  !req.headers?.origin;

// El token que trae la petición, según el modo. En modo móvil, el del cuerpo (y nunca la cookie,
// aunque la traiga); en modo web, la cookie (y nunca el cuerpo).
export const leerRenovacion = (req, leerCookie) => {
  if (esModoMovil(req)) {
    const token = req.body?.refreshToken;
    return typeof token === 'string' && token ? token : null;
  }
  return leerCookie(req);
};

// Entrega un token nuevo. Modo web: pone la cookie y devuelve {} (nada que añadir al JSON). Modo
// móvil: no pone cookie y devuelve { refreshToken } para añadirlo a la respuesta.
export const entregarRenovacion = (req, res, token, ponerCookie) => {
  if (esModoMovil(req)) return { refreshToken: token };
  ponerCookie(res, token);
  return {};
};

// Retira el token del cliente (sesión caducada, cerrar sesión, borrar la cuenta). Modo web: borra
// la cookie. Modo móvil: no hay nada que borrar en el servidor; la app olvida su copia.
export const retirarRenovacion = (req, res, quitarCookie) => {
  if (!esModoMovil(req)) quitarCookie(res);
};
