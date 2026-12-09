// Si el panel de datos de la sesión en curso (13f) está abierto, en este dispositivo: uno para todos
// los ejercicios. Empieza plegado (decisión de David, 2026-12-09). La clave empieza por "yieldfit_"
// para que borrarDatosLocales la quite al borrar la cuenta.
const CLAVE = 'yieldfit_panel_datos_abierto';

export const leerPanelAbierto = () => {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false; // sin localStorage, plegado
  }
};

export const guardarPanelAbierto = (abierto) => {
  try {
    localStorage.setItem(CLAVE, abierto ? '1' : '0');
  } catch {
    // Sin localStorage no se recuerda: no pasa nada.
  }
};
