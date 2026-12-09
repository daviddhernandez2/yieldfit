// La sesión activa sin el almacenamiento (bloque 12): todo lo que es igual en la web y en la app
// móvil. Antes vivía en client/src/utils/activeSession.js y activeSessionReducer.js; aquí está una
// sola vez. Dónde se guarda la sesión mientras dura sí cambia: localStorage en la web
// (client/src/utils/activeSession.js) y un archivo en el móvil (mobile/src/sesion/almacen.js).
//
// Contiene: construir la sesión desde una rutina, la serie anterior y el atajo de repetir, el
// reducer con todo lo que le puede pasar, el resumen y lo que se envía al guardar. Pruebas en
// sesionActiva.test.js (desde la raíz: node compartido/sesionActiva.test.js).

import { moverElemento } from './orden.js';
import { esCalentamiento } from './series.js';
import { tipoDisponible } from './opciones.js';
import { DESCANSO_CALENTAMIENTO_POR_DEFECTO, DESCANSO_POR_DEFECTO, SERIES_POR_DEFECTO } from './porDefecto.js';

// Construye el objeto inicial de una sesión activa a partir de una rutina.
//
// Como el backend puede devolver el exerciseId de una rutina bien populado
// (objeto con nombre) o sin popular (solo el ObjectId), soportamos los dos
// casos. Adicionalmente se acepta un mapa opcional exerciseNombreById para
// resolver el nombre por ID cuando la rutina viene sin popular.
// detalleById (bloque 9b): Map(id → { grupoMuscular, tipo, presetId? }), para mostrar "Pecho ·
// Máquinas" bajo el nombre en la sesión y elegir su pictograma (presetId, bloque 10). Opcional:
// sin él, esos campos no se guardan.
// bloqueados: Set con los exerciseId que no se pueden registrar todavía (cardio,
// DECISIONS.md 0030). Se decide al empezar, con las opciones del servidor, y se guarda en
// la sesión: así la sesión sabe qué filas bloquear aunque se recargue sin cobertura.
// crearId (bloque 12): quién genera el id local de cada serie. En el navegador, crypto.randomUUID;
// la app móvil pasa el suyo (React Native no trae crypto.randomUUID).
// conCalentamiento (bloque 13c-bis): la preferencia efectiva. Con ella, cada ejercicio empieza con
// los calentamientos de su rutina delante de sus series; en Lite, solo con las series.
//
// plan (13c-bis): una copia de lo que decía la rutina al empezar, para comparar al terminar
// (cambiosRutina.js). Se copia aquí, y no se vuelve a pedir la rutina al final, porque la rutina
// pudo editarse durante el entreno y lo que importa es qué se planeó y qué se hizo. Cada ejercicio
// guarda en `indicePlan` su posición en esa copia: así se sabe cuál se reemplazó o se movió.
export const buildActiveSessionFromWorkout = (
  workout,
  exerciseNombreById = null,
  bloqueados = new Set(),
  detalleById = new Map(),
  crearId = () => crypto.randomUUID(),
  { conCalentamiento = false } = {},
) => {
  const ejercicios = workout.ejercicios.map((ej, indicePlan) => {
      // Normalizamos el exerciseId a string (viene como objeto si el
      // backend hizo populate, o como string plano si no).
      const exerciseIdStr =
        typeof ej.exerciseId === "string" ? ej.exerciseId : ej.exerciseId._id;

      // Resolvemos el nombre por prioridad:
      // 1. El nombre del ejercicio populado en la rutina, si existe.
      // 2. El nombre del mapa de catálogo pasado como argumento.
      // 3. Fallback "Ejercicio" (no debería ocurrir en producción).
      const nombreDesdePopulate =
        typeof ej.exerciseId === "object" ? ej.exerciseId.nombre : null;
      const nombreDesdeMapa = exerciseNombreById
        ? exerciseNombreById.get(exerciseIdStr)
        : null;
      const exerciseNombre =
        nombreDesdePopulate || nombreDesdeMapa || "Ejercicio";

      // Un ejercicio bloqueado entra en la sesión (se ve que está en la rutina) pero sin
      // series: no se puede marcar nada, no cuenta en el resumen y no se envía al guardar.
      const bloqueado = bloqueados.has(exerciseIdStr);

      const detalle = detalleById.get(exerciseIdStr);
      const numCalentamientos = conCalentamiento && !bloqueado ? ej.numCalentamientos ?? 0 : 0;

      return {
        exerciseId: exerciseIdStr,
        exerciseNombre,
        // Campos opcionales (bloque 9b): una sesión empezada antes no los tiene y se ve igual,
        // solo sin la línea de grupo y tipo.
        ...(detalle && { grupoMuscular: detalle.grupoMuscular, tipo: detalle.tipo }),
        // Pictograma (bloque 10): sin presetId, la figura del grupo; una sesión empezada antes del
        // bloque 10 tampoco lo tiene y se ve igual.
        ...(detalle?.presetId && { presetId: detalle.presetId }),
        bloqueado,
        descansoSegundos: ej.descansoSegundos,
        descansoCalentamientoSegundos: ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO,
        indicePlan,
        // Cada set recibe un id local estable (no confundir con el _id de Mongo,
        // que solo existe tras persistir). Se usa como key de React para que
        // añadir/quitar series en medio de la lista no desincronice el estado
        // interno de los inputs de las filas siguientes. Los calentamientos, delante.
        sets: [
          ...Array.from({ length: numCalentamientos }, () => ({
            id: crearId(),
            peso: "",
            reps: "",
            completada: false,
            tipoSerie: "calentamiento",
          })),
          ...Array.from({ length: bloqueado ? 0 : ej.numSeries }, () => ({
            id: crearId(),
            peso: "",
            reps: "",
            completada: false,
          })),
        ],
        // Para la copia del plan (se quita abajo, no va en el ejercicio de la sesión).
        _plan: {
          exerciseId: exerciseIdStr,
          exerciseNombre,
          numSeries: ej.numSeries,
          descansoSegundos: ej.descansoSegundos,
          numCalentamientos: ej.numCalentamientos ?? 0,
          descansoCalentamientoSegundos: ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO,
        },
      };
    });
  return {
    startTime: Date.now(),
    workoutId: workout._id,
    nombre: workout.nombre,
    plan: ejercicios.map((ej) => ej._plan),
    ejercicios: ejercicios.map(({ _plan, ...ej }) => ej),
  };
};

