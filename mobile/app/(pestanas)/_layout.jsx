import { Tabs } from 'expo-router';
import { NAV_ITEMS } from '@compartido/navegacion.js';
import BarraPestanas from '@/componentes/BarraPestanas.jsx';
import { tokens } from '@/tema/index.js';

// Las pestañas de la app (bloque 12c): las mismas 5 secciones que la web (compartido/navegacion.js),
// con la barra de la web (BarraPestanas). Los paréntesis del nombre de la carpeta, "(pestanas)", son
// de Expo Router: agrupan estas pantallas bajo las pestañas sin cambiar sus direcciones (sigue siendo
// /rutinas, no /pestanas/rutinas). La sesión, elegir y el pictograma quedan fuera, encima, a pantalla
// completa y sin barra.
//
// Se entra por Entrenar (rutinas): en la web se entra por Inicio, que llega a la app en el paso 3.
export const unstable_settings = { initialRouteName: 'rutinas' };

export default function Pestanas() {
  return (
    <Tabs tabBar={(props) => <BarraPestanas {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: tokens.color.bg } }}>
      {NAV_ITEMS.map(({ pantalla, label }) => (
        <Tabs.Screen key={pantalla} name={pantalla} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
