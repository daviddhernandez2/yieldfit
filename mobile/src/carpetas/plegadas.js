import * as SecureStore from 'expo-secure-store';

// Qué carpetas de Entrenar están plegadas en ESTE móvil (bloque 16), como
// client/src/utils/carpetasPlegadas.js en la web: una lista de ids. Empiezan abiertas; solo se
// recuerdan las que se pliegan. Va en expo-secure-store, como el panel de datos (panelAbierto.js),
// y se olvida al cerrar sesión o eliminar la cuenta (limpiarMovil, en Perfil).
const CLAVE = 'carpetas-plegadas';
const opciones = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const plegadas = {
  leer: async () => {
    try {
      const lista = JSON.parse((await SecureStore.getItemAsync(CLAVE, opciones)) ?? '[]');
      return Array.isArray(lista) ? lista.filter((x) => typeof x === 'string') : [];
    } catch {
      return []; // sin poder leerlo, todas abiertas
    }
  },
  guardar: (lista) => SecureStore.setItemAsync(CLAVE, JSON.stringify(lista), opciones).catch(() => {}),
  olvidar: () => SecureStore.deleteItemAsync(CLAVE, opciones).catch(() => {}),
};
