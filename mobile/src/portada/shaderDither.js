/*!
 * Shader del fondo Dither de la portada de la app: basado en el componente "Dither" de React Bits.
 * https://reactbits.dev · https://github.com/DavidHDev/react-bits
 *
 * Copyright (c) 2026 David Haz
 * MIT + Commons Clause License Condition v1.0. El aviso de copyright y de permisos completo está
 * en THIRD_PARTY_NOTICES.md, en la raíz del repositorio. La Commons Clause prohíbe vender o
 * redistribuir el componente por separado.
 *
 * Modificado para Yield Fit (bloque 12c, paso 11), a partir de la copia de la web
 * (client/src/components/Dither/Dither.jsx, con sus cambios):
 * - Las dos pasadas del original (las ondas y el efecto retro de postprocessing) van en un solo
 *   shader que pinta un píxel por bloque: la onda en la esquina del bloque, teñida con el umbral de
 *   Bayer. Otro shader mínimo (SHADER_AMPLIAR) amplía esa imagen pequeña a la pantalla.
 * - La tabla de Bayer de 8 × 8 se calcula con una fórmula (umbralBayer): el GLSL del móvil
 *   (GLSL ES 1.0, WebGL 1) no admite tablas con valores iniciales.
 * - Al final, la conversión de color lineal a sRGB que en la web hace postprocessing al pintar en
 *   pantalla (sin ella, la app salía bastante más oscura: el tono 1/3 era gris 85 y no 156).
 * - Sin interacción con el ratón; los parámetros, fijos (los de la web) y escritos en el código.
 * - Sin three.js ni react-three-fiber: lo dibuja expo-gl (src/portada/Dither.jsx).
 */

// Los valores de la web (los que usa Welcome, que son los de por defecto de su Dither).
export const PARAMETROS_DITHER = {
  waveSpeed: 0.05,
  waveFrequency: 3,
  waveAmplitude: 0.3,
  waveColor: [0.5, 0.5, 0.5],
  colorNum: 4,
  pixelSize: 3, // en puntos: en el iPhone se multiplica por la escala de la pantalla
};

// El umbral de Bayer (0..63) de la celda (x, y) de 8 × 8, sin tabla. Para cada bit k de x e y (de
// menor a mayor peso), el par (x XOR y, x) forma una cifra de 0 a 3 que va en la posición 2 − k en
// base 4. Da exactamente la tabla de la web (lo comprueba shaderDither.test.js); el shader hace lo
// mismo con floor y mod, porque GLSL ES 1.0 no tiene operaciones de bits.
export function umbralBayer(x, y) {
  let v = 0;
  for (let k = 0; k < 3; k++) {
    const a = (x >> k) & 1;
    const b = (y >> k) & 1;
    v += ((a ^ b) * 2 + a) * 4 ** (2 - k);
  }
  return v;
}

// Un número de JavaScript como literal float de GLSL (3 → "3.0"): GLSL no mezcla int y float.
const f = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));

// Un rectángulo a pantalla completa: dos triángulos con las esquinas en coordenadas de recorte.
export const VERTICES_PANTALLA = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];

export const SHADER_VERTICES = `
attribute vec2 posicion;
void main() {
  gl_Position = vec4(posicion, 0.0, 1.0);
}
`;

