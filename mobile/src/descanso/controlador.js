// El descanso entre series (bloque 12a, paso 4): una sola pieza que decide, y las de cada sistema
// (notificación programada, Live Activity, almacén) que se le pasan. Es una función pura para
// probarla con node (controlador.test.js); en la app se monta con las de verdad (src/descanso/index.js).
//
// La idea: la app NUNCA cuenta el tiempo. Le dice al sistema a qué hora termina el descanso y el
// sistema hace el resto aunque la app esté cerrada:
//   - la Live Activity (iOS) pinta la cuenta atrás en la pantalla bloqueada y la Dynamic Island;
//   - una notificación local programada para la hora de fin suena y vibra al terminar.
// (En Android, en vez de la Live Activity, la notificación fija con cuenta atrás: llega después.)
//
// Reglas de David:
//   - El permiso de notificaciones se pide la PRIMERA VEZ QUE EMPIEZA UN DESCANSO, con una frase
//     que explique para qué; nunca al abrir la app. Si se deniega, todo funciona igual y se avisa de
//     que no sonará.
//   - La notificación sigue al temporizador: se reprograma si cambia el descanso y se cancela si se
//     salta o se termina la sesión.
//   - La Live Activity lleva staleDate = hora de fin (después, el sistema la atenúa) y se cierra al
//     volver a la app si el descanso ya terminó.
//   - Android, alarmas exactas (SCHEDULE_EXACT_ALARM; desde Android 14 viene desactivado): antes de
//     programar se comprueba si está concedido. Si no, LA PRIMERA VEZ que empieza un descanso se
//     explica para qué sirve y se lleva a su pantalla de Ajustes; nunca al abrir la app. Si no se
//     concede, el aviso se programa igual sin ser exacto (lo hace expo-notifications solo) y la
//     pantalla avisa de que puede llegar con retraso.
//
// Piezas (todas asíncronas salvo `ahora`):
//   notificaciones: { estadoPermiso(): 'concedido'|'denegado'|'sin-preguntar',
//                     pedirPermiso(): 'concedido'|'denegado',
//                     programar(id, fecha, titulo, texto), cancelar(id) }
//   actividad:      { empezar(props, staleDate) → idActividad, actualizar(id, props, staleDate),
//                     terminar(id), existe(id) → boolean }   (null en Android de momento)
//   alarmaExacta:   { concedida() → boolean, pedir() → boolean }   (solo Android; null en iOS, donde
//                     el aviso siempre llega a su hora). pedir() abre Ajustes y responde al volver.
//   almacen:        { leer(clave), guardar(clave, valor), borrar(clave) }   (sobrevive a cerrar la app)
//   explicarPermiso(), explicarAlarma(): muestran la frase y devuelven true si el usuario quiere seguir.
//   ahora(): milisegundos actuales.

export const ID_NOTIFICACION = 'yieldfit-descanso';
const CLAVE = 'yieldfit.descanso';
// Se guarda que ya se explicó lo de las alarmas exactas, para no volver a llevar a Ajustes en cada
// descanso: la regla es solo la primera vez.
const CLAVE_ALARMA = 'yieldfit.alarma-explicada';

