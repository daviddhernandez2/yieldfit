// Qué carpetas de la lista de rutinas están plegadas en ESTE dispositivo (bloque 16): una lista de
// ids en localStorage. Empiezan abiertas; solo se recuerdan las que el usuario pliega. Es algo de
// cada dispositivo (en el móvil puede querer otras que en el ordenador), por eso no va al servidor.
// Empieza por "yieldfit_" para que borrarDatosLocales la quite al borrar la cuenta.
const CLAVE = 'yieldfit_carpetas_plegadas';

export const leerPlegadas = () => {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(lista) ? lista.filter((x) => typeof x === 'string') : [];
  } catch {
    return []; // sin localStorage o con algo roto dentro: todas abiertas
  }
};

export const guardarPlegadas = (lista) => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Sin localStorage no se recuerda: no pasa nada.
  }
};
