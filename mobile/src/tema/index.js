// Tema de la app (bloque 12a): los tokens generados desde el design system y las fuentes.
// Las pantallas importan de aquí, nunca valores sueltos (como variables.css en la web).
import { tokens } from './tokens.js';

export { tokens };

// Maquetación de las pantallas (bloque 12e): las medidas que la web usa en el móvil, para que la app
// no se vea más apretada. Son elecciones de token, no tokens nuevos (por eso no van en tokens.json):
//   - margen: el relleno de la página (.main de components/Layout: --space-lg);
//   - secciones: entre la cabecera y los bloques de una página (.page de cada página: gap --space-lg);
//   - tarjetas: entre las tarjetas de una lista (las listas de Historial, Rutinas y la sesión: --space-md);
//   - formulario y seccion: los huecos de los formularios de rutina y de grupo.
export const MAQUETA = {
  margen: tokens.espacio.lg,
  secciones: tokens.espacio.lg,
  tarjetas: tokens.espacio.md,
  // Formularios de rutina y de grupo (styles/paginaFormulario.module.css): entre secciones (.form)
  // y dentro de una sección, entre el título y lo demás (.section).
  formulario: tokens.espacio.xl,
  seccion: tokens.espacio.md,
};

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
