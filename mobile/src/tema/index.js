// Tema de la app (bloque 12a): los tokens generados desde el design system y las fuentes.
// Las pantallas importan de aquí, nunca valores sueltos (como variables.css en la web).
import { tokens } from './tokens.js';

export { tokens };

// Geist y Geist Mono, cargadas en app/_layout.jsx con expo-font. Son la misma familia que la web,
// pero en TTF (de Google Fonts): la web usa woff2 de fontsource, que React Native no sabe leer.
//
// En React Native, una fuente propia NO se combina bien con fontWeight (Android la ignora): cada
// peso es un archivo distinto con su nombre. Por eso, en vez de fontWeight, se elige la familia
// del peso con `fuente(peso)`.
export const FUENTES = {
  Geist_400Regular: 'Geist_400Regular',
  Geist_500Medium: 'Geist_500Medium',
  Geist_600SemiBold: 'Geist_600SemiBold',
  GeistMono_400Regular: 'GeistMono_400Regular',
};

const PORPESO = {
  [tokens.peso.regular]: FUENTES.Geist_400Regular,
  [tokens.peso.medium]: FUENTES.Geist_500Medium,
  [tokens.peso.bold]: FUENTES.Geist_600SemiBold,
};

// fuente('500') → { fontFamily: 'Geist_500Medium' }. Sin peso, la normal.
export const fuente = (peso = tokens.peso.regular) => ({ fontFamily: PORPESO[peso] ?? FUENTES.Geist_400Regular });

// Cifras y datos técnicos (Geist Mono), como --font-mono en la web.
export const fuenteMono = { fontFamily: FUENTES.GeistMono_400Regular };

// La curva ease-standard del design system (cubic-bezier(0.2, 0.8, 0.2, 1)) para Animated: todo lo
// que entra o cambia de estado. Las duraciones, en tokens.movimiento (rapido, overlay).
export const curvaEstandar = (Easing) => Easing.bezier(0.2, 0.8, 0.2, 1);
