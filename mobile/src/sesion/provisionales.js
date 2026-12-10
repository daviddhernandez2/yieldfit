import { mejor1RMDeSets } from '../../../compartido/unaRM.js'; // relativa: la prueba corre con node, sin el alias

// Récords provisionales (bloque 14, tarjeta Sin conexión): los de un entreno que se ha terminado sin
// red y espera en la bandeja. Los definitivos los marca el servidor al subirlo (utils/records.js) y
// sustituyen a estos; aquí se hace la misma cuenta con lo que el móvil ya tiene:
//   - el mejor 1RM de cada ejercicio de fuerza del envío (compartido/unaRM.js, sin calentamientos y
//     con el peso corporal en dominadas y fondos);
//   - la marca que había: el record1RM que trajo el contexto de la sesión al empezar, o el mejor de
//     los entrenos que ya esperan en la bandeja, si alguno la superó.
// Como en el servidor, la primera marca de un ejercicio no es récord (no hay nada que batir).
//
// sesion: la sesión en curso (nombres y contexto); envio: lo que se va a enviar; anteriores: las
// entradas de la bandeja de antes, con sus `mejores`. Devuelve { records, mejores }:
//   records: [{ exerciseId, nombre, anterior, nuevo }] (la forma de recordsDeSesion, compartido/);
//   mejores: { <exerciseId>: 1RM } de este entreno, para los que vengan detrás.
export const recordsProvisionales = (sesion, envio, anteriores = []) => {
  const datos = sesion?.contexto?.datos ?? {};
  const pesoCorporal = sesion?.contexto?.pesoCorporal ?? null;
  const nombres = new Map((sesion?.ejercicios ?? []).map((ej) => [ej.exerciseId, ej.exerciseNombre]));
  const records = [];
  const mejores = {};
  for (const ej of envio.ejercicios) {
    const dato = datos[ej.exerciseId];
    if (!dato) continue; // cardio, o una sesión sin contexto (empezada sin red y sin copia)
    if (dato.sumaPesoCorporal && pesoCorporal === null) continue; // sin peso, su 1RM no significa nada
    const nuevo = mejor1RMDeSets(ej.sets, dato.sumaPesoCorporal ? pesoCorporal : 0);
    if (!(nuevo > 0)) continue;
    mejores[ej.exerciseId] = nuevo;
    const previas = anteriores.map((a) => a.mejores?.[ej.exerciseId]).filter((v) => v > 0);
    const marca = [dato.record1RM, ...previas].filter((v) => v > 0);
    if (marca.length === 0) continue;
    const anterior = Math.max(...marca);
    if (nuevo > anterior) records.push({ exerciseId: ej.exerciseId, nombre: nombres.get(ej.exerciseId) ?? '', anterior, nuevo });
  }
  return { records, mejores };
};
