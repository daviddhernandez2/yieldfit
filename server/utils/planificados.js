// Validación de lo que llega a /api/planificados (bloque 8c). Pura, sin base de datos: pruebas en
// planificados.test.js. El controlador comprueba después lo que sí necesita la base (que la rutina
// sea del usuario y el límite de planes).
import { diaUTC, diaUTCDe } from '../../compartido/pesoCorporal.js';
import { diasRepetidos, MAX_NOTA_PLAN, SEMANAS_REPETIR } from '../../compartido/planificador.js';

// Lo más que puede pedir el calendario de una vez: un año y un poco (la vista de año).
export const MAX_DIAS_RANGO = 400;
// Próximos (y el widget) piden los primeros N desde hoy.
export const MAX_LIMITE = 10;

const error = (message) => ({ error: message });

// El primer día que se puede planificar o al que se puede mover un plan: ayer en UTC. "Hoy" depende
// de la zona del usuario, y en América por la tarde ya es mañana en UTC; con un día de margen, su
// hoy siempre entra (como el peso corporal, que no deja registrar días futuros con el mismo margen).
// Lo que sí se rechaza es planificar en el pasado: el calendario no lo ofrece.
export const primerDiaPermitido = (ahora = new Date()) => {
  const dia = diaUTCDe(ahora);
  dia.setUTCDate(dia.getUTCDate() - 1);
  return dia;
};

const leerDiaFuturo = (texto, ahora) => {
  const dia = diaUTC(texto);
  if (!dia) return error('La fecha no es válida (AAAA-MM-DD)');
  if (dia < primerDiaPermitido(ahora)) return error('No se puede planificar un día que ya ha pasado');
  return { dia };
};

const leerNota = (nota) => {
  if (nota === undefined || nota === null) return { nota: undefined };
  if (typeof nota !== 'string') return error('La nota tiene que ser un texto');
  const limpia = nota.trim();
  if (limpia.length > MAX_NOTA_PLAN) return error(`La nota no puede superar los ${MAX_NOTA_PLAN} caracteres`);
  return { nota: limpia || undefined };
};

// POST { fecha, workoutId, nota?, semanas? } → { fechas: [Date], workoutId, nota } o { error }.
// semanas: 1 (un día suelto, por defecto) o de 2 a 12 (repetir cada semana).
export const leerPlanNuevo = (body, ahora = new Date()) => {
  const { fecha, workoutId, nota, semanas = 1 } = body ?? {};
  const dia = leerDiaFuturo(fecha, ahora);
  if (dia.error) return dia;
  if (typeof workoutId !== 'string' || !/^[a-f\d]{24}$/i.test(workoutId)) return error('Elige una rutina');
  if (!Number.isInteger(semanas) || semanas < 1 || semanas > SEMANAS_REPETIR.max) {
    return error(`Se puede repetir de 1 a ${SEMANAS_REPETIR.max} semanas`);
  }
  const leida = leerNota(nota);
  if (leida.error) return leida;
  const fechas = diasRepetidos(fecha.trim(), semanas).map(diaUTC);
  return { fechas, workoutId, nota: leida.nota };
};

// PATCH { fecha?, nota? } → { cambios: { fecha?, nota? }, quitarNota } o { error }. Mover un plan
// es cambiar su fecha; una nota vacía la quita.
export const leerCambioPlan = (body, ahora = new Date()) => {
  const { fecha, nota } = body ?? {};
  if (fecha === undefined && nota === undefined) return error('No hay nada que cambiar');
  const cambios = {};
  if (fecha !== undefined) {
    const dia = leerDiaFuturo(fecha, ahora);
    if (dia.error) return dia;
    cambios.fecha = dia.dia;
  }
  let quitarNota = false;
  if (nota !== undefined) {
    const leida = leerNota(nota);
    if (leida.error) return leida;
    if (leida.nota === undefined) quitarNota = true;
    else cambios.nota = leida.nota;
  }
  return { cambios, quitarNota };
};

// GET ?desde&hasta (un rango, para el calendario) o ?desde&limite (los primeros, para Próximos).
// → { desde, hasta?, limite? } o { error }.
export const leerConsulta = (query) => {
  const desde = diaUTC(query?.desde);
  if (!desde) return error('desde tiene que ser una fecha (AAAA-MM-DD)');
  if (query.hasta !== undefined) {
    const hasta = diaUTC(query.hasta);
    const dias = hasta ? (hasta - desde) / (24 * 60 * 60 * 1000) : NaN;
    if (!(dias > 0 && dias <= MAX_DIAS_RANGO)) {
      return error(`hasta tiene que ser posterior a desde y como mucho ${MAX_DIAS_RANGO} días después`);
    }
    return { desde, hasta };
  }
  const limite = Number(query.limite);
  if (!Number.isInteger(limite) || limite < 1 || limite > MAX_LIMITE) {
    return error(`Pide un rango (hasta) o los primeros (limite, de 1 a ${MAX_LIMITE})`);
  }
  return { desde, limite };
};
