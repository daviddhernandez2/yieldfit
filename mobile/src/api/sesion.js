import * as SecureStore from 'expo-secure-store';
import { Directory, File, Paths } from 'expo-file-system';
import { vigilarPeticion } from '@compartido/despertar.js';
import { crearClienteApi } from './clienteApi.js';
import { crearCacheLecturas } from './cacheLecturas.js';
import { configApi } from './config.js';

// El cliente de la API de la app, montado con las piezas de verdad (bloque 12a):
//   - fetch: el de React Native, vigilado: si una petición tarda más de 4 s, la app enseña el aviso
//     "despertando el servidor" (compartido/despertar.js, como los interceptores de la web; 12c);
//   - almacén: expo-secure-store, que guarda en el Keychain (iOS) o con una clave del Keystore
//     (Android). Lo que se guarda ahí sobrevive a cerrar la app, pero no a desinstalarla.
//     WHEN_UNLOCKED_THIS_DEVICE_ONLY: solo se puede leer con el móvil desbloqueado y no viaja a
//     las copias de iCloud ni a otro móvil (un token de sesión no debe copiarse).
const opciones = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

//   - cache (bloque 14): la caché de lecturas (cacheLecturas.js), un archivo por lectura en la carpeta
//     "lecturas" de los documentos de la app. Documentos y no la caché del sistema, que iOS puede
//     vaciar para hacer sitio justo cuando más falta haría (sin red). No es secreto (rutinas, series),
//     así que no va en el Keychain.
const carpeta = () => new Directory(Paths.document, 'lecturas');
const archivo = (nombre) => new File(carpeta(), `${nombre}.json`);
const cache = crearCacheLecturas({
  almacen: {
    leer: async (nombre) => (archivo(nombre).exists ? archivo(nombre).text() : null),
    guardar: async (nombre, texto) => {
      carpeta().create({ intermediates: true, idempotent: true });
      const f = archivo(nombre);
      if (!f.exists) f.create();
      await f.write(texto);
    },
    borrar: async (nombre) => {
      if (archivo(nombre).exists) archivo(nombre).delete();
    },
    borrarTodo: async () => {
      if (carpeta().exists) carpeta().delete();
    },
  },
});

export const api = crearClienteApi({
  fetch: async (...args) => {
    const terminar = vigilarPeticion();
    try {
      return await fetch(...args);
    } finally {
      terminar();
    }
  },
  almacen: {
    leer: (clave) => SecureStore.getItemAsync(clave, opciones),
    guardar: (clave, valor) => SecureStore.setItemAsync(clave, valor, opciones),
    borrar: (clave) => SecureStore.deleteItemAsync(clave, opciones),
  },
  urlBase: configApi.url,
  cache,
});
