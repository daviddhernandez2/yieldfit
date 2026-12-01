import { Stack } from 'expo-router';
import { tokens } from '@/tema/index.js';

// La pestaña Historial tiene dos pantallas apiladas (bloque 12c): la lista (index.jsx) y el detalle
// de una sesión ([id].jsx, /historial/<id>). Van en su propia pila DENTRO de la pestaña para que el
// detalle conserve la barra de pestañas, como en la web, y "volver" regrese a la lista donde estaba.
export default function PilaHistorial() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.color.bg } }} />;
}