// Todo lo que hay que decidir al EMPEZAR una rutina (antes, dentro de useStartSession en la web):
// con la rutina, el catálogo del usuario y las opciones del servidor, devuelve { sesion } o
// { error } con el texto para el usuario.
//   - Una rutina puede apuntar a un ejercicio que ya no existe (rutinas de antes de que el borrado
//     las limpiara): se descarta sin aviso, aún no se ha registrado nada.
//   - Los de un tipo no disponible (cardio, 0030) entran bloqueados, sin series.
export const prepararSesion = ({ workout, catalogo, opciones, crearId, conCalentamiento = false }) => {
  const nombreById = new Map(catalogo.map((ex) => [ex._id, ex.nombre]));
  const disponibles = workout.ejercicios.filter((ej) =>
    nombreById.has(String(typeof ej.exerciseId === "object" ? ej.exerciseId._id : ej.exerciseId)),
  );
  if (disponibles.length === 0) {
    return { error: "Esta rutina no tiene ejercicios disponibles. Edítala para añadir alguno." };
  }
  const bloqueados = new Set(
    catalogo.filter((ex) => !tipoDisponible(opciones, ex.tipo)).map((ex) => ex._id),
  );
  const idDe = (ej) => String(typeof ej.exerciseId === "object" ? ej.exerciseId._id : ej.exerciseId);
  if (disponibles.every((ej) => bloqueados.has(idDe(ej)))) {
    return { error: "Esta rutina solo tiene ejercicios de cardio, que estarán disponibles próximamente." };
  }
  const detalle = new Map(catalogo.map((ex) => [ex._id, { grupoMuscular: ex.grupoMuscular, tipo: ex.tipo, presetId: ex.presetId }]));
  return {
    sesion: buildActiveSessionFromWorkout({ ...workout, ejercicios: disponibles }, nombreById, bloqueados, detalle, crearId, { conCalentamiento }),
  };
};

// Ejercicios de la sesión activa que tienen alguna serie completada pero ya no
// existen en el catálogo del usuario (se borraron durante el entreno, o la sesión
// es de antes de que el borrado limpiara las rutinas). El servidor rechazaría la
// sesión entera con un 400 si se enviaran, así que hay que quitarlos y avisar.
// `idsExistentes` es un Set con los _id de los ejercicios que existen hoy.
export const ejerciciosBorradosConSeries = (session, idsExistentes) =>
  session.ejercicios.filter(
    (ej) => ej.sets.some((s) => s.completada) && !idsExistentes.has(ej.exerciseId),
  );

