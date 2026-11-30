import Constants from 'expo-constants';
import { urlDeLaVariante, validarUrlApi } from './urlApi.js';

// URL de la API para esta compilación (bloque 12a). La variante ("desarrollo" o "produccion") la
// decide app.config.js al compilar. En desarrollo, la URL sale de mobile/.env (EXPO_PUBLIC_API_URL;
// Expo copia las variables EXPO_PUBLIC_ dentro de la app: no son secretas, como VITE_ en la web).
// En producción es fija: https://api.yieldfit.app/api (urlApi.js).
// Si la URL no vale para la variante (p. ej. producción en desarrollo), configApi.ok es false y la
// app enseña el motivo en vez de arrancar (app/_layout.jsx).
const variante = Constants.expoConfig?.extra?.variante ?? 'desarrollo';

export const configApi = { variante, ...validarUrlApi(urlDeLaVariante(variante, process.env.EXPO_PUBLIC_API_URL), variante) };
