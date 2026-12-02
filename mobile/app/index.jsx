import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { INTRO } from '@compartido/marca.js';
import { api } from '@/api/sesion.js';
import { ponerUsuario } from '@/datos/usuario.js';
import { guardado } from '@/sesion/index.js';
import { configApi } from '@/api/config.js';
import { empezarRutina } from '@/sesion/empezar.js';
import Intro from '@/componentes/Intro.jsx';

// Entrada de la app (bloque 12a). Si hay un token de renovación guardado, intenta entrar sin
// pedir la contraseña (restaurarSesion); si no hay o ha caducado, al inicio de sesión. Con una
// sesión de entrenamiento a medias (bloque 12), se vuelve a ella: cerrar la app no la interrumpe.
// Mientras se decide, la intro (el icono de la web sobre negro, que continúa la pantalla de arranque
// nativa; 12c, paso 10): con sesión se desvanece en cuanto se sabe adónde ir; sin sesión, a los 1,5 s
// de la web, y después la portada.
export default function Entrada() {
  const [siguiente, setSiguiente] = useState(null); // { ruta, espera }: adónde ir al acabar la intro
  const [destino, setDestino] = useState(null);
  const ir = (ruta, espera = 0) => setSiguiente({ ruta, espera });

  useEffect(() => {
    (async () => {
      try {
        // Solo en desarrollo, con la cuenta que entra sola (EXPO_PUBLIC_ENTRAR_COMO): directo al inicio
        // de sesión, sin intro ni portada, para las capturas del simulador.
        const entrarSolo = configApi.variante === 'desarrollo' && process.env.EXPO_PUBLIC_ENTRAR_COMO;
        if (!(await api.haySesionGuardada())) return entrarSolo ? ir('/login') : ir('/portada', INTRO.salida);
        const user = await api.restaurarSesion();
        ponerUsuario(user);
        if (!user) return ir('/portada');
        const captura = await pantallaDeCaptura();
        if (captura) return ir(captura);
        const g = await guardado.leer();
        ir(g?.sesion && !g.pendiente ? '/sesion' : '/rutinas');
      } catch {
        ir('/login');
      }
    })();
  }, []);

  if (destino) return <Redirect href={destino} />;
  return <Intro lista={Boolean(siguiente)} espera={siguiente?.espera ?? 0} onFin={() => setDestino(siguiente.ruta)} />;
}

// Solo en desarrollo, para revisar pantallas en el simulador, que no se puede tocar (docs/movil.md):
// si Metro se arranca con EXPO_PUBLIC_CAPTURA=<pantalla>, la app abre esa pantalla directamente.
// "sesion" y "elegir" empiezan la primera rutina si no hay ninguna en curso; "detalle" abre la
// sesión más reciente del historial; "editar", el Inicio en modo edición;
// "grupo", el primer grupo que no es "Todos"; "rutina", la primera rutina. En producción no existe la
// variable y esto no hace nada.
const pantallaDeCaptura = async () => {
  const pantalla = process.env.EXPO_PUBLIC_CAPTURA;
  if (configApi.variante !== 'desarrollo' || !pantalla) return null;
  if (['sesion', 'elegir'].includes(pantalla) && !(await guardado.leer())?.sesion) {
    const r = await api.pedir('/workouts');
    const [primera] = r.ok ? (await r.json()).workouts : [];
    if (primera) await empezarRutina(primera._id);
  }
  if (pantalla === 'editar') return '/inicio?editar=1';
  if (pantalla === 'rutina') {
    const r = await api.pedir('/workouts');
    const [primera] = r.ok ? (await r.json()).workouts : [];
    return primera ? `/rutina?id=${primera._id}` : '/rutina';
  }
  if (pantalla === 'grupo') {
    const r = await api.pedir('/charts');
    const grupo = r.ok ? (await r.json()).charts.find((g) => !g.todos) : null;
    return grupo ? `/grupo?id=${grupo._id}` : '/grupo';
  }
  if (pantalla === 'detalle') {
    const r = await api.pedir('/sessions?limite=1');
    const [ultima] = r.ok ? (await r.json()).sessions : [];
    return ultima ? `/historial/${ultima._id}` : '/historial';
  }
  if (pantalla === 'pictograma') return '/pictograma?id=banca-barra&nombre=Press%20banca&grupo=Pecho&tipo=Pesas%20libres';
  return `/${pantalla}`;
};