// Aviso exacto de lo que se pierde: una frase por ejercicio, con su nombre.
export const avisoEjerciciosBorrados = (borrados) =>
  borrados
    .map(
      (ej) =>
        `No se guardarán las series de «${ej.exerciseNombre}» porque ese ejercicio ya no existe.`,
    )
    .join(" ");

// "1 ejercicio" / "3 ejercicios": el número con la palabra en singular o plural.
// Se pasan las dos formas porque en español no siempre basta con añadir una "s"
// (p. ej. "1 sesión" / "2 sesiones").
export const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

// ---------------------------------------------------------------------------
// Serie anterior (bloque 5, DECISIONS.md 0029)
// La sesión activa guarda en `anteriores` lo que devuelve GET /api/sessions/previous-sets:
// { <exerciseId>: { fecha, sets } }. Se guarda dentro de la sesión (localStorage) para que
// siga disponible si se recarga o se pierde la cobertura en mitad del entreno.

// Peso, reps y esfuerzo de la vez anterior para una serie, emparejando por posición DENTRO DE SU
// TIPO (13c, decisión C): el 2.º calentamiento con el 2.º calentamiento y la 2.ª serie normal con la
// 2.ª normal. Sin calentamientos en ninguna de las dos, es la posición de siempre. null si ese
// ejercicio no se ha hecho nunca o la vez anterior tuvo menos series de ese tipo. El rpe (bloque 5c)
// es solo una referencia en gris: el atajo de repetir no lo copia.
export const serieAnterior = (session, exerciseIndex, setIndex) => {
  const ej = session.ejercicios[exerciseIndex];
  const serie = ej.sets[setIndex];
  if (!serie) return null;
  const calentamiento = esCalentamiento(serie);
  const posicion = ej.sets.slice(0, setIndex).filter((s) => esCalentamiento(s) === calentamiento).length;
  const delMismoTipo = (session.anteriores?.[ej.exerciseId]?.sets ?? []).filter((s) => esCalentamiento(s) === calentamiento);
  const anterior = delMismoTipo[posicion];
  if (!anterior) return null;
  return { peso: anterior.peso ?? null, reps: anterior.reps ?? null, rpe: anterior.rpe ?? null };
};

// ---------------------------------------------------------------------------
// Calentamiento (bloques 13c y 13c-bis). Las series de calentamiento van siempre al principio del
// ejercicio, en su propio grupo, y cada grupo se numera por su cuenta (diseño SesionActiva). Vienen
// de la rutina (numCalentamientos) y se añaden con "+ Calentamiento".

// Deja los calentamientos delante sin cambiar el orden dentro de cada grupo (sort es estable).
// Así, un calentamiento añadido queda el último de su grupo, antes de las series.
export const ordenarPorTipo = (sets) =>
  [...sets].sort((a, b) => (esCalentamiento(a) ? 0 : 1) - (esCalentamiento(b) ? 0 : 1));

// El número que se ve en cada serie: su posición dentro de su grupo (1, 2… y 1, 2, 3…).
export const numerosDeSerie = (sets) => {
  let calentamientos = 0;
  let normales = 0;
  return sets.map((s) => (esCalentamiento(s) ? ++calentamientos : ++normales));
};

// El descanso tras una serie (13c-bis): el calentamiento tiene el suyo. Una sesión empezada antes
// no trae `descansoCalentamientoSegundos` y usa el de por defecto.
export const descansoDeSerie = (ej, set) =>
  esCalentamiento(set) ? ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO : ej.descansoSegundos;

// Las series que se ven: en Lite (conCalentamiento false) el calentamiento no aparece, aunque siga
// en la sesión. Cada una con su posición real (setIndex), que es la que usan las acciones.
export const seriesVisibles = (ej, conCalentamiento) =>
  ej.sets.map((set, setIndex) => ({ set, setIndex })).filter(({ set }) => conCalentamiento || !esCalentamiento(set));

