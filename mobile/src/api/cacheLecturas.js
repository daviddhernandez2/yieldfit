// Caché de lecturas de la app (bloque 14, decisión A de David): la última respuesta buena de cada
// GET, para enseñarla sin red con su hora ("Sin conexión · datos de las 10:32").
//
// Cada respuesta va en su propio archivo (unas pocas pesan: el historial, las estadísticas), y un
// índice pequeño dice de qué ruta es cada archivo y cuándo se guardó. El índice sirve para dos
// cosas: no tener que abrir archivos para saber qué hay, y poner un tope (MAX_ENTRADAS). Sin tope,
// las rutas que cambian con la fecha (el calendario de cada mes, el historial por páginas) llenarían
// el móvil con los años; con él, al pasarse se borran las más antiguas.
//
// Las entradas son de un usuario: la clave lleva su id, así que otra cuenta en el mismo móvil nunca
// ve lo de la anterior (y al cerrar sesión se borra todo; clienteApi.js).
//
// Como clienteApi.js, recibe sus piezas para probarse con node (cacheLecturas.test.js):
//   almacen: { leer(nombre) → texto | null, guardar(nombre, texto), borrar(nombre), borrarTodo() }
//            (en la app, archivos de una carpeta; src/api/sesion.js)

export const MAX_ENTRADAS = 200;
const INDICE = 'indice';

// Un nombre de archivo corto y fijo para cada clave (FNV-1a de 32 bits, en base 36). No hace falta
// que sea criptográfico: si dos claves dieran el mismo nombre, el archivo guarda su clave y leer lo
// comprueba, así que nunca se devuelve lo de otra ruta.
const nombreDe = (clave) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < clave.length; i++) {
    h ^= clave.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `l${h.toString(36)}`;
};

export const crearCacheLecturas = ({ almacen, max = MAX_ENTRADAS }) => {
  // El índice, { nombre: hora }, se lee una vez y luego vive en memoria.
  let indice = null;
  const cargarIndice = async () => {
    if (indice) return indice;
    try {
      indice = JSON.parse((await almacen.leer(INDICE)) ?? '{}');
    } catch {
      indice = {}; // roto (corte a mitad de escribir): se empieza de cero, no se bloquea
    }
    return indice;
  };

  // Las escrituras van en fila, como la sesión en curso: dos a la vez podrían dejar en el índice
  // la penúltima versión.
  let cola = Promise.resolve();
  const enFila = (tarea) => (cola = cola.then(tarea, tarea));

  return {
    // { cuerpo, hora } de la última respuesta buena de esa clave, o null.
    leer: async (clave) => {
      const nombre = nombreDe(clave);
      if (!(await cargarIndice())[nombre]) return null;
      try {
        const entrada = JSON.parse((await almacen.leer(nombre)) ?? 'null');
        return entrada?.clave === clave ? { cuerpo: entrada.cuerpo, hora: entrada.hora } : null;
      } catch {
        return null;
      }
    },

    guardar: (clave, cuerpo, hora) =>
      enFila(async () => {
        const nombre = nombreDe(clave);
        const ind = await cargarIndice();
        await almacen.guardar(nombre, JSON.stringify({ clave, cuerpo, hora }));
        ind[nombre] = hora;
        // Por encima del tope, fuera las más antiguas (casi siempre, una).
        const sobran = Object.entries(ind).sort((a, b) => a[1] - b[1]).slice(0, Math.max(0, Object.keys(ind).length - max));
        for (const [viejo] of sobran) {
          delete ind[viejo];
          await almacen.borrar(viejo);
        }
        await almacen.guardar(INDICE, JSON.stringify(ind));
      }),

    borrarTodo: () =>
      enFila(async () => {
        indice = {};
        await almacen.borrarTodo();
      }),
  };
};
