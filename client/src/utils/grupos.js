// Limpieza de lo que el Dashboard guardaba en el navegador antes del bloque 9d. La fecha de cada
// rango (desdeDePeriodo) está en compartido/periodos.js desde el 20 (antes rangos.js, 12c).

// Hasta el 9d, cada dispositivo guardaba el rango, el plegado y el orden de los grupos en
// localStorage ("yieldfit_grupo_<id>" y "yieldfit_orden_grupos"). Ya no se usan: se borran para
// no dejar basura. Se puede llamar siempre; si no hay nada (o no hay localStorage), no hace nada.
export const limpiarPreferenciasAntiguas = () => {
  try {
    const claves = [];
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (clave === 'yieldfit_orden_grupos' || clave?.startsWith('yieldfit_grupo_')) claves.push(clave);
    }
    claves.forEach((clave) => localStorage.removeItem(clave));
  } catch {
    // Sin localStorage (modo privado): no hay nada que limpiar.
  }
};
