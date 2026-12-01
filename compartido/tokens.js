// Tokens del design system para la app móvil (bloque 12a), sacados de compartido/tokens.json.
//
// tokens.json es la exportación del design system (el artefacto de claude.ai, fuente de verdad del
// diseño). La web lo copia en client/src/styles/variables.css como variables CSS; la app no puede
// usar CSS, así que necesita los mismos valores como un objeto de JavaScript. Para no copiarlos a
// mano (y que un día no coincidan), esta función los convierte y un script escribe el resultado en
// mobile/src/tema/tokens.js (`npm run tokens`, desde mobile/). La prueba tokens.test.js comprueba
// que variables.css, tokens.json y ese archivo dicen lo mismo.
//
// Qué cambia al pasar de CSS a React Native:
//   - Tamaños: React Native no entiende "rem" ni "px", solo números (puntos de pantalla). 1rem = 16.
//   - Colores: los mismos textos (#3ef87e, rgba(...)); React Native los entiende igual.
//   - Referencias: en tokens.json, "{surface-0}" significa "el valor de surface-0"; se resuelven.
//   - Nombres: en camelCase y sin el prefijo del grupo (color-text-muted → color.textMuted).
//   - Sombras y transiciones no se traducen: React Native las escribe de otra forma (elevation,
//     Animated). Se decidirán cuando la app las necesite.
//   - Tema: la app usa el tema Premium, el único de la web (DECISIONS 0047 y 0048).

const TEMA = 'premium';
const PX_POR_REM = 16;

// "color-text-muted" → "textMuted"; "space-xs" → "xs". El prefijo es el del grupo.
const nombreCorto = (nombre, prefijo) =>
  nombre.replace(new RegExp(`^${prefijo}-`), '').replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// "0.75rem" → 12; "8px" → 8; "999px" → 999. Otra cosa (p. ej. "400") se devuelve como número si lo es.
export const aNumero = (valor) => {
  const texto = String(valor).trim();
  const rem = texto.match(/^(-?\d*\.?\d+)rem$/);
  if (rem) return Math.round(parseFloat(rem[1]) * PX_POR_REM * 100) / 100;
  const px = texto.match(/^(-?\d*\.?\d+)px$/);
  if (px) return parseFloat(px[1]);
  if (/^-?\d*\.?\d+$/.test(texto)) return parseFloat(texto);
  throw new Error(`No sé convertir "${valor}" a número`);
};

// Valor de un token para el tema: los colores llevan { dark, premium }; el resto, el valor tal cual.
const valorDelTema = (token) =>
  token.value && typeof token.value === 'object' ? token.value[TEMA] : token.value;

// Resuelve "{surface-0}" con el valor de ese token (y si ese también es una referencia, sigue).
const resolver = (valor, porNombre, visto = new Set()) => {
  const ref = typeof valor === 'string' && valor.match(/^\{([a-z0-9-]+)\}$/);
  if (!ref) return valor;
  if (visto.has(ref[1]) || !porNombre.has(ref[1])) throw new Error(`Referencia no válida: ${valor}`);
  visto.add(ref[1]);
  return resolver(porNombre.get(ref[1]), porNombre, visto);
};

// tokens.json → { color, espacio, radio, letra, peso, fuente } listo para React Native.
export const tokensParaApp = (json) => {
  const porNombre = new Map(json.color.tokens.map((t) => [t.name, valorDelTema(t)]));
  const color = {};
  for (const t of json.color.tokens) {
    // Los colores de superficie y la escala verde no llevan "color-" delante: se quedan como están.
    const clave = t.name.startsWith('color-') ? nombreCorto(t.name, 'color') : nombreCorto(t.name, '');
    color[clave] = resolver(valorDelTema(t), porNombre);
  }
  const grupo = (lista, prefijo, convertir) =>
    Object.fromEntries(lista.map((t) => [nombreCorto(t.name, prefijo), convertir(t.value)]));
  return {
    color,
    espacio: grupo(json.spacing.tokens, 'space', aNumero),
    radio: grupo(json.radius.tokens, 'radius', aNumero),
    letra: grupo(json.fontSize.tokens, 'font-size', aNumero),
    // React Native quiere el peso como texto ("500"), igual que el CSS.
    peso: grupo(json.fontWeight.tokens, 'font-weight', (v) => String(v)),
    // Duraciones de movimiento en milisegundos (bloque 12c), para Animated: rapido (pulsado,
    // cambios de color) y overlay (diálogos, hojas y avisos al entrar). La curva ease-standard se
    // escribe en la app con Easing.bezier, que no se puede guardar en un JSON.
    movimiento: Object.fromEntries(
      json.transition.tokens
        .filter((t) => t.name.startsWith('duration-'))
        .map((t) => [t.name === 'duration-fast' ? 'rapido' : nombreCorto(t.name, 'duration'), parseInt(t.value, 10)]),
    ),
  };
};