export const crearDescanso = ({ notificaciones, actividad, alarmaExacta = null, almacen, explicarPermiso, explicarAlarma, ahora }) => {
  // El descanso en curso, guardado para que sobreviva a cerrar la app:
  // { inicio, fin, rutina, siguiente, idActividad }.
  const leerActual = async () => {
    const texto = await almacen.leer(CLAVE);
    return texto ? JSON.parse(texto) : null;
  };
  const guardarActual = (d) => almacen.guardar(CLAVE, JSON.stringify(d));

  // ¿Puede sonar? Pregunta solo si nunca se preguntó, y antes explica para qué.
  const asegurarPermiso = async () => {
    const estado = await notificaciones.estadoPermiso();
    if (estado !== 'sin-preguntar') return estado === 'concedido';
    if (!(await explicarPermiso())) return false;
    return (await notificaciones.pedirPermiso()) === 'concedido';
  };

  // ¿Llegará el aviso a su hora exacta? En iOS, sí. En Android, si el permiso está concedido; si no,
  // la primera vez se explica y se lleva a Ajustes. El aviso se programa en todos los casos.
  const asegurarAlarmaExacta = async () => {
    if (!alarmaExacta || (await alarmaExacta.concedida())) return true;
    if (await almacen.leer(CLAVE_ALARMA)) return false;
    await almacen.guardar(CLAVE_ALARMA, '1');
    if (!(await explicarAlarma())) return false;
    return alarmaExacta.pedir();
  };

  const programarAviso = async (d) => {
    await notificaciones.cancelar(ID_NOTIFICACION);
    await notificaciones.programar(ID_NOTIFICACION, new Date(d.fin), 'Descanso terminado', `Siguiente: ${d.siguiente}`);
  };

  const propsActividad = (d) => ({ inicio: d.inicio, fin: d.fin, rutina: d.rutina, siguiente: d.siguiente });

  return {
    // Empieza un descanso de `segundos`. Devuelve { sonara, puntual, conActividad } para que la
    // pantalla avise si no sonará, si puede sonar con retraso o si no hay cuenta atrás en la pantalla
    // bloqueada.
    // serieId: el id local (estable) de la serie que lo empezó. Se guarda con el descanso para que, al
    // salir de la sesión y volver, su pastilla siga encendida (12c, paso 10).
    empezar: async ({ segundos, rutina, siguiente, serieId = null }) => {
      const inicio = ahora();
      const d = { inicio, fin: inicio + segundos * 1000, rutina, siguiente, serieId, idActividad: null };
      const sonara = await asegurarPermiso();
      // Sin permiso de notificaciones no hay aviso, así que no tiene sentido pedir el de alarmas.
      const puntual = sonara ? await asegurarAlarmaExacta() : true;
      if (sonara) await programarAviso(d);
      let conActividad = false;
      if (actividad) {
        // Si quedó una de un descanso anterior, se sustituye.
        const anterior = await leerActual();
        if (anterior?.idActividad) await actividad.terminar(anterior.idActividad).catch(() => {});
        // Si la Live Activity no puede empezar (el usuario las desactivó en Ajustes, o falta algo en
        // la compilación), el descanso sigue: la cuenta atrás de la app y el aviso al terminar
        // funcionan igual. Lo que no puede pasar es que el error corte el descanso a medias, con el
        // aviso programado y sin guardar: entonces "Saltar" no podría cancelarlo.
        try {
          d.idActividad = await actividad.empezar(propsActividad(d), new Date(d.fin));
          conActividad = true;
        } catch {
          d.idActividad = null;
        }
      }
      await guardarActual(d);
      // inicio: para que la pastilla del descanso se cargue en proporción (12c, paso 10).
      return { sonara, puntual, conActividad, inicio: d.inicio, fin: d.fin };
    },

    // Suma o resta segundos al descanso en curso (p. ej. +15 s). Reprograma el aviso y la Live
    // Activity con la nueva hora de fin.
    cambiar: async (segundos) => {
      const d = await leerActual();
      if (!d) return null;
      d.fin = Math.max(ahora(), d.fin + segundos * 1000);
      if ((await notificaciones.estadoPermiso()) === 'concedido') await programarAviso(d);
      if (actividad && d.idActividad) await actividad.actualizar(d.idActividad, propsActividad(d), new Date(d.fin));
      await guardarActual(d);
      return { inicio: d.inicio, fin: d.fin };
    },

    // Saltar el descanso o terminar la sesión: nada debe sonar ni quedarse en la pantalla bloqueada.
    terminar: async () => {
      const d = await leerActual();
      await notificaciones.cancelar(ID_NOTIFICACION);
      if (actividad && d?.idActividad) await actividad.terminar(d.idActividad);
      await almacen.borrar(CLAVE);
    },

    // Al volver a la app (o abrirla): si el descanso ya terminó, se cierra la Live Activity y se
    // olvida. Si sigue en curso, se devuelve para que la pantalla lo muestre.
    alVolver: async () => {
      const d = await leerActual();
      if (!d) return null;
      if (ahora() < d.fin) return d;
      if (actividad && d.idActividad) await actividad.terminar(d.idActividad);
      await almacen.borrar(CLAVE);
      return null;
    },

    // El descanso en curso, si lo hay (para la pantalla).
    actual: leerActual,
  };
};
