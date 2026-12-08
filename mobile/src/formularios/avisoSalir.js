import { useEffect, useRef, useState } from 'react';
import { usePreventRemove } from 'expo-router';
import { preguntar } from '@/componentes/Dialogo.jsx';

// Aviso "Tienes cambios sin guardar" al salir de un formulario (bloque 12c), como useAvisoSalir en
// la web y con sus textos. Frena cualquier salida de la pantalla con cambios: la flecha de volver,
// el gesto de deslizar desde el borde y el router (usePreventRemove de Expo Router).
//
// Uso: const aviso = useAvisoSalir(hayCambios(inicial, actual));
//      ...al guardar o borrar con éxito: aviso.permitirSalida(); router.back();
// `alDescartar` (opcional, 13-4c): se llama al elegir "Salir sin guardar", p. ej. para borrar un
// borrador guardado en un archivo.
export const useAvisoSalir = (conCambios, { alDescartar } = {}) => {
  const [permitida, setPermitida] = useState(false);
  const repetir = useRef(null);

  const desactivar = usePreventRemove(conCambios && !permitida, async ({ repeat }) => {
    const salir = await preguntar({
      titulo: 'Cambios sin guardar',
      mensaje: 'Tienes cambios sin guardar. ¿Salir y perderlos?',
      botones: [
        { texto: 'Seguir editando', variante: 'outline', valor: false },
        { texto: 'Salir sin guardar', variante: 'danger', valor: true },
      ],
    });
    if (!salir) return;
    alDescartar?.();
    repetir.current = repeat;
    setPermitida(true);
  });

  // Con la salida permitida (ya pintado sin el freno), se repite la navegación que se frenó.
  useEffect(() => {
    if (permitida && repetir.current) {
      repetir.current();
      repetir.current = null;
    }
  }, [permitida]);

  return {
    // Después de guardar o borrar, se sale a propósito: sin preguntar.
    permitirSalida: () => {
      setPermitida(true);
      desactivar();
    },
  };
};
