// Curvas del perfil de resistencia (bloque 13b, D11): el dibujo de cada opción del formulario, en
// la web y en la app. Los trazos son los del design system (tarjeta Ejercicio): la altura es lo
// duro que resulta a lo largo del recorrido, de músculo estirado (izquierda) a contraído (derecha).
// Las claves son los valores de OPCIONES_PERFIL_RESISTENCIA (servidor); una prueba del servidor
// (models/Exercise.test.js) comprueba que coinciden.
export const VIEWBOX_CURVA = '0 0 48 28';

export const CURVA_PERFIL = {
  alargado: 'M2 4 C 14 14, 28 22, 46 24',
  medio: 'M2 24 C 14 2, 34 2, 46 24',
  acortado: 'M2 24 C 20 22, 34 14, 46 4',
  constante: 'M2 14 L 46 14',
};
