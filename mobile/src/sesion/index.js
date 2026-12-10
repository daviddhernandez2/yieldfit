import { File, Paths } from 'expo-file-system';
import { api } from '@/api/sesion.js';
import { leerUsuario } from '@/datos/usuario.js';
import { crearGuardado } from './guardado.js';

// La sesión en curso montada con las piezas de verdad (bloque 12). La lógica, en guardado.js (con
// sus pruebas); aquí solo el archivo y el id de cada serie.
//
// Un archivo en la carpeta de documentos de la app: sobrevive a cerrarla y a reiniciar el móvil, y
// el sistema no lo borra para hacer sitio (la caché sí podría). No es secreto (series y pesos), así
// que no va en el Keychain, que además es para datos pequeños.
const archivo = () => new File(Paths.document, 'sesion-en-curso.json');

// Las escrituras van en fila: cada tecla en un campo cambia la sesión, y dos escrituras a la vez
// podrían terminar en desorden y dejar en el archivo la penúltima.
let cola = Promise.resolve();
const enFila = (tarea) => {
  cola = cola.then(tarea, tarea);
  return cola;
};

// La bandeja de salida (bloque 14): los entrenos terminados sin red, en otro archivo de la misma
// carpeta y en la misma fila.
const archivoBandeja = () => new File(Paths.document, 'bandeja-salida.json');

// El clienteId de cada entreno (bloque 14): la hora y dos trozos al azar. No tiene que ser secreto,
// solo no repetirse entre los entrenos de un usuario; el servidor exige 8 a 64 de [A-Za-z0-9_-].
const azar = () => Math.random().toString(36).slice(2, 10);
const crearClienteId = () => `${Date.now().toString(36)}-${azar()}-${azar()}`;

export const guardado = crearGuardado({
  api,
  usuario: () => leerUsuario()?._id ?? null,
  crearClienteId,
  bandeja: {
    leer: () => enFila(async () => (archivoBandeja().exists ? archivoBandeja().text() : null)),
    guardar: (texto) =>
      enFila(async () => {
        const f = archivoBandeja();
        if (!f.exists) f.create();
        await f.write(texto);
      }),
  },
  almacen: {
    leer: () => enFila(async () => (archivo().exists ? archivo().text() : null)),
    guardar: (texto) =>
      enFila(async () => {
        const f = archivo();
        if (!f.exists) f.create();
        await f.write(texto);
      }),
    borrar: () =>
      enFila(async () => {
        const f = archivo();
        if (f.exists) f.delete();
      }),
  },
});

// El borrador de editar una sesión del historial (13-4c, app/editar-sesion.jsx), en otro archivo
// de la misma carpeta: si la app se cierra a medias, al volver a editar esa sesión se recupera.
// { sesionId, inicial, sesion, campos }. En la misma fila que la sesión en curso.
const archivoEdicion = () => new File(Paths.document, 'edicion-en-curso.json');
export const borradorEdicion = {
  leer: () =>
    enFila(async () => {
      const f = archivoEdicion();
      if (!f.exists) return null;
      try {
        return JSON.parse(await f.text());
      } catch {
        f.delete(); // roto (corte a mitad de escribir): mejor sin borrador que bloqueado
        return null;
      }
    }),
  guardar: (borrador) =>
    enFila(async () => {
      const f = archivoEdicion();
      if (!f.exists) f.create();
      await f.write(JSON.stringify(borrador));
    }),
  borrar: () =>
    enFila(async () => {
      const f = archivoEdicion();
      if (f.exists) f.delete();
    }),
};

// Id local de cada serie (la clave de su fila). React Native no trae crypto.randomUUID; basta con
// que no se repita dentro de una sesión.
let contador = 0;
export const crearId = () => `${Date.now().toString(36)}-${(contador++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
