// El icono de la marca (bloque 12c): el "icono de app principal" del design system (grupo IconoApp,
// logotipo 2.0), un cuadrado redondeado #0D0D0D con el isotipo verde. Lo pintan la intro de la web
// (client/src/components/Intro) y la de la app (mobile/src/componentes/Intro.jsx) con estos mismos
// datos, cada una con su SVG. Los colores son los del logotipo (project/logotipo.md), no tokens del
// tema: el logotipo no cambia con el tema.
export const ICONO_MARCA = {
  viewBox: '0 0 175.52 175.52',
  lado: 175.52,
  fondo: { color: '#0d0d0d', radio: 38.17 },
  // La parte derecha de la "Y" abierta, en verde liso.
  trazo: { color: '#3ef87e', d: 'M101.45,56.73l34.04,61.93h-29.56l-18.3-35.7-18.04,35.7h-29.56l33.91-61.93s27.51,0,27.51,0Z' },
  // La pata izquierda, con el degradado que le da volumen (en coordenadas del propio dibujo).
  pata: { puntos: '87.63 82.96 73.94 56.73 40.03 118.79 69.59 118.79 87.63 82.96' },
  degradado: {
    x1: 79.59,
    y1: 69.28,
    x2: 55.66,
    y2: 117.26,
    paradas: [
      { offset: 0, color: '#41cb7e' },
      { offset: 0.8, color: '#3ef87e' },
    ],
  },
};

// La intro: tiempos de la web (Intro.jsx e Intro.module.css). El símbolo entra en 600 ms (de 0,92 a
// su tamaño), a los 1,5 s empieza a desvanecerse todo durante 500 ms y a los 2 s termina.
export const INTRO = { lado: 80, entrada: 600, salida: 1500, fin: 2000, escalaInicial: 0.92 };
