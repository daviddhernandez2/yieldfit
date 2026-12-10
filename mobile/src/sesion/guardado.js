import { recordsProvisionales } from './provisionales.js';

// La sesión en curso en el móvil, su guardado y la bandeja de salida (bloques 12 y 14). Función pura
// con sus piezas inyectadas, como el descanso: pruebas con node en guardado.test.js; en la app se
// monta con las de verdad en src/sesion/index.js.
//
// Qué resuelve:
//   1. La sesión sobrevive a cerrar la app: cada cambio se escribe en un archivo del móvil (no en
//      el Keychain, que es para secretos pequeños; una sesión con su "vez anterior" ocupa varios KB).
//   2. Terminar sin cobertura (bloque 14): el entreno pasa a la BANDEJA DE SALIDA, otro archivo, con
//      lo que se va a enviar ya preparado, y la sesión en curso queda libre: se puede empezar otra.
//      La bandeja guarda varios entrenos y los sube solos, en orden, del más antiguo al más nuevo
//      (subir(), que la app llama al abrir, al volver a ella, cada cierto tiempo y al volver la red).
//   3. Sin duplicados: cada entreno lleva un `clienteId` creado en el móvil al terminar. Si el envío
//      llegó al servidor pero la respuesta se perdió (típico al salir del gimnasio), reenviarlo
//      devuelve la sesión que ya existe en vez de crear otra (índice único en el servidor; antes se
//      buscaba la misma hora de inicio entre las 20 últimas). El clienteId se escribe en la sesión
//      ANTES de enviar: si la app se cierra a mitad, terminar otra vez manda el mismo.
//   4. Un envío cada vez: terminar y subir van en fila (uno detrás de otro, nunca a la vez). Subir se
//      dispara desde varios sitios y, al quitar el modo avión, dos llegaban a la vez (sesión
//      duplicada, 2026-11-30): si hay una subida en marcha, la otra recibe su resultado. Terminar
//      NO comparte resultado con subir: espera a que acabe y hace lo suyo.
//   5. La bandeja va con el usuario: cada entrada lleva el id de quien la terminó y solo se sube (y
//      se enseña) con esa cuenta abierta. Si su sesión caduca, al volver a entrar se sube lo suyo.
//
// Qué es un fallo "de red" y qué no:
//   - sin respuesta (fetch lanza), 5xx o 429: pasajero → a la bandeja y se reintenta;
//   - 4xx (datos no válidos, rutina borrada…): reintentar no lo arregla → error con el mensaje del
//     servidor. Al terminar, la sesión sigue en curso para que el usuario decida; si pasa al subir
//     desde la bandeja, el entreno vuelve a "en curso" (si no hay otro) con el mensaje.
//
// Piezas:
//   api:      { pedir(ruta, opciones) → Response }   (el cliente con la sesión, src/api/sesion.js)
//   almacen:  { leer() → texto|null, guardar(texto), borrar() }   (la sesión en curso; un archivo)
//   bandeja:  { leer() → texto|null, guardar(texto) }   (la bandeja; otro archivo)
//   usuario:  () → id del usuario con la sesión abierta, o null
//   crearClienteId: () → texto de 8 a 64 caracteres [A-Za-z0-9_-] (lo valida el servidor)

// Las sesiones que se miran para saber si una pendiente de antes del bloque 14 (sin clienteId) ya
// llegó. Solo para pasar esa a la bandeja una vez.
export const SESIONES_A_MIRAR = 20;

const esPasajero = (status) => status >= 500 || status === 429;

// Envuelve una función asíncrona para que no corra dos veces a la vez: mientras una llamada está
// en marcha, las demás reciben la misma promesa (el mismo resultado) en vez de empezar otra.
const unaALaVez = () => {
  let enMarcha = null;
  return (tarea) => {
    enMarcha ??= tarea().finally(() => {
      enMarcha = null;
    });
    return enMarcha;
  };
};

const leerJson = async (almacen, siRoto) => {
  const texto = await almacen.leer();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    // Un archivo roto (corte a mitad de escribir) no debe bloquear la app.
    await siRoto?.();
    return null;
  }
};

