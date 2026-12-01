import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { urlDeLaVariante, validarUrlApi, varianteDeLaApp } from './urlApi.js';

// URL de la API para esta compilación (bloque 12a). La variante ("desarrollo" o "produccion") la
// decide app.config.js al compilar. En desarrollo, la URL sale de mobile/.env (EXPO_PUBLIC_API_URL;
// Expo copia las variables EXPO_PUBLIC_ dentro de la app: no son secretas, como VITE_ en la web).
// En producción es fija: https://api.yieldfit.app/api (urlApi.js).
// Si la URL no vale para la variante (p. ej. producción en desarrollo), configApi.ok es false y la
// app enseña el motivo en vez de arrancar (app/_layout.jsx).
// La variante la decide el identificador nativo de la app instalada y no solo la configuración
// empaquetada: en la compilación 1 de TestFlight esa configuración salió de desarrollo (urlApi.js).
const variante = varianteDeLaApp(Application.applicationId, Constants.expoConfig?.extra?.variante);

export const configApi = { variante, ...validarUrlApi(urlDeLaVariante(variante, process.env.EXPO_PUBLIC_API_URL), variante) };
