import { useSyncExternalStore } from 'react';

// El usuario con la sesión abierta, en memoria (bloque 12). Lo dejan aquí el inicio de sesión, el
// registro y la entrada de la app (al restaurar la sesión), y lo leen las pantallas que necesitan
// sus datos (la preferencia de esfuerzo en la sesión activa, el email en Cuenta).
//
// Es un "almacén" mínimo: un valor y quién quiere enterarse de sus cambios. useSyncExternalStore
// es la forma que da React para que un componente se repinte cuando cambia algo de fuera de React.
let actual = null;
const oyentes = new Set();

export const ponerUsuario = (usuario) => {
  actual = usuario;
  oyentes.forEach((avisar) => avisar());
};

// Fuera de un componente (empezar una rutina, 13c-bis): el valor de ahora, sin suscribirse.
export const leerUsuario = () => actual;

export const useUsuario = () =>
  useSyncExternalStore(
    (avisar) => {
      oyentes.add(avisar);
      return () => oyentes.delete(avisar);
    },
    () => actual
  );