// Atajo de repetir: al marcar como completada una serie, cada campo que esté VACÍO se
// rellena con el valor de la vez anterior. Lo que el usuario haya escrito no se toca.
// El esfuerzo NO se rellena (bloque 5c, decisión de David): el de la vez anterior es solo una
// referencia y no se guarda si no se elige.
// Devuelve solo los cambios (para mezclarlos con { completada: true }).
export const rellenarConAnterior = (set, anterior) => {
  if (!anterior) return {};
  const cambios = {};
  if (set.peso === "" && anterior.peso != null) cambios.peso = String(anterior.peso);
  if (set.reps === "" && anterior.reps != null) cambios.reps = String(anterior.reps);
  return cambios;
};

// ---------------------------------------------------------------------------
// Todo lo que le puede pasar a una sesión activa, en una sola función (DECISIONS.md, 0031).
//
// Cómo se usa: ActiveSession.jsx hace `const [session, dispatch] = useReducer(sesionReducer,
// null)` y, en vez de cambiar la sesión, "cuenta lo que ha pasado":
//   dispatch({ type: 'alternarCompletada', exerciseIndex: 0, setIndex: 1 })
// y esta función devuelve la sesión nueva.
//
// Reglas de un reducer, y por qué importan aquí:
//   - Es PURA: con la misma sesión y la misma acción devuelve siempre lo mismo. Nada de
//     Date.now() ni crypto.randomUUID() dentro: los valores aleatorios o de tiempo los pone
//     el componente en la acción. Así se puede probar sin React (activeSessionReducer.test.js).
//   - NO modifica la sesión que recibe: devuelve una copia con el cambio. React compara si
//     el objeto es otro para saber que tiene que repintar y guardar en localStorage.
//
// La forma de la sesión es EXACTAMENTE la que ya se guarda en localStorage (ver
// buildActiveSessionFromWorkout en activeSession.js): una sesión a medias de antes de este
// cambio sigue funcionando después del deploy. El reducer no añade ni quita campos, salvo
// grupoMuscular y tipo al reemplazar un ejercicio (opcionales, bloque 9b) y presetId (bloque 10).


// Cuántas series tendrá el ejercicio que reemplaza a este: las mismas, y al menos 1 (si
// se hubieran quitado todas, el nuevo no tendría ninguna que hacer). La pantalla la usa
// para generar un id por serie antes de llamar al reducer.
export const seriesAlReemplazar = (ejercicio) => Math.max(1, ejercicio.sets.length);

// Devuelve la sesión con un ejercicio cambiado. El resto de ejercicios son los mismos
// objetos (no se copian): solo cambia lo que tiene que cambiar.
const cambiarEjercicio = (sesion, exerciseIndex, cambio) => ({
  ...sesion,
  ejercicios: sesion.ejercicios.map((ej, i) => (i === exerciseIndex ? cambio(ej) : ej)),
});

// Igual, para una serie de un ejercicio.
const cambiarSerie = (sesion, exerciseIndex, setIndex, cambio) =>
  cambiarEjercicio(sesion, exerciseIndex, (ej) => ({
    ...ej,
    sets: ej.sets.map((set, j) => (j === setIndex ? cambio(set) : set)),
  }));

