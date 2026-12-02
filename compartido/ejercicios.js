// Reglas y textos de los ejercicios que comparten la web y la app (bloque 12c).

// Textos del diálogo de borrar un ejercicio (estaban en client/src/utils/borradoEjercicio.js). Se
// borra desde la lista y desde el formulario de edición, en la web y en la app: el texto tiene que
// ser idéntico y decir exactamente lo que hace el servidor (DECISIONS.md, 0020).
export const tituloBorrarEjercicio = (nombre) => `¿Eliminar «${nombre}»?`;
export const MENSAJE_BORRAR_EJERCICIO =
  'Esta acción no se puede deshacer. Se quitará de tus rutinas y grupos. ' +
  'Tus sesiones pasadas lo conservan en el historial, pero dejará de contar en tu progreso.';

// "+ Crear «…»" en un buscador: solo si se ha escrito algo (2 letras o más) y ningún ejercicio se
// llama exactamente así, sin distinguir mayúsculas ni espacios de los extremos. Mira todo el
// catálogo, también los excluidos: si ya existe, no se ofrece crear un duplicado.
export const puedeCrearEjercicio = (ejercicios, busqueda) => {
  const texto = busqueda.trim();
  return texto.length >= 2 && !ejercicios.some((ex) => ex.nombre.trim().toLowerCase() === texto.toLowerCase());
};

// Tipo por defecto al crear: "Pesas libres" si está disponible; si no, el primero que lo esté.
// Nunca uno bloqueado como el cardio.
export const tipoPorDefecto = (opciones) =>
  opciones.tipos.find((t) => t.value === 'Pesas libres' && t.disponible !== false)?.value ??
  opciones.tipos.find((t) => t.disponible !== false)?.value;

// Los tipos para elegir: los bloqueados se ven, con "(próximamente)", pero no se pueden elegir.
export const tiposParaElegir = (opciones) =>
  opciones.tipos.map((t) => (t.disponible === false ? { ...t, label: `${t.label} (próximamente)`, disabled: true } : t));
