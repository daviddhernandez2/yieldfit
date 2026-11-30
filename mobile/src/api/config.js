import Constants from 'expo-constants';
import { validarUrlApi } from './urlApi.js';

// URL de la API para esta compilación (bloque 12a). La variante ("desarrollo" o "produccion") la
// decide app.config.js al compilar; la URL, mobile/.env (EXPO_PUBLIC_API_URL). Expo copia las
// variables EXPO_PUBLIC_ dentro de la app al empaquetarla: no son secretas (como VITE_ en la web).
// Si la URL no vale para la variante (p. ej. producción en desarrollo), configApi.ok es false y la
// app enseña el motivo en vez de arrancar (app/_layout.jsx).
const variante = Constants.expoConfig?.extra?.variante ?? 'desarrollo';

export const configApi = { variante, ...validarUrlApi(process.env.EXPO_PUBLIC_API_URL, variante) };
