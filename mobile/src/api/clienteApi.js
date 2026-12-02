// Cliente de la API para la app (bloque 12a): lo mismo que client/src/api/client.js en la web,
// pero con el "modo móvil" de la auth (docs/auth.md).
//
// Dos tokens, como en la web:
//   - token de ACCESO (15 minutos): solo en memoria. Va en cada petición (Authorization: Bearer).
//   - token de RENOVACIÓN (30 días): en el almacenamiento seguro del móvil (Keychain en iOS,
//     Keystore en Android), nunca en AsyncStorage ni en un archivo. Sirve para pedir un token de
//     acceso nuevo sin volver a escribir la contraseña. Cada uso lo cambia por otro (rotación).
//
// Las peticiones de auth llevan la cabecera X-Cliente: movil, y el servidor devuelve el token de
// renovación en el cuerpo en vez de en una cookie. Como la app no es un navegador, no manda Origin,
// que es la otra condición del modo móvil.
//
// Es una función que recibe sus piezas (fetch, el almacén y la URL) en vez de importarlas: así se
// prueba con node y piezas falsas (clienteApi.test.js). En la app, crearClienteApi se llama una vez
// con las de verdad (src/api/sesion.js).

const CLAVE_RENOVACION = 'yieldfit.renovacion';
const CABECERAS_MOVIL = { 'Content-Type': 'application/json', 'X-Cliente': 'movil' };

export const crearClienteApi = ({ fetch, almacen, urlBase }) => {
  let tokenAcceso = null;
  // Si dos peticiones reciben 401 a la vez, las dos esperan a la MISMA renovación (no gastan el
  // token de renovación dos veces).
  let renovando = null;

  const post = async (ruta, cuerpo) => {
    const r = await fetch(`${urlBase}${ruta}`, { method: 'POST', headers: CABECERAS_MOVIL, body: JSON.stringify(cuerpo) });
    return { status: r.status, datos: await r.json().catch(() => null) };
  };

  // Guarda lo que devuelve login, registro o /refresh.
  const guardarSesion = async (datos) => {
    tokenAcceso = datos.token;
    await almacen.guardar(CLAVE_RENOVACION, datos.refreshToken);
  };

  const olvidarSesion = async () => {
    tokenAcceso = null;
    await almacen.borrar(CLAVE_RENOVACION);
  };

  // Pide un token de acceso nuevo con el de renovación guardado. Devuelve el usuario o null
  // (no hay sesión, o ha caducado o la han cerrado: hay que volver a iniciar sesión).
  const renovar = () => {
    renovando ??= (async () => {
      try {
        const guardado = await almacen.leer(CLAVE_RENOVACION);
        if (!guardado) return null;
        const r = await post('/auth/refresh', { refreshToken: guardado });
        if (r.status !== 200) {
          // 401: token caducado, revocado o reutilizado. 429 u otro: no se borra (puede ser pasajero).
          if (r.status === 401) await olvidarSesion();
          return null;
        }
        await guardarSesion(r.datos);
        return r.datos.user;
      } finally {
        renovando = null;
      }
    })();
    return renovando;
  };

  // Petición autenticada. Si da 401 (el token de acceso caducó), renueva una vez y repite.
  const pedir = async (ruta, opciones = {}) => {
    const intentar = () =>
      fetch(`${urlBase}${ruta}`, {
        ...opciones,
        headers: { 'Content-Type': 'application/json', ...opciones.headers, ...(tokenAcceso && { Authorization: `Bearer ${tokenAcceso}` }) },
      });
    let r = await intentar();
    if (r.status === 401 && (await renovar())) r = await intentar();
    return r;
  };

  return {
    // { ok, user } o { ok: false, mensaje } con el texto del servidor (credenciales, 429…).
    iniciarSesion: async (email, password) => {
      const r = await post('/auth/login', { email, password });
      if (r.status !== 200) return { ok: false, mensaje: r.datos?.message ?? 'No se pudo iniciar sesión.' };
      await guardarSesion(r.datos);
      return { ok: true, user: r.datos.user };
    },

    // Crear cuenta (bloque 12): como en la web, el servidor ya abre la sesión al registrarse.
    // { ok, user } o { ok: false, mensaje } con el primer error de validación del servidor.
    registrarse: async (datos) => {
      const r = await post('/auth/register', datos);
      if (r.status !== 201) {
        return { ok: false, mensaje: r.datos?.details?.[0] ?? r.datos?.message ?? 'No se pudo crear la cuenta.' };
      }
      await guardarSesion(r.datos);
      return { ok: true, user: r.datos.user };
    },

    // Al abrir la app: si hay token de renovación guardado, entra sin pedir la contraseña.
    restaurarSesion: renovar,

    // ¿Hay una sesión guardada en este móvil? Solo mira el almacén, sin preguntar al servidor (puede
    // haber caducado). Para decidir al instante si va la intro, como haySesionGuardada en la web
    // (bloque 12c).
    haySesionGuardada: async () => Boolean(await almacen.leer(CLAVE_RENOVACION)),

    // Tras borrar la cuenta (bloque 12): el servidor ya no tiene la sesión, así que solo se olvida
    // aquí (cerrarSesion intentaría revocar un token que ya no existe).
    olvidarSesion,

    // Cierra la sesión de este móvil en el servidor (revoca el token) y la olvida aquí. Si el
    // servidor no responde, se olvida igual: el token caducará solo.
    cerrarSesion: async () => {
      const guardado = await almacen.leer(CLAVE_RENOVACION);
      try {
        if (guardado) await post('/auth/logout', { refreshToken: guardado });
      } finally {
        await olvidarSesion();
      }
    },

    pedir,

    // Cambiar la contraseña (bloque 12c, como Perfil en la web). El servidor cierra las sesiones de
    // los demás dispositivos y a este le da una nueva: en modo móvil, el token de renovación nuevo
    // llega en el cuerpo y hay que guardarlo (el viejo ya no vale). { ok } o { ok: false, mensaje }.
    cambiarContrasena: async (actual, nueva) => {
      const r = await pedir('/auth/me/password', { method: 'PUT', headers: CABECERAS_MOVIL, body: JSON.stringify({ actual, nueva }) });
      const datos = await r.json().catch(() => null);
      if (r.status !== 200) return { ok: false, mensaje: datos?.message ?? 'No se ha podido cambiar la contraseña. Inténtalo de nuevo.' };
      await guardarSesion(datos);
      return { ok: true, user: datos.user };
    },
  };
};
