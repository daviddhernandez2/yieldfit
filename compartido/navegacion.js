// Las secciones de la navegación principal (bloque 12c): las 5 pestañas, en el mismo orden, con el
// mismo nombre y el mismo icono en la web (Sidebar en escritorio y TabBar en el móvil) y en la app.
// Antes vivían en client/src/components/NavItems.jsx; aquí, una sola lista para las dos.
//
// Cada sección dice a dónde lleva en cada cliente:
//   - path: la ruta de la web (react-router).
//   - pantalla: el nombre del archivo de la pestaña en la app (mobile/app/(pestanas)/<pantalla>.jsx).
// El icono es un nombre de compartido/iconos.js (un concepto, un icono).
export const NAV_ITEMS = [
  { path: '/dashboard', pantalla: 'inicio', label: 'Inicio', icono: 'inicio' },
  // Calendario (bloque 8c): lo hecho y lo planificado. La ruta y la pantalla siguen siendo las del
  // Historial, para no romper enlaces (/history/<id> es el detalle de una sesión).
  { path: '/history', pantalla: 'historial', label: 'Calendario', icono: 'calendario' },
  { path: '/workouts', pantalla: 'rutinas', label: 'Entrenar', icono: 'entrenar' },
  { path: '/exercises', pantalla: 'ejercicios', label: 'Ejercicios', icono: 'ejercicios' },
  { path: '/profile', pantalla: 'perfil', label: 'Perfil', icono: 'perfil' },
];
