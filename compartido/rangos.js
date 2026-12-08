// Rangos del progreso de los grupos del Dashboard (bloque 9, DECISIONS.md 0034). Estaba en
// client/src/utils/grupos.js; en compartido/ desde el 12c, para el Dashboard de la app.
//
// Desde el bloque 9d (0052) la lista de rangos (1S … Total) la da el servidor
// (GET /api/dashboard/catalogo) y el rango elegido se guarda en el widget, en el servidor. Aquí
// solo queda traducir un rango a la fecha desde la que se pide el progreso: depende del reloj
// del dispositivo, así que se calcula en el cliente.

// Fecha de inicio de un rango (ISO), o undefined para "Total" (o un valor desconocido: todo el
// historial). `ahora` se pasa para poder probarlo con una fecha fija.
export const desdeDeRango = (valor, ahora = new Date()) => {
  const fecha = new Date(ahora);
  switch (valor) {
    case '1S':
      fecha.setDate(fecha.getDate() - 7);
      break;
    case '1M':
      fecha.setMonth(fecha.getMonth() - 1);
      break;
    // 3M y 6M solo los usa la sección Fuerza (13e; compartido/fuerza.js → PERIODOS_FUERZA).
    case '3M':
      fecha.setMonth(fecha.getMonth() - 3);
      break;
    case '6M':
      fecha.setMonth(fecha.getMonth() - 6);
      break;
    case '1A':
      fecha.setFullYear(fecha.getFullYear() - 1);
      break;
    case '5A':
      fecha.setFullYear(fecha.getFullYear() - 5);
      break;
    case '10A':
      fecha.setFullYear(fecha.getFullYear() - 10);
      break;
    default:
      return undefined; // TOTAL
  }
  return fecha.toISOString();
};