export function shaderFragmentos(p = PARAMETROS_DITHER) {
  return `
precision highp float;
// Se dibuja en una imagen pequeña, de un píxel por bloque; las medidas son las de la pantalla.
uniform vec2 resolution; // de la pantalla, en píxeles reales
uniform float time;      // segundos
uniform float pixelSize; // lado del bloque, en píxeles reales

const float waveSpeed = ${f(p.waveSpeed)};
const float waveFrequency = ${f(p.waveFrequency)};
const float waveAmplitude = ${f(p.waveAmplitude)};
const vec3 waveColor = vec3(${p.waveColor.map(f).join(', ')});
const float colorNum = ${f(p.colorNum)};

// Ruido de Perlin y fbm: los del original, sin cambios.
vec4 mod289(vec4 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec2 fade(vec2 t) { return t*t*t*(t*(t*6.0-15.0)+10.0); }

float cnoise(vec2 P) {
  vec4 Pi = floor(P.xyxy) + vec4(0.0,0.0,1.0,1.0);
  vec4 Pf = fract(P.xyxy) - vec4(0.0,0.0,1.0,1.0);
  Pi = mod289(Pi);
  vec4 ix = Pi.xzxz;
  vec4 iy = Pi.yyww;
  vec4 fx = Pf.xzxz;
  vec4 fy = Pf.yyww;
  vec4 i = permute(permute(ix) + iy);
  vec4 gx = fract(i * (1.0/41.0)) * 2.0 - 1.0;
  vec4 gy = abs(gx) - 0.5;
  vec4 tx = floor(gx + 0.5);
  gx = gx - tx;
  vec2 g00 = vec2(gx.x, gy.x);
  vec2 g10 = vec2(gx.y, gy.y);
  vec2 g01 = vec2(gx.z, gy.z);
  vec2 g11 = vec2(gx.w, gy.w);
  vec4 norm = taylorInvSqrt(vec4(dot(g00,g00), dot(g01,g01), dot(g10,g10), dot(g11,g11)));
  g00 *= norm.x; g01 *= norm.y; g10 *= norm.z; g11 *= norm.w;
  float n00 = dot(g00, vec2(fx.x, fy.x));
  float n10 = dot(g10, vec2(fx.y, fy.y));
  float n01 = dot(g01, vec2(fx.z, fy.z));
  float n11 = dot(g11, vec2(fx.w, fy.w));
  vec2 fade_xy = fade(Pf.xy);
  vec2 n_x = mix(vec2(n00, n01), vec2(n10, n11), fade_xy.x);
  return 2.3 * mix(n_x.x, n_x.y, fade_xy.y);
}

const int OCTAVES = 2;
float fbm(vec2 p) {
  float value = 0.0;
  float amp = 1.0;
  float freq = waveFrequency;
  for (int i = 0; i < OCTAVES; i++) {
    value += amp * abs(cnoise(p));
    p *= freq;
    amp *= waveAmplitude;
  }
  return value;
}

float pattern(vec2 p) {
  vec2 p2 = p - time * waveSpeed;
  return fbm(p + fbm(p2));
}

// De color lineal a sRGB (la fórmula estándar, por canal), como la salida de postprocessing en la web.
vec3 aSrgb(vec3 c) {
  vec3 bajo = c * 12.92;
  vec3 alto = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(bajo, alto, step(vec3(0.0031308), c));
}

// umbralBayer de shaderDither.js, con floor y mod en lugar de operaciones de bits. De 0 a 63/64.
float bayer(vec2 celda) {
  float v = 0.0;
  for (int k = 0; k < 3; k++) {
    float peso = pow(2.0, float(k));
    float a = mod(floor(celda.x / peso), 2.0);
    float b = mod(floor(celda.y / peso), 2.0);
    v += (abs(a - b) * 2.0 + a) * pow(4.0, float(2 - k));
  }
  return v / 64.0;
}

void main() {
  // Cada píxel de la imagen pequeña es un bloque de pixelSize × pixelSize de la pantalla, y toma el
  // color de su esquina, como el efecto retro de la web (que leía la imagen de las ondas ahí).
  vec2 celda = floor(gl_FragCoord.xy);
  vec2 uv = (celda * pixelSize + 0.5) / resolution;
  uv -= 0.5;
  uv.x *= resolution.x / resolution.y;
  vec3 color = mix(vec3(0.0), waveColor, pattern(uv));

  // El efecto retro del original: umbral de Bayer, oscurecer un poco (bias) y reducir a colorNum tonos.
  float umbral = bayer(mod(celda, 8.0)) - 0.25;
  float paso = 1.0 / (colorNum - 1.0);
  color += umbral * paso;
  color = clamp(color - 0.2, 0.0, 1.0);
  color = floor(color * (colorNum - 1.0) + 0.5) / (colorNum - 1.0);
  gl_FragColor = vec4(aSrgb(color), 1.0);
}
`;
}

// Segunda pasada: cada píxel de la pantalla lee el de su bloque en la imagen pequeña. Se calcula el
// píxel a mano (el centro del bloque) en lugar de dejar que la GPU interpole: así no hay bordes
// suaves ni medio bloque de desfase.
export const SHADER_AMPLIAR = `
precision highp float;
uniform sampler2D imagen;
uniform vec2 tamImagen;  // en bloques
uniform float pixelSize; // lado del bloque, en píxeles reales
void main() {
  vec2 celda = floor(gl_FragCoord.xy / pixelSize);
  gl_FragColor = texture2D(imagen, (celda + 0.5) / tamImagen);
}
`;