export const sesionReducer = (sesion, accion) => {
  switch (accion.type) {
    // La sesión leída de localStorage al abrir la pantalla.
    case 'cargar':
      return accion.sesion;

    // Escribir en un campo de una serie: { exerciseIndex, setIndex, cambios: { peso } }.
    case 'actualizarSerie':
      return cambiarSerie(sesion, accion.exerciseIndex, accion.setIndex, (set) => ({
        ...set,
        ...accion.cambios,
      }));

    // Marcar o desmarcar una serie. Al marcarla, los campos vacíos se rellenan con la vez
    // anterior (atajo de repetir, 0029) y se apunta cuándo (`completadaEn`, 13c: la hora la pone
    // el componente en `ahora`, en ms); al desmarcarla, lo rellenado se queda y la hora se quita.
    case 'alternarCompletada':
      return cambiarSerie(sesion, accion.exerciseIndex, accion.setIndex, (set) => {
        if (set.completada) {
          const { completadaEn: _completadaEn, ...resto } = set;
          return { ...resto, completada: false };
        }
        return {
          ...set,
          completada: true,
          ...(accion.ahora != null && { completadaEn: new Date(accion.ahora).toISOString() }),
          ...rellenarConAnterior(set, serieAnterior(sesion, accion.exerciseIndex, accion.setIndex)),
        };
      });

    // Cambiar el tipo de una serie al EDITAR el historial (13-4c, columna Tipo): { exerciseIndex,
    // setIndex }. Normal es no tener el campo, como en el servidor. La serie pasa a su grupo
    // (ordenarPorTipo): la pantalla la sigue por su id. En la sesión en curso no se usa (13c-bis:
    // el tipo viene de la rutina o de "+ Calentamiento").
    case 'cambiarTipoSerie':
      return cambiarEjercicio(sesion, accion.exerciseIndex, (ej) => ({
        ...ej,
        sets: ordenarPorTipo(
          ej.sets.map((set, j) => {
            if (j !== accion.setIndex) return set;
            if (esCalentamiento(set)) {
              const { tipoSerie: _tipoSerie, ...resto } = set;
              return resto;
            }
            return { ...set, tipoSerie: 'calentamiento' };
          }),
        ),
      }));

    // Fecha y duración al editar el historial (13-4c): { startTime?, duracionSegundos? }, ya
    // validados por la pantalla (edicionSesion.js).
    case 'editarDatos':
      return {
        ...sesion,
        ...(accion.startTime != null && { startTime: accion.startTime }),
        ...(accion.duracionSegundos != null && { duracionSegundos: accion.duracionSegundos }),
      };

    // Añadir una serie vacía al final de su grupo: { exerciseIndex, id, calentamiento? }. Con
    // `calentamiento` (13c-bis, "+ Calentamiento") va al final del calentamiento, antes de las
    // series. El id lo genera el componente (crypto.randomUUID) para que el reducer siga siendo puro.
    // Vacía, como siempre: al marcarla se rellena con la vez anterior de su tipo.
    case 'añadirSerie': {
      const nueva = { id: accion.id, peso: '', reps: '', completada: false, ...(accion.calentamiento && { tipoSerie: 'calentamiento' }) };
      return cambiarEjercicio(sesion, accion.exerciseIndex, (ej) => ({
        ...ej,
        sets: ordenarPorTipo([...ej.sets, nueva]),
      }));
    }

    case 'quitarSerie':
      return cambiarEjercicio(sesion, accion.exerciseIndex, (ej) => ({
        ...ej,
        sets: ej.sets.filter((_, j) => j !== accion.setIndex),
      }));

    // Lo que devuelve GET /api/sessions/previous-sets (bloque 5): { anteriores }. (En el 13c también
    // heredaba calentamientos de la vez anterior; desde el 13c-bis vienen de la rutina.)
    case 'guardarAnteriores':
      return { ...sesion, anteriores: accion.anteriores };

    // La vez anterior de un ejercicio que entra a mitad de sesión (al reemplazar). Se suma a
    // la que ya había. Si la sesión aún no tiene `anteriores` (la carga inicial falló), no
    // se crea: así la sesión sigue "sin anteriores" y la próxima vez que se abra los pide
    // todos, incluido este.
    case 'añadirAnteriores':
      if (!sesion.anteriores) return sesion;
      return { ...sesion, anteriores: { ...sesion.anteriores, ...accion.anteriores } };

    // Lo que devuelve GET /api/sessions/contexto (13f): la vez anterior, como guardarAnteriores, y los
    // datos del panel de cada ejercicio (compartido/panelDatos.js) en `contexto`.
    // El lugar (bloque 19): el de la última sesión (`ultimoLugarId`) se propone solo si aún no se
    // ha elegido ninguno (`lugarId` undefined); null es "sin lugar" elegido a propósito. Se guarda
    // también aparte, para el "Tu última sesión" de la lista de lugares.
    case 'guardarContexto': {
      const { anteriores, datos, volumen, pesoCorporal, ultimoLugarId } = accion.contexto;
      return {
        ...sesion,
        anteriores,
        contexto: { datos, volumen, pesoCorporal },
        ultimoLugarId: ultimoLugarId ?? null,
        ...(sesion.lugarId === undefined && { lugarId: ultimoLugarId ?? null }),
      };
    }

    // Elegir el lugar de la sesión (bloque 19): un id, o null para "sin lugar".
    case 'elegirLugar':
      return { ...sesion, lugarId: accion.lugarId ?? null };

    // El contexto de un ejercicio que entra a mitad de sesión (al reemplazar o añadir). Se suma al que
    // ya había; si la sesión aún no tiene (la carga inicial falló), no se crea, como en
    // añadirAnteriores: así la próxima vez que se abra lo pide todo.
    case 'añadirContexto': {
      if (!sesion.contexto) return sesion;
      const { anteriores, datos, volumen } = accion.contexto;
      return {
        ...sesion,
        anteriores: { ...sesion.anteriores, ...anteriores },
        contexto: { ...sesion.contexto, datos: { ...sesion.contexto.datos, ...datos }, volumen: { ...volumen, ...sesion.contexto.volumen } },
      };
    }

    // Reemplazar un ejercicio por otro (bloque 6, 0031): el nuevo ocupa el mismo sitio, con
    // el mismo número de series (al menos 1), de cada tipo (13c-bis), y los mismos descansos, y los
    // campos vacíos. Lo hecho del ejercicio anterior se pierde (la pantalla lo confirma antes).
    // Conserva `indicePlan`: al terminar se lee como "Remo en lugar de Jalón".
    // { exerciseIndex, exerciseId, exerciseNombre, grupoMuscular?, tipo?, presetId?, ids: [uno por serie] }
    case 'reemplazarEjercicio':
      return cambiarEjercicio(sesion, accion.exerciseIndex, (ej) => ({
        exerciseId: accion.exerciseId,
        exerciseNombre: accion.exerciseNombre,
        // Grupo y tipo para "Pecho · Máquinas" (bloque 9b), si la acción los trae.
        ...(accion.grupoMuscular && { grupoMuscular: accion.grupoMuscular, tipo: accion.tipo }),
        // Su pictograma (bloque 10). El del ejercicio reemplazado no se hereda.
        ...(accion.presetId && { presetId: accion.presetId }),
        // Solo se puede elegir un ejercicio disponible (el catálogo no deja otros).
        bloqueado: false,
        descansoSegundos: ej.descansoSegundos,
        ...(ej.descansoCalentamientoSegundos != null && { descansoCalentamientoSegundos: ej.descansoCalentamientoSegundos }),
        ...(ej.indicePlan != null && { indicePlan: ej.indicePlan }),
        sets: accion.ids.map((id, j) => ({
          id,
          peso: '',
          reps: '',
          completada: false,
          ...(esCalentamiento(ej.sets[j]) && { tipoSerie: 'calentamiento' }),
        })),
      }));

    // Añadir ejercicios al final de la sesión (bloque 11d). La rutina no cambia, salvo que al
    // terminar se elija "Actualizar la rutina" (13c-bis). Sin `indicePlan`: no estaban en el plan. Cada uno entra con las series vacías que digan sus ids (la pantalla genera
    // SERIES_POR_DEFECTO) y el descanso que traiga la acción.
    // { ejercicios: [{ exerciseId, exerciseNombre, grupoMuscular?, tipo?, presetId?, descansoSegundos, ids }] }
    case 'añadirEjercicios':
      return {
        ...sesion,
        ejercicios: [
          ...sesion.ejercicios,
          ...accion.ejercicios.map((nuevo) => ({
            exerciseId: nuevo.exerciseId,
            exerciseNombre: nuevo.exerciseNombre,
            ...(nuevo.grupoMuscular && { grupoMuscular: nuevo.grupoMuscular, tipo: nuevo.tipo }),
            ...(nuevo.presetId && { presetId: nuevo.presetId }),
            // Como al reemplazar: el buscador solo deja elegir ejercicios disponibles.
            bloqueado: false,
            descansoSegundos: nuevo.descansoSegundos,
            sets: nuevo.ids.map((id) => ({ id, peso: '', reps: '', completada: false })),
          })),
        ],
      };

    // Notas de la sesión (bloque 11d): el texto tal cual se escribe; se recorta al guardar.
    // { texto }
    case 'escribirNotas':
      return { ...sesion, notas: accion.texto };

    // "La nota de la última vez" (bloque 11d), lo que devuelve GET /api/sessions/previous-note:
    // { texto, fecha } o null. Como `anteriores`, se pide una vez y se guarda en la sesión:
    // null significa "ya se pidió y no hay"; sin el campo, "aún no se ha pedido".
    // { notaAnterior }
    case 'guardarNotaAnterior':
      return { ...sesion, notaAnterior: accion.notaAnterior };

    // Cambiar el orden de los ejercicios arrastrando (bloque 9b): { desde, hasta }.
    case 'moverEjercicio':
      return { ...sesion, ejercicios: moverElemento(sesion.ejercicios, accion.desde, accion.hasta) };

    default:
      // Una acción desconocida es un error de programación: mejor verlo que ignorarlo.
      throw new Error(`Acción desconocida en sesionReducer: ${accion.type}`);
  }
};


