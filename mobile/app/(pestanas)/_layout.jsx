import { Tabs } from 'expo-router';
import { NAV_ITEMS } from '@compartido/navegacion.js';
import BarraPestanas, { ALTO_BARRA } from '@/componentes/BarraPestanas.jsx';
import MiniSesion from '@/sesion/MiniSesion.jsx';
import { useSubidaAutomatica } from '@/sesion/subida.js';
import { tokens } from '@/tema/index.js';

// Las pestañas de la app (bloque 12c): las mismas 5 secciones que la web (compartido/navegacion.js),
// con la barra de la web (BarraPestanas). Los paréntesis del nombre de la carpeta, "(pestanas)", son
// de Expo Router: agrupan estas pantallas bajo las pestañas sin cambiar sus direcciones (sigue siendo
// /rutinas, no /pestanas/rutinas). La sesión, elegir y el pictograma quedan fuera, encima, a pantalla
// completa y sin barra.
//
// Se entra por Entrenar (rutinas; `anchor` en Expo Router): en la web se entra por Inicio, que llega
// a la app en el paso 3. backBehavior="initialRoute": "volver" desde otra pestaña lleva a Entrenar.
//
// Encima de la barra, en todas las pestañas, MiniSesion: la sesión en curso (paso 10).
//
// Mientras se ven las pestañas, la bandeja de salida se sube sola (bloque 14, src/sesion/subida.js).
export const unstable_settings = { anchor: 'rutinas' };

export default function Pestanas() {
  useSubidaAutomatica();
  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => (
        <>
          <MiniSesion altoBarra={ALTO_BARRA} />
          <BarraPestanas {...props} />
        </>
      )} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: tokens.color.bg } }}>
      {NAV_ITEMS.map(({ pantalla, label }) => (
        <Tabs.Screen key={pantalla} name={pantalla} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
