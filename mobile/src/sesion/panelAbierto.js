import * as SecureStore from 'expo-secure-store';

// Si el panel de datos de la sesión (13f) se dejó abierto, para todos los ejercicios y entre
// sesiones (como yieldfit_panel_datos_abierto en la web). Va en expo-secure-store, como el descanso:
// es el almacén que la app ya tiene y evita añadir AsyncStorage para un dato tan pequeño. Se olvida
// al cerrar sesión o eliminar la cuenta (limpiarMovil, en Perfil). Sin poder leerlo, plegado.
const CLAVE = 'panel-datos-abierto';
const opciones = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const panelAbierto = {
  leer: async () => (await SecureStore.getItemAsync(CLAVE, opciones).catch(() => null)) === '1',
  guardar: (abierto) => SecureStore.setItemAsync(CLAVE, abierto ? '1' : '0', opciones).catch(() => {}),
  olvidar: () => SecureStore.deleteItemAsync(CLAVE, opciones).catch(() => {}),
};