// ---------------------------------------------------------------------------
// Resumen y guardado (bloque 12: antes, dentro de pages/ActiveSession).

// Ejercicios con alguna serie hecha y series hechas en total.
export const calcularResumen = (session) => {
  let ejerciciosCompletados = 0;
  let setsCompletados = 0;
  for (const ej of session.ejercicios) {
    const completadosEjercicio = ej.sets.filter((s) => s.completada).length;
    if (completadosEjercicio > 0) {
      ejerciciosCompletados += 1;
      setsCompletados += completadosEjercicio;
    }
  }
  return { ejerciciosCompletados, setsCompletados };
};

// Lo que se envía a POST /api/sessions: solo las series hechas de los ejercicios que siguen
// existiendo (idsBorrados: Set de los que ya no), con peso y reps como números y el RPE solo si se
// eligió. El tipo y la hora de completarla (13c), solo si los tiene: una serie normal no lleva
// tipoSerie. `ahora` (ms) da la duración. Las notas vacías no se envían.
// `conLugar`: la preferencia del lugar (bloque 19) efectiva. Apagada, el lugar propuesto no se envía:
// lo que no se ve no se guarda.
export const construirEnvio = (session, { idsBorrados = new Set(), ahora, conLugar = false }) => ({
  nombre: session.nombre,
  workoutId: session.workoutId,
  fecha: new Date(session.startTime).toISOString(),
  duracionSegundos: Math.floor((ahora - session.startTime) / 1000),
  // Vacía o solo espacios: no se envía (el servidor tampoco la guardaría).
  notas: session.notas?.trim() || undefined,
  ...(conLugar && session.lugarId && { lugarId: session.lugarId }),
  ejercicios: session.ejercicios
    .filter((ej) => ej.sets.some((s) => s.completada))
    .filter((ej) => !idsBorrados.has(ej.exerciseId))
    .map((ej) => ({
      exerciseId: ej.exerciseId,
      sets: ej.sets
        .map((s, idx) => ({
          numeroSerie: idx + 1,
          peso: Number(String(s.peso).replace(',', '.')) || 0,
          reps: Number(s.reps) || 0,
          // Solo si se eligió (bloque 5c): vacío no se envía y el servidor no guarda nada.
          ...(s.rpe != null && { rpe: s.rpe }),
          ...(s.tipoSerie && { tipoSerie: s.tipoSerie }),
          ...(s.completadaEn && { completadaEn: s.completadaEn }),
          completada: s.completada,
        }))
        .filter((s) => s.completada)
        .map(({ completada: _completada, ...resto }) => resto),
    })),
});

