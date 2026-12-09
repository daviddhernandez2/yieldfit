import { router } from 'expo-router';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { descanso } from '@/descanso/index.js';
import { empezarRutina } from './empezar.js';
import { guardado } from './index.js';

// Tocar "empezar" en una rutina (bloque 12c): el mismo flujo desde la pestaña Entrenar y desde el
// widget "Próximo entrenamiento" del Inicio, como useStartSession en la web.
//   - Si hay una sesión pendiente de guardar (sin cobertura), se espera a que se guarde.
//   - Si hay otra en curso, se pregunta: continuar la actual o descartarla y empezar esta.
//   - Si no, se empieza y se abre la sesión. Si falla, se dice por qué.
// marcarEmpezando(id o null): para que quien llama enseñe que está cargando.
// antes(): un paso que se hace justo antes de empezar, cuando ya es seguro que se empieza (tras la
// pregunta). El widget Próximo entrenamiento lo usa para adelantar el plan a hoy (8c); si falla, no
// se empieza y se dice por qué.
export const empezarConPregunta = async (rutina, { marcarEmpezando, antes } = {}) => {
  const actual = await guardado.leer();
  if (actual?.pendiente) {
    return preguntar({
      titulo: 'Hay una sesión sin guardar',
      mensaje: 'Espera a que se guarde la anterior: se guardará sola cuando haya cobertura.',
      botones: [{ texto: 'Entendido', variante: 'outline', valor: true }],
    });
  }
  if (actual?.sesion) {
    const eleccion = await preguntar({
      titulo: 'Tienes un entreno sin terminar',
      mensaje: `«${actual.sesion.nombre}» sigue abierta. Si empiezas «${rutina.nombre}», se perderá lo que hayas registrado en ella.`,
      botones: [
        { texto: 'Descartar y empezar', variante: 'danger', valor: 'descartar' },
        { texto: 'Continuar la actual', variante: 'primary', valor: 'continuar' },
      ],
    });
    if (eleccion === 'continuar') return router.push('/sesion');
    if (eleccion !== 'descartar') return undefined;
    await guardado.olvidar();
    await descanso.terminar();
  }
  marcarEmpezando?.(rutina._id);
  if (antes) {
    try {
      await antes();
    } catch (e) {
      marcarEmpezando?.(null);
      return preguntar({ titulo: 'No se pudo empezar', mensaje: e.message, botones: [{ texto: 'Entendido', variante: 'outline', valor: true }] });
    }
  }
  const r = await empezarRutina(rutina._id);
  marcarEmpezando?.(null);
  if (r.error) {
    return preguntar({ titulo: 'No se pudo empezar', mensaje: r.error, botones: [{ texto: 'Entendido', variante: 'outline', valor: true }] });
  }
  return router.push('/sesion');
};
