// Buscar en el catálogo de ejercicios del usuario (antes dentro de ExercisePicker en la web; en
// compartido/ desde el bloque 12 para el buscador de la app). Pruebas en catalogo.test.js.

// Los ejercicios que se ven con la búsqueda y el grupo elegidos, sin los excluidos (p. ej. los que
// ya están en la sesión). La búsqueda no distingue mayúsculas; grupo null es "todos".
export const filtrarCatalogo = ({ ejercicios, excluidos = new Set(), grupo = null, busqueda = '' }) => {
  const texto = busqueda.toLowerCase();
  return ejercicios.filter((ex) => {
    if (excluidos.has(ex._id)) return false;
    if (grupo && ex.grupoMuscular !== grupo) return false;
    if (texto && !ex.nombre.toLowerCase().includes(texto)) return false;
    return true;
  });
};