// ---------------------------------------------------------------------------
// Reemplazar y añadir ejercicios (bloques 6 y 11d; aquí desde el 12 para la web y la app). Arman
// la acción del reducer con un ejercicio del catálogo; los ids los da `crearId`.

// Reemplazar el ejercicio de la posición `exerciseIndex` por `nuevo` (del catálogo): mismas series
// (al menos 1) y mismo descanso, campos vacíos.
export const accionReemplazar = (sesion, exerciseIndex, nuevo, crearId) => ({
  type: "reemplazarEjercicio",
  exerciseIndex,
  exerciseId: nuevo._id,
  exerciseNombre: nuevo.nombre,
  grupoMuscular: nuevo.grupoMuscular,
  tipo: nuevo.tipo,
  presetId: nuevo.presetId,
  ids: Array.from({ length: seriesAlReemplazar(sesion.ejercicios[exerciseIndex]) }, crearId),
});

// Añadir `nuevos` (del catálogo) al final, con las series y el descanso por defecto (los mismos
// que en una rutina nueva).
export const accionAñadir = (nuevos, crearId) => ({
  type: "añadirEjercicios",
  ejercicios: nuevos.map((ex) => ({
    exerciseId: ex._id,
    exerciseNombre: ex.nombre,
    grupoMuscular: ex.grupoMuscular,
    tipo: ex.tipo,
    presetId: ex.presetId,
    descansoSegundos: DESCANSO_POR_DEFECTO,
    ids: Array.from({ length: SERIES_POR_DEFECTO }, crearId),
  })),
});
