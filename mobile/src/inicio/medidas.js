// Medidas del Dashboard en el móvil (bloque 12c): las de las tarjetas Widget y Dashboard del design
// system, como --alto-fila-dashboard, --dashboard-hueco y --widget-* en client/src/styles/variables.css
// (que no están en tokens.json: son medidas de maquetación, no de tema). Si cambian allí, aquí.
export const MEDIDAS = {
  fila: 168, // alto de una fila de la retícula (P y M ocupan una; G, dos)
  hueco: 16, // hueco entre widgets en el móvil (space-md)
  relleno: 20, // relleno interior del widget en el móvil
  cabecera: 20, // alto de la cabecera (etiqueta en pastilla y dato)
  cifra: 32, // cifra principal, igual en P, M y G
  separacion: 12, // entre bloques (cifra, gráfica, lista)
  columnas: 2, // en el móvil, siempre 2 (4 solo con 880 px o más de dashboard)
};
