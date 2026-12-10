// Iconos de interfaz del design system (grupo Icons, regla de dos familias): los mismos trazos para
// la web (client/src/components/Icono) y la app (mobile/src/componentes/Icono), sin copiarlos.
//
// Cada icono es una lista de elementos SVG [tipo, atributos] en una caja de 24 × 24: "path", "rect",
// "line", "polyline" o "circle", con los atributos tal cual (d, x, y, width, height, rx, x1…, points,
// cx, cy, r). Quien los pinta les pone trazo 1,5, extremos y uniones redondeados, sin relleno y el
// color del texto (currentColor en la web). Un icono nuevo se dibuja en el design system y se añade
// aquí; la prueba iconos.test.js comprueba que todos tienen elementos válidos.
//
// Un concepto, un icono: la mancuerna es "entrenar" (el menú y el estado vacío de una Miniatura).

export const ICONOS = {
  inicio: [["rect",{"x":3,"y":3,"width":7,"height":9,"rx":1.5}],["rect",{"x":14,"y":3,"width":7,"height":5,"rx":1.5}],["rect",{"x":14,"y":12,"width":7,"height":9,"rx":1.5}],["rect",{"x":3,"y":16,"width":7,"height":5,"rx":1.5}]],
  historial: [["path",{"d":"M3 12a9 9 0 1 0 3-6.7"}],["polyline",{"points":"3 4 3 9 8 9"}],["polyline",{"points":"12 7 12 12 16 14"}]],
  // La pestaña Calendario (bloque 8c, tarjeta Calendario): un concepto, un icono. "historial" se queda
  // para lo que siga siendo historial.
  calendario: [["rect",{"x":3.5,"y":5,"width":17,"height":15.5,"rx":3}],["path",{"d":"M8 3v4"}],["path",{"d":"M16 3v4"}],["path",{"d":"M3.5 10h17"}]],
  entrenar: [["path",{"d":"M6 9v6"}],["path",{"d":"M18 9v6"}],["rect",{"x":2,"y":8,"width":4,"height":8,"rx":1}],["rect",{"x":18,"y":8,"width":4,"height":8,"rx":1}],["line",{"x1":6,"y1":12,"x2":18,"y2":12}]],
  ejercicios: [["line",{"x1":8,"y1":6,"x2":21,"y2":6}],["line",{"x1":8,"y1":12,"x2":21,"y2":12}],["line",{"x1":8,"y1":18,"x2":21,"y2":18}],["line",{"x1":3,"y1":6,"x2":3.01,"y2":6}],["line",{"x1":3,"y1":12,"x2":3.01,"y2":12}],["line",{"x1":3,"y1":18,"x2":3.01,"y2":18}]],
  perfil: [["path",{"d":"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"}],["circle",{"cx":12,"cy":7,"r":4}]],
  papelera: [["polyline",{"points":"3 6 5 6 21 6"}],["path",{"d":"M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"}],["path",{"d":"M10 11v6"}],["path",{"d":"M14 11v6"}]],
  atras: [["polyline",{"points":"15 18 9 12 15 6"}]],
  adelante: [["polyline",{"points":"9 18 15 12 9 6"}]],
  arriba: [["polyline",{"points":"18 15 12 9 6 15"}]],
  abajo: [["polyline",{"points":"6 9 12 15 18 9"}]],
  cerrar: [["line",{"x1":18,"y1":6,"x2":6,"y2":18}],["line",{"x1":6,"y1":6,"x2":18,"y2":18}]],
  editar: [["path",{"d":"M12 20h9"}],["path",{"d":"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"}]],
  // Serie hecha (bloque 12, app): el check que ya pintaba la sesión activa de la web, para no
  // tener un trazo suelto en la app. Pendiente de añadir al design system (grupo Icons).
  hecho: [["polyline",{"points":"20 6 9 17 4 12"}]],
  // Sesión con notas (bloque 11d en la web, 12c en la app): una hoja con líneas. Era un SVG suelto
  // en History.jsx; aquí para que la web y la app lo pinten igual. Pendiente de añadir al design
  // system (grupo Icons), como "hecho".
  // Entrada a un borrado (DeleteButton): un círculo con un signo menos. Era un SVG suelto en
  // DeleteButton.jsx; aquí para que la web y la app pinten el mismo (12c).
  eliminar: [["circle",{"cx":12,"cy":12,"r":10}],["line",{"x1":8,"y1":12,"x2":16,"y2":12}]],
  // Crear algo nuevo (rutina, ejercicio): el "+" de las cabeceras (12c; grupo Icons del design system).
  mas: [["line",{"x1":12,"y1":5,"x2":12,"y2":19}],["line",{"x1":5,"y1":12,"x2":19,"y2":12}]],
  // Importar (de Strong): una bandeja con una flecha hacia arriba. Era un SVG suelto en History.jsx.
  importar: [["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["polyline",{"points":"17 8 12 3 7 8"}],["line",{"x1":12,"y1":3,"x2":12,"y2":15}]],
  // Reportar un fallo: un bicho. Era un SVG suelto en ReportarFallo.jsx.
  reportar: [["rect",{"x":8,"y":6,"width":8,"height":14,"rx":4}],["path",{"d":"M9 7.5 7 5M15 7.5 17 5"}],["path",{"d":"M8 11H4M20 11h-4M8 16H4.5M19.5 16H16"}],["path",{"d":"M12 12v8"}]],
  nota: [["path",{"d":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"}],["polyline",{"points":"14 3 14 8 19 8"}],["line",{"x1":9,"y1":13,"x2":15,"y2":13}],["line",{"x1":9,"y1":17,"x2":13,"y2":17}]],
  // El lugar del entrenamiento (bloque 19): un pin. Sin GPS: solo nombra dónde entrenaste.
  lugar: [["path",{"d":"M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"}],["circle",{"cx":12,"cy":11,"r":2}]],
  // Las carpetas de rutinas (bloque 16): "Gestionar carpetas" en la lista de Entrenar.
  carpeta: [["path",{"d":"M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"}]],
  // Sin conexión (bloque 14, tarjeta Sin conexión): las ondas del wifi tachadas. Solo en la app.
  sinConexion: [["path",{"d":"M2 8.5a15 15 0 0 1 20 0"}],["path",{"d":"M5.5 12a10 10 0 0 1 13 0"}],["path",{"d":"M9 15.5a5 5 0 0 1 6 0"}],["path",{"d":"M12 19h.01"}],["path",{"d":"M3 3l18 18"}]],
  // Subiendo los entrenos de la bandeja (bloque 14): una flecha hacia una línea.
  subir: [["path",{"d":"M12 19V7"}],["path",{"d":"M7 12l5-5 5 5"}],["path",{"d":"M5 4h14"}]],
};
