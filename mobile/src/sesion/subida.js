import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { recordsDeSesion } from '@compartido/records.js';
import { api } from '@/api/sesion.js';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { guardado } from './index.js';

// La subida de la bandeja de salida (bloque 14): cuándo se sube y qué se hace al acabar. La lógica
// de subir (en orden, sin duplicados) está en guardado.js; aquí solo los disparadores de la app.
//
// useSubidaAutomatica va en las pestañas (app/(pestanas)/_layout.jsx), así que funciona en cualquier
// pantalla con la sesión abierta. Sube:
//   - al abrir la app (al montar), y al volver a ella;
//   - en cuanto vuelve la red (el aviso "Sin conexión" se va: alguna petición ha llegado);
//   - cada REINTENTO_MS mientras quede algo, por si la red vuelve sin que ninguna petición lo note.
// Varias a la vez no son un problema: guardado.subir() las junta en una.
const REINTENTO_MS = 30 * 1000;

// Lo que dejó la última subida para el Calendario: n (cambia en cada subida con algo guardado) y los
// récords definitivos, los del servidor, que sustituyen a los provisionales.
let ultima = { n: 0, records: [] };
const oyentes = new Set();
export const useUltimaSubida = () =>
  useSyncExternalStore(
    (avisar) => {
      oyentes.add(avisar);
      return () => oyentes.delete(avisar);
    },
    () => ultima
  );

// Subir ahora (los disparadores de arriba y el botón "Reintentar ahora" de "Por subir").
export const subirAhora = async () => {
  const r = await guardado.subir();
  if (r.guardadas.length > 0) {
    actualizarWidget(api);
    ultima = { n: ultima.n + 1, records: r.guardadas.flatMap((s) => recordsDeSesion(s)) };
    oyentes.forEach((avisar) => avisar());
  }
  if (r.estado === 'error') {
    await preguntar({
      titulo: 'No se pudo subir un entreno',
      mensaje: `${r.mensaje} Ha vuelto a estar en curso: ábrelo para revisarlo.`,
      botones: [{ texto: 'Entendido', variante: 'outline', valor: true }],
    });
  }
  return r;
};

export const useSubidaAutomatica = () => {
  const { porSubir } = useSyncExternalStore(guardado.suscribir, guardado.estado);
  const hay = porSubir.length > 0;

  useEffect(() => {
    // La bandeja del usuario que acaba de entrar, y lo suyo que esperaba.
    guardado.refrescar().then(subirAhora).catch(() => {});
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') subirAhora().catch(() => {});
    });
    let sinRed = api.estadoConexion().sinConexion;
    const quitar = api.suscribirConexion(() => {
      const ahora = api.estadoConexion().sinConexion;
      if (sinRed && !ahora) subirAhora().catch(() => {});
      sinRed = ahora;
    });
    return () => {
      app.remove();
      quitar();
    };
  }, []);

  useEffect(() => {
    if (!hay) return undefined;
    const t = setInterval(() => subirAhora().catch(() => {}), REINTENTO_MS);
    return () => clearInterval(t);
  }, [hay]);
};

// { porSubir, subiendo } de la bandeja, para las pantallas.
export const useBandeja = () => useSyncExternalStore(guardado.suscribir, guardado.estado);
