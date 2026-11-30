import { Redirect } from 'expo-router';

// Entrada de la app. En el paso 2 decidirá entre el inicio de sesión y la lista de rutinas según
// haya sesión guardada; de momento, siempre al inicio de sesión.
export default function Inicio() {
  return <Redirect href="/login" />;
}
