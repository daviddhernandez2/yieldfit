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

// --- Formulario del ejercicio (bloque 13b) ---

// Largos máximos de la marca (D6) y de las notas (D12). El schema del servidor los importa de aquí:
// así el contador del formulario ("4/40") y la validación no pueden contradecirse.
export const LARGO_MARCA = 40;
export const LARGO_DESCRIPCION = 1000;

// La marca solo se ofrece con estos tipos (D6). Con otro tipo el campo se oculta, pero el valor se
// conserva: volver a una máquina la recupera.
export const TIPOS_CON_MARCA = ['Maquinas', 'Maquinas de discos', 'Poleas'];
export const ofreceMarca = (tipo) => TIPOS_CON_MARCA.includes(tipo);

// Texto para comparar sin mayúsculas ni tildes, letra a letra: cada letra del original queda en la
// misma posición, para poder resaltar la coincidencia sobre el texto original.
const plano = (texto) =>
  [...texto].map((c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es')[0] ?? '').join('');

// Las sugerencias del autocompletado de la marca mientras se escribe. `marcas` son las que el
// usuario ya ha escrito (GET /api/exercises/marcas). Devuelve:
//   opciones: [{ marca, inicio, fin }], las que contienen lo escrito, primero las que empiezan
//             así; inicio y fin marcan la parte que coincide (se pinta en verde).
//   talCual: ofrecer "Usar «…» tal cual" (lo escrito no es exactamente una de ellas).
// Sin nada escrito, sin sugerencias: la lista solo aparece al empezar a escribir.
export const sugerenciasMarca = (marcas, texto) => {
  const buscado = plano((texto ?? '').trim());
  if (!buscado) return { opciones: [], talCual: false };
  const opciones = [];
  for (const marca of marcas) {
    const inicio = plano(marca).indexOf(buscado);
    if (inicio !== -1) opciones.push({ marca, inicio, fin: inicio + buscado.length });
  }
  opciones.sort((a, b) => (a.inicio === 0) === (b.inicio === 0) ? 0 : a.inicio === 0 ? -1 : 1);
  const talCual = !marcas.some((m) => plano(m) === buscado);
  return { opciones, talCual };
};
