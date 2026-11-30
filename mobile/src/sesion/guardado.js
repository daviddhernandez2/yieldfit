// La sesión en curso en el móvil y su guardado con reintento (bloque 12). Función pura con sus
// piezas inyectadas, como el descanso: pruebas con node en guardado.test.js; en la app se monta
// con las de verdad en src/sesion/index.js.
//
// Qué resuelve:
//   1. La sesión sobrevive a cerrar la app: cada cambio se escribe en un archivo del móvil (no en
//      el Keychain, que es para secretos pequeños; una sesión con su "vez anterior" ocupa varios KB).
//   2. Guardar sin cobertura: si al terminar no hay red (o el servidor falla), la sesión queda
//      "pendiente de guardar" en el móvil, con lo que se va a enviar ya preparado, y se reintenta
//      sola al volver a la app y cada cierto tiempo. El usuario puede seguir usando la app.
//   3. Sin duplicados: si el envío llegó al servidor pero la respuesta se perdió (típico al salir
//      del gimnasio), reintentar crearía la sesión dos veces. Antes de reintentar se busca en las
//      últimas sesiones una con la misma hora de inicio y la misma rutina: si está, ya se guardó.
//      La hora de inicio va en milisegundos, así que dos entrenos distintos no coinciden.
//   4. Un envío cada vez: terminar y reintentar pasan por un solo turno. El reintento se dispara
//      desde varios sitios (entrar en la pantalla, volver a la app, cada 30 s, el botón) y, al
//      quitar el modo avión, dos llegaban a la vez: los dos veían que no estaba y los dos la
//      enviaban (sesión duplicada, 2026-11-30). Ahora, si hay uno en marcha, el otro espera a ese
//      y recibe su resultado.
//
// Qué es un fallo "de red" y qué no:
//   - sin respuesta (fetch lanza), 5xx o 429: pasajero → pendiente y reintento;
//   - 4xx (datos no válidos, rutina borrada…): reintentar no lo arregla → error con el mensaje del
//     servidor, y la sesión sigue en curso para que el usuario decida.
//
// Piezas:
//   api:     { pedir(ruta, opciones) → Response }   (el cliente con la sesión, src/api/sesion.js)
//   almacen: { leer() → texto|null, guardar(texto), borrar() }   (un archivo; src/sesion/index.js)

// Cuántas sesiones recientes se miran para saber si el envío ya llegó.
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

export const crearGuardado = ({ api, almacen }) => {
  const leer = async () => {
    const texto = await almacen.leer();
    if (!texto) return null;
    try {
      return JSON.parse(texto);
    } catch {
      // Un archivo roto (corte a mitad de escribir) no debe bloquear la app.
      await almacen.borrar();
      return null;
    }
  };
  const escribir = (estado) => almacen.guardar(JSON.stringify(estado));
  // Un solo turno para terminar y reintentar (punto 4 de arriba).
  const turno = unaALaVez();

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

  // ¿Ya está en el servidor? null si no se pudo comprobar (sin red): entonces no se reenvía.
  const yaGuardada = async (envio) => {
    try {
      const r = await api.pedir(`/sessions?limite=${SESIONES_A_MIRAR}`);
      if (!r.ok) return null;
      const { sessions } = await r.json();
      return sessions.find((s) => new Date(s.fecha).toISOString() === envio.fecha && String(s.workoutId) === String(envio.workoutId)) ?? false;
    } catch {
      return null;
    }
  };

  return {
    // { sesion, pendiente? } o null. `pendiente` es lo que se va a enviar, si quedó sin guardar.
    leer,

    // Cada cambio de la sesión en curso.
    escribirSesion: (sesion) => escribir({ sesion }),

    // Descartar (o tras guardarla): no queda nada en el móvil.
    olvidar: () => almacen.borrar(),

    // Terminar y guardar. Si queda pendiente, el envío se guarda tal cual para reintentarlo (la
    // duración no sigue creciendo mientras espera la cobertura).
    terminar: (sesion, envio) =>
      turno(async () => {
        const resultado = await enviar(envio);
        if (resultado.estado === 'guardada') await almacen.borrar();
        else if (resultado.estado === 'pendiente') await escribir({ sesion, pendiente: envio });
        return resultado;
      }),

    // Reintento: al volver a la app, al abrirla y cada cierto tiempo mientras esté abierta.
    reintentar: () =>
      turno(async () => {
        const guardado = await leer();
        if (!guardado?.pendiente) return { estado: 'nada' };
        const encontrada = await yaGuardada(guardado.pendiente);
        if (encontrada === null) return { estado: 'pendiente' };
        if (encontrada) {
          await almacen.borrar();
          return { estado: 'guardada', sesionGuardada: encontrada };
        }
        const resultado = await enviar(guardado.pendiente);
        if (resultado.estado === 'guardada') await almacen.borrar();
        // Un 4xx en el reintento: la sesión vuelve a estar "en curso" (sin pendiente) para que el
        // usuario vea el mensaje y decida; no se pierde nada.
        if (resultado.estado === 'error') await escribir({ sesion: guardado.sesion });
        return resultado;
      }),
  };
};