export const crearGuardado = ({ api, almacen, bandeja, usuario, crearClienteId }) => {
  const leer = () => leerJson(almacen, () => almacen.borrar());
  const escribir = (estado) => almacen.guardar(JSON.stringify(estado));
  // La fila: cada tarea empieza cuando acaba la anterior, aunque esa falle.
  let cola = Promise.resolve();
  const enFila = (tarea) => {
    const esta = cola.then(tarea, tarea);
    cola = esta.catch(() => {});
    return esta;
  };
  const unaSubida = unaALaVez();
  const unTerminar = unaALaVez(); // un doble toque en "Terminar" recibe el mismo resultado

  // --- La bandeja: [{ clienteId, usuarioId, envio, sesion, records, mejores, error? }] en orden ---
  const leerBandeja = async () => (await leerJson(bandeja))?.entradas ?? [];
  const escribirBandeja = async (entradas) => {
    await bandeja.guardar(JSON.stringify({ entradas }));
    await avisar();
  };
  const mias = (entradas) => entradas.filter((e) => e.usuarioId === usuario());

  // Lo que enseña la app ("Por subir" y el aviso "Subiendo…"): las entradas del usuario y si se
  // está subiendo ahora. Quien quiera enterarse, con suscribir.
  let estado = { porSubir: [], subiendo: false };
  const oyentes = new Set();
  const avisar = async (cambios = {}) => {
    estado = { ...estado, porSubir: mias(await leerBandeja()), ...cambios };
    oyentes.forEach((avisarle) => avisarle());
  };

  // POST /api/sessions. Devuelve { estado: 'guardada', sesionGuardada } | { estado: 'pendiente' } |
  // { estado: 'error', mensaje }.
  const enviar = async (envio) => {
    let r;
    try {
      r = await api.pedir('/sessions', { method: 'POST', body: JSON.stringify(envio) });
    } catch {
      return { estado: 'pendiente' };
    }
    if (r.status === 201 || r.status === 200) {
      const datos = await r.json().catch(() => null);
      return { estado: 'guardada', sesionGuardada: datos?.session ?? null };
    }
    if (esPasajero(r.status)) return { estado: 'pendiente' };
    const datos = await r.json().catch(() => null);
    return { estado: 'error', mensaje: datos?.details?.[0] ?? datos?.message ?? 'No se pudo guardar la sesión.' };
  };

  // Una pendiente de antes del bloque 14 ({ sesion, pendiente } en el archivo de la sesión, sin
  // clienteId) pasa a la bandeja, una vez. Antes se mira si ya llegó, como se hacía entonces; si no
  // se puede mirar (sin red), se deja para la próxima.
  const pasarPendienteAntigua = async () => {
    const g = await leer();
    if (!g?.pendiente) return;
    let sesiones;
    try {
      const r = await api.pedir(`/sessions?limite=${SESIONES_A_MIRAR}`);
      if (!r.ok || r.desdeCache) return;
      sesiones = (await r.json()).sessions;
    } catch {
      return;
    }
    const envio = g.pendiente;
    const llego = sesiones.some((s) => new Date(s.fecha).toISOString() === envio.fecha && String(s.workoutId) === String(envio.workoutId));
    if (!llego) {
      const entradas = await leerBandeja();
      const clienteId = crearClienteId();
      entradas.push({ clienteId, usuarioId: usuario(), envio: { ...envio, clienteId }, sesion: g.sesion, records: [], mejores: {} });
      await escribirBandeja(entradas);
    }
    await almacen.borrar();
  };

  return {
    // { sesion } o null. (Una pendiente de antes del bloque 14 trae además `pendiente`.)
    leer,

    // Cada cambio de la sesión en curso.
    escribirSesion: (sesion) => escribir({ sesion }),

    // Descartar (o tras guardarla): no queda nada en el móvil.
    olvidar: () => almacen.borrar(),

    // Terminar y guardar. Sin cobertura, el entreno pasa a la bandeja con sus récords provisionales
    // y la sesión en curso queda libre: { estado: 'pendiente', records }.
    terminar: (sesion, envio) =>
      unTerminar(() => enFila(async () => {
        const clienteId = sesion.clienteId ?? crearClienteId();
        if (!sesion.clienteId) await escribir({ sesion: { ...sesion, clienteId } });
        const conId = { ...envio, clienteId };
        const resultado = await enviar(conId);
        if (resultado.estado === 'guardada') await almacen.borrar();
        if (resultado.estado !== 'pendiente') return resultado;
        const entradas = await leerBandeja();
        // Si ya estaba (se terminó, la app se cerró antes de borrar la sesión y se terminó otra
        // vez), no se añade dos veces.
        const sinEsta = entradas.filter((e) => e.clienteId !== clienteId);
        const { records, mejores } = recordsProvisionales(sesion, conId, mias(sinEsta));
        await escribirBandeja([...sinEsta, { clienteId, usuarioId: usuario(), envio: conId, sesion, records, mejores }]);
        await almacen.borrar();
        return { estado: 'pendiente', records };
      })),

    // Sube la bandeja del usuario, en orden. Para en el primero que no llega (sin red: los demás
    // tampoco llegarían). Devuelve { estado, guardadas, mensaje? }:
    //   estado: 'nada' (no había nada), 'guardada' (se ha subido todo), 'pendiente' (queda alguno) o
    //           'error' (uno ha vuelto a "en curso" por un 4xx; mensaje dice por qué);
    //   guardadas: las sesiones que ha devuelto el servidor (con sus récords definitivos).
    subir: () =>
      unaSubida(() => enFila(async () => {
        await pasarPendienteAntigua();
        if (mias(await leerBandeja()).length === 0) {
          await avisar();
          return { estado: 'nada', guardadas: [] };
        }
        await avisar({ subiendo: true });
        const guardadas = [];
        let mensaje = null;
        let quedan = false;
        try {
          for (const entrada of mias(await leerBandeja())) {
            const resultado = entrada.error ? { estado: 'error', mensaje: entrada.error } : await enviar(entrada.envio);
            if (resultado.estado === 'pendiente') {
              quedan = true;
              break;
            }
            let entradas = await leerBandeja();
            if (resultado.estado === 'guardada') {
              guardadas.push(resultado.sesionGuardada);
              entradas = entradas.filter((e) => e.clienteId !== entrada.clienteId);
            } else if (!(await leer())?.sesion) {
              // 4xx y nada en curso: vuelve a "en curso" para que el usuario vea el mensaje y decida.
              await escribir({ sesion: entrada.sesion });
              entradas = entradas.filter((e) => e.clienteId !== entrada.clienteId);
              mensaje = resultado.mensaje;
            } else {
              // 4xx con otro en curso: se queda apartado (no se reenvía) hasta que el hueco quede libre.
              entradas = entradas.map((e) => (e.clienteId === entrada.clienteId ? { ...e, error: resultado.mensaje } : e));
              quedan = true;
            }
            await escribirBandeja(entradas);
          }
        } finally {
          await avisar({ subiendo: false });
        }
        return { estado: mensaje ? 'error' : quedan ? 'pendiente' : 'guardada', guardadas, ...(mensaje && { mensaje }) };
      })),

    // { porSubir, subiendo } y suscribir(avisar) → quitar, con la forma de useSyncExternalStore.
    // refrescar() lee la bandeja otra vez (al abrir la app o cambiar de usuario).
    estado: () => estado,
    suscribir: (avisarle) => {
      oyentes.add(avisarle);
      return () => oyentes.delete(avisarle);
    },
    refrescar: () => avisar(),

    // Al borrar la cuenta (Perfil): fuera lo del usuario que aún no se ha subido. Al cerrar sesión,
    // no: espera a que vuelva a entrar (decisión de David, 2026-12-10). Lo de otras cuentas se queda.
    olvidarBandeja: () =>
      enFila(async () => {
        const yo = usuario();
        await escribirBandeja((await leerBandeja()).filter((e) => e.usuarioId !== yo));
      }),
  };
};
