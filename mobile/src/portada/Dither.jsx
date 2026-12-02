import { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, AppState, PixelRatio, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { requireOptionalNativeModule } from 'expo';
import { PARAMETROS_DITHER, SHADER_AMPLIAR, SHADER_VERTICES, VERTICES_PANTALLA, shaderFragmentos } from '@/portada/shaderDither.js';

// Fondo animado de la portada (bloque 12c, paso 11): el Dither de la web (Welcome), ondas grises
// pixeladas que se mueven despacio. El shader está en shaderDither.js (con su licencia); aquí solo
// se dibuja con expo-gl, el módulo de Expo que da a la app un contexto de WebGL sobre la GPU.
//   - Dos pasadas por fotograma: las ondas en una imagen pequeña, de un píxel por bloque (en un
//     iPhone, unos 40 000 en vez de 3 millones: todo el bloque tiene el mismo color), y esa imagen
//     ampliada a la pantalla sin suavizar. Pintándolo todo a tamaño real, el simulador tardaba
//     segundos por fotograma y bloqueaba la app.
//   - Cada fotograma espera a que el anterior esté dibujado (flushEXP, en dibujar).
//   - Va a 30 fotogramas por segundo, no a 60: las ondas se mueven muy despacio y no se nota, y la
//     GPU trabaja la mitad.
//   - Solo corre mientras la portada se ve: se para al abrir el inicio de sesión encima (la portada
//     sigue montada debajo) y con la app en segundo plano. El tiempo solo avanza mientras corre, así
//     que al volver sigue donde estaba, sin saltos.
//   - Con "Reducir movimiento", un solo fotograma, quieto.
//   - Si la app de desarrollo es anterior a expo-gl (no tiene el módulo nativo), no pinta nada y
//     queda el fondo negro: importar expo-gl sin su parte nativa haría fallar la portada.
const HAY_GL = requireOptionalNativeModule('ExpoGL') !== null;
const GLView = HAY_GL ? require('expo-gl').GLView : null;

const FOTOGRAMA_MS = 1000 / 30;

export default function Dither() {
  const escena = useRef(null); // lo que hace falta para dibujar, cuando el contexto está listo
  const tiempo = useRef(0); // segundos de animación acumulados
  const enFoco = useRef(false);
  const activa = useRef(AppState.currentState === 'active');
  const reducir = useRef(false);
  const bucle = useRef(null); // id de requestAnimationFrame

  const dibujar = useCallback(() => {
    const e = escena.current;
    if (!e) return;
    const { gl } = e;
    // 1. Las ondas, en la imagen pequeña.
    gl.bindFramebuffer(gl.FRAMEBUFFER, e.marco);
    gl.viewport(0, 0, e.ancho, e.alto);
    gl.useProgram(e.ondas);
    gl.uniform1f(e.uTiempo, tiempo.current);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    // 2. Ampliada a la pantalla.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(e.ampliar);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.endFrameEXP(); // expo-gl: sin esto, el fotograma no llega a la pantalla
    // Espera a que expo-gl haya dibujado este fotograma antes de pedir otro. Sin esta espera, si la
    // GPU va más lenta que el bucle (en el simulador, siempre), los fotogramas se acumulan en la cola
    // de expo-gl y no llega a enseñarse ninguno: la portada se quedaba en negro.
    gl.flushEXP();
  }, []);

  const parar = useCallback(() => {
    if (bucle.current != null) cancelAnimationFrame(bucle.current);
    bucle.current = null;
  }, []);

  // Arranca el bucle si se dan las tres condiciones; si no, lo para.
  const actualizar = useCallback(() => {
    parar();
    if (!escena.current || !enFoco.current || !activa.current) return;
    if (reducir.current) return dibujar();
    let anterior = null;
    const paso = () => {
      bucle.current = requestAnimationFrame(paso);
      // La hora, de performance.now(): el valor que pasa requestAnimationFrame no avanzaba igual.
      const ahora = performance.now();
      if (anterior != null && ahora - anterior < FOTOGRAMA_MS) return;
      // Como mucho 0,1 s por fotograma: tras un parón largo, sigue donde estaba.
      if (anterior != null) tiempo.current += Math.min(ahora - anterior, 100) / 1000;
      anterior = ahora;
      dibujar();
    };
    bucle.current = requestAnimationFrame(paso);
  }, [dibujar, parar]);

  useFocusEffect(
    useCallback(() => {
      enFoco.current = true;
      actualizar();
      return () => {
        enFoco.current = false;
        parar();
      };
    }, [actualizar, parar])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      activa.current = estado === 'active';
      actualizar();
    });
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      reducir.current = r;
      actualizar();
    });
    const subMovimiento = AccessibilityInfo.addEventListener('reduceMotionChanged', (r) => {
      reducir.current = r;
      actualizar();
    });
    return () => {
      sub.remove();
      subMovimiento.remove();
      parar();
    };
  }, [actualizar, parar]);

  // Se llama una vez, cuando expo-gl tiene el contexto: compila los shaders, sube el rectángulo y
  // prepara la imagen pequeña.
  const alCrear = useCallback(
    (gl) => {
      const ondas = compilar(gl, SHADER_VERTICES, shaderFragmentos());
      const ampliar = compilar(gl, SHADER_VERTICES, SHADER_AMPLIAR);
      if (!ondas || !ampliar) return; // el fallo ya se ha avisado; queda el fondo negro

      // El rectángulo a pantalla completa, el mismo para las dos pasadas.
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(VERTICES_PANTALLA), gl.STATIC_DRAW);
      for (const programa of [ondas, ampliar]) {
        const posicion = gl.getAttribLocation(programa, 'posicion');
        gl.enableVertexAttribArray(posicion);
        gl.vertexAttribPointer(posicion, 2, gl.FLOAT, false, 0, 0);
      }

      // El lienzo de expo-gl va en píxeles reales (×3 en un iPhone reciente): el lado del bloque se
      // multiplica por la escala para que se vea como en la web, en puntos.
      const lado = PARAMETROS_DITHER.pixelSize * PixelRatio.get();
      const ancho = Math.ceil(gl.drawingBufferWidth / lado);
      const alto = Math.ceil(gl.drawingBufferHeight / lado);

      // La imagen pequeña: una textura de ancho × alto, sin suavizado (NEAREST), en la que se dibuja
      // a través de un framebuffer.
      const imagen = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, imagen);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ancho, alto, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const marco = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, imagen, 0);

      // Los valores que no cambian, una sola vez.
      gl.useProgram(ondas);
      gl.uniform2f(gl.getUniformLocation(ondas, 'resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1f(gl.getUniformLocation(ondas, 'pixelSize'), lado);
      gl.useProgram(ampliar);
      gl.uniform1i(gl.getUniformLocation(ampliar, 'imagen'), 0); // la textura de la unidad 0
      gl.uniform2f(gl.getUniformLocation(ampliar, 'tamImagen'), ancho, alto);
      gl.uniform1f(gl.getUniformLocation(ampliar, 'pixelSize'), lado);

      escena.current = { gl, ondas, ampliar, marco, ancho, alto, uTiempo: gl.getUniformLocation(ondas, 'time') };
      actualizar();
    },
    [actualizar]
  );

  return (
    <View style={estilos.fondo} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {GLView ? <GLView style={StyleSheet.absoluteFill} onContextCreate={alCrear} /> : null}
    </View>
  );
}

// Compila y enlaza un programa (shader de vértices y de fragmentos). Si algo falla, lo dice en la consola de Metro y devuelve null.
function compilar(gl, fuenteVertices, fuenteFragmentos) {
  const shader = (tipo, fuente) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
    console.warn('Dither: el shader no compila', gl.getShaderInfoLog(s));
    return null;
  };
  const v = shader(gl.VERTEX_SHADER, fuenteVertices);
  const f = shader(gl.FRAGMENT_SHADER, fuenteFragmentos);
  if (!v || !f) return null;
  const programa = gl.createProgram();
  gl.attachShader(programa, v);
  gl.attachShader(programa, f);
  gl.linkProgram(programa);
  if (gl.getProgramParameter(programa, gl.LINK_STATUS)) return programa;
  console.warn('Dither: el programa no enlaza', gl.getProgramInfoLog(programa));
  return null;
}

const estilos = StyleSheet.create({
  // Negro debajo: es lo que se ve hasta el primer fotograma (y si no hay GL).
  fondo: { ...StyleSheet.absoluteFill, backgroundColor: '#000' },
});
