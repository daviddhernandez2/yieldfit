import * as SecureStore from 'expo-secure-store';
import { vigilarPeticion } from '@compartido/despertar.js';
import { crearClienteApi } from './clienteApi.js';
import { configApi } from './config.js';

// El cliente de la API de la app, montado con las piezas de verdad (bloque 12a):
//   - fetch: el de React Native, vigilado: si una petición tarda más de 4 s, la app enseña el aviso
//     "despertando el servidor" (compartido/despertar.js, como los interceptores de la web; 12c);
//   - almacén: expo-secure-store, que guarda en el Keychain (iOS) o con una clave del Keystore
//     (Android). Lo que se guarda ahí sobrevive a cerrar la app, pero no a desinstalarla.
//     WHEN_UNLOCKED_THIS_DEVICE_ONLY: solo se puede leer con el móvil desbloqueado y no viaja a
//     las copias de iCloud ni a otro móvil (un token de sesión no debe copiarse).
const opciones = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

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
});
