// ¿Se puede usar esta URL de la API? (bloque 12a)
//
// Regla de David: mientras se prueba (variante de desarrollo), SIEMPRE la API de desarrollo de la
// red de casa y NUNCA la de producción, hasta la versión de los probadores. Esta función lo hace
// cumplir: si la variante de desarrollo apunta a algo que no es la red local, la app no arranca y
// lo dice. Y al revés: la variante de producción solo acepta https.
//
// Es una función pura (sin React Native) para poder probarla con node: urlApi.test.js.
//
// Devuelve { ok: true, url } o { ok: false, motivo }.

// Direcciones de red local: 10.x, 172.16–31.x, 192.168.x, *.local y el emulador de Android
// (10.0.2.2, que es 10.x). localhost no sirve en un móvil (es el propio móvil).
const esRedLocal = (host) =>
  /^10\.\d+\.\d+\.\d+$/.test(host) ||
  /^192\.168\.\d+\.\d+$/.test(host) ||
  /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host) ||
  host.endsWith('.local');

export const validarUrlApi = (url, variante) => {
  if (!url) return { ok: false, motivo: 'Falta EXPO_PUBLIC_API_URL: crea mobile/.env a partir de mobile/.env.example.' };
  let u;
  try {
    u = new URL(url);
  } catch {
    return { ok: false, motivo: `EXPO_PUBLIC_API_URL no es una URL: ${url}` };
  }
  if (variante === 'desarrollo') {
    if (!esRedLocal(u.hostname)) {
      return { ok: false, motivo: `En desarrollo la API tiene que ser la de tu red local, no ${u.hostname}.` };
    }
    return { ok: true, url: url.replace(/\/$/, '') };
  }
  if (u.protocol !== 'https:') return { ok: false, motivo: 'En producción la API tiene que ir por https.' };
  return { ok: true, url: url.replace(/\/$/, '') };
};

// La API de producción (bloque 12, TestFlight): fija en el código y no en mobile/.env. Es pública
// (la misma que usa la web), y así una compilación de producción no puede salir apuntando a la API
// de casa por un .env olvidado.
export const URL_API_PRODUCCION = 'https://api.yieldfit.app/api';

// La URL que usa cada variante: la de producción, fija; la de desarrollo, la de mobile/.env.
export const urlDeLaVariante = (variante, urlDelEnv) => (variante === 'produccion' ? URL_API_PRODUCCION : urlDelEnv);

// ¿Qué variante es la app que está corriendo? (bloque 12, compilación 2 de TestFlight)
//
// Lo que pasó en la compilación 1: la variante se leía solo de la configuración que Xcode mete en la
// app al empaquetar (Constants.expoConfig), y Xcode la calculó sin APP_VARIANT: la app de producción
// se creyó de desarrollo y buscó la API de casa. Ahora manda el IDENTIFICADOR NATIVO de la app
// instalada (expo-application), que sale de la carpeta ios/ y no se puede equivocar: si es el de
// producción, es producción aunque la configuración diga otra cosa. La configuración solo decide si
// el identificador no se conoce (no debería pasar en el iPhone).
export const ID_PRODUCCION = 'app.yieldfit.mobile';
export const ID_DESARROLLO = 'app.yieldfit.mobile.dev';

export const varianteDeLaApp = (idNativo, varianteConfig) => {
  if (idNativo === ID_PRODUCCION) return 'produccion';
  if (idNativo === ID_DESARROLLO) return 'desarrollo';
  return varianteConfig === 'produccion' ? 'produccion' : 'desarrollo';
};
