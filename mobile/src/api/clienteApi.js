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
//
// Sin conexión (bloque 14), con la pieza opcional `cache` (cacheLecturas.js):
//   - cada GET que responde 200 se guarda, y si después ese GET no llega al servidor (fetch lanza un
//     error: sin red), se devuelve el guardado. Solo el fallo de red: un 404 o un 500 son respuestas
//     del servidor y llegan tal cual;
//   - el usuario de la última sesión también se guarda, para entrar sin red (restaurarSesion);
//   - estadoConexion() dice si la última petición se quedó sin red y la hora de lo más antiguo que se
//     ha enseñado de la caché desde entonces (el aviso "Sin conexión · datos de las 10:32").
// La caché es de un usuario: sus claves llevan su id, y al cerrar sesión, borrar la cuenta o entrar
// con otra cuenta se borra entera.

const CLAVE_RENOVACION = 'yieldfit.renovacion';
const CABECERAS_MOVIL = { 'Content-Type': 'application/json', 'X-Cliente': 'movil' };

export const crearClienteApi = ({ fetch, almacen, urlBase, cache = null, ahora = Date.now }) => {
  let tokenAcceso = null;
  let usuarioId = null; // de quién son las lecturas que se guardan
  // Si dos peticiones reciben 401 a la vez, las dos esperan a la MISMA renovación (no gastan el
  // token de renovación dos veces).
  let renovando = null;

  const post = async (ruta, cuerpo) => {
    const r = await fetch(`${urlBase}${ruta}`, { method: 'POST', headers: CABECERAS_MOVIL, body: JSON.stringify(cuerpo) });
    return { status: r.status, datos: await r.json().catch(() => null) };
  };

  // --- Sin conexión (bloque 14) ---
  // El estado del aviso y quién quiere enterarse (el componente AvisoConexion).
  let conexion = { sinConexion: false, hora: null };
  const oyentes = new Set();
  const ponerConexion = (sinConexion, hora) => {
    if (conexion.sinConexion === sinConexion && conexion.hora === hora) return;
    conexion = { sinConexion, hora };
    oyentes.forEach((avisar) => avisar());
  };
  // Cualquier respuesta del servidor, aunque sea un error, es que hay red: el aviso se va.
  const conRed = () => ponerConexion(false, null);
  const sinRed = (hora = null) => ponerConexion(true, hora === null ? conexion.hora : Math.min(hora, conexion.hora ?? hora));

  // Un fallo de la caché (disco lleno, archivo roto) nunca rompe una petición: se sigue sin ella.
  const enCache = async (tarea) => {
    try {
      return cache ? await tarea() : null;
    } catch {
      return null;
    }
  };
  const CLAVE_USUARIO = 'usuario';
  const claveLectura = (ruta) => `${usuarioId} GET ${ruta}`;

  // Lo que devuelve pedir con un cuerpo ya leído (el de la red o el de la caché): lo mismo que usan
  // las pantallas de una respuesta de fetch (ok, status y json()).
  const respuesta = (texto, desdeCache = null) => ({ ok: true, status: 200, desdeCache, json: async () => JSON.parse(texto), text: async () => texto });

  // Apunta el usuario de la sesión. Si el de antes era otro, su caché se borra: lo suyo no se enseña
  // a la cuenta nueva.
  const recordarUsuario = (user) => {
    usuarioId = user?._id ?? null;
    return enCache(async () => {
      if (!usuarioId) return;
      const antes = await cache.leer(CLAVE_USUARIO);
      if (antes && JSON.parse(antes.cuerpo)._id !== usuarioId) await cache.borrarTodo();
      await cache.guardar(CLAVE_USUARIO, JSON.stringify(user), ahora());
    });
  };

  // Guarda lo que devuelve login, registro o /refresh.
  const guardarSesion = async (datos) => {
    tokenAcceso = datos.token;
    await almacen.guardar(CLAVE_RENOVACION, datos.refreshToken);
    await recordarUsuario(datos.user);
  };

  // Sesión caducada o revocada (401 al renovar): se olvida el token, pero no la caché, que es del
  // mismo usuario y volverá a valer cuando entre otra vez.
  const olvidarToken = async () => {
    tokenAcceso = null;
    await almacen.borrar(CLAVE_RENOVACION);
  };

  // Cerrar sesión o borrar la cuenta: además, fuera todo lo guardado de ella.
  const olvidarSesion = async () => {
    await olvidarToken();
    usuarioId = null;
    await enCache(() => cache.borrarTodo());
  };

  // Pide un token de acceso nuevo con el de renovación guardado. Devuelve { user } o, si no se
  // puede, { user: null, caducada }: caducada si no hay sesión o el servidor la ha rechazado (hay que
  // volver a iniciar sesión); si no, era algo pasajero (429, 500). Sin red, lanza el error de fetch.
  const renovar = () => {
    renovando ??= (async () => {
      try {
        const guardado = await almacen.leer(CLAVE_RENOVACION);
        if (!guardado) return { user: null, caducada: true };
        const r = await post('/auth/refresh', { refreshToken: guardado });
        if (r.status !== 200) {
          // 401: token caducado, revocado o reutilizado. 429 u otro: no se borra (puede ser pasajero).
          if (r.status === 401) await olvidarToken();
          return { user: null, caducada: r.status === 401 };
        }
        await guardarSesion(r.datos);
        return { user: r.datos.user };
      } finally {
        renovando = null;
      }
    })();
    return renovando;
  };

  // Petición autenticada. Si da 401 (el token de acceso caducó), renueva una vez y repite.
  // Las lecturas (GET) buenas se guardan y, sin red, se devuelve la guardada (bloque 14).
  const pedir = async (ruta, opciones = {}) => {
    const esLectura = (opciones.method ?? 'GET') === 'GET';
    const intentar = () =>
      fetch(`${urlBase}${ruta}`, {
        ...opciones,
        headers: { 'Content-Type': 'application/json', ...opciones.headers, ...(tokenAcceso && { Authorization: `Bearer ${tokenAcceso}` }) },
      });
    let r;
    try {
      r = await intentar();
      if (r.status === 401 && (await renovar()).user) r = await intentar();
    } catch (error) {
      // No ha llegado al servidor. Con una copia de esta lectura, la copia; si no, el error de
      // siempre (y la pantalla dice "Revisa la conexión").
      const guardada = esLectura && usuarioId ? await enCache(() => cache.leer(claveLectura(ruta))) : null;
      sinRed(guardada?.hora ?? null);
      if (!guardada) throw error;
      return respuesta(guardada.cuerpo, guardada.hora);
    }
    conRed();
    if (!esLectura || r.status !== 200 || !cache || !usuarioId) return r;
    // Para guardarla hay que leer el cuerpo, y un cuerpo solo se lee una vez: se devuelve ya leído.
    const texto = await r.text();
    const clave = claveLectura(ruta);
    enCache(() => cache.guardar(clave, texto, ahora())); // sin esperar: la pantalla no se retrasa
    return respuesta(texto);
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

    // Al abrir la app: si hay token de renovación guardado, entra sin pedir la contraseña. Devuelve
    // el usuario o null (hay que iniciar sesión). Si el servidor no puede confirmarla, sin red o por
    // algo pasajero (bloque 14), entra con el último usuario guardado en este móvil; las
    // peticiones renovarán el token al volver la red. Sin red y sin usuario guardado, lanza el error.
    restaurarSesion: async () => {
      let errorDeRed = null;
      try {
        const { user, caducada } = await renovar();
        if (user) {
          conRed();
          return user;
        }
        if (caducada) return null;
      } catch (error) {
        errorDeRed = error;
      }
      const guardado = await enCache(() => cache.leer(CLAVE_USUARIO));
      if (!guardado) {
        if (errorDeRed) throw errorDeRed;
        return null;
      }
      const user = JSON.parse(guardado.cuerpo);
      usuarioId = user._id;
      if (errorDeRed) sinRed();
      return user;
    },

    // El aviso de conexión (bloque 14): { sinConexion, hora } y, para enterarse de los cambios,
    // suscribirConexion(avisar) → quitar. Con la forma que pide useSyncExternalStore.
    estadoConexion: () => conexion,
    suscribirConexion: (avisar) => {
      oyentes.add(avisar);
      return () => oyentes.delete(avisar);
    },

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
