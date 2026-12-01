import WidgetRacha from './WidgetRacha.jsx';
import { COLORES_WIDGET } from './colores.js';
import { lineaDeTiempo } from './datosWidget.js';
import { prepararLlamas, urlLlama } from './llamas.js';

// Envía la racha al widget de la pantalla de inicio (bloque 12a, paso 5). La app lo llama al
// abrirse, al volver a primer plano y (en el 12) al guardar una sesión; al cerrar sesión, lo
// vacía. Los datos son los de la web: GET /api/estadisticas/actividad con la zona horaria del
// móvil, para que la semana empiece el lunes de aquí.
//
// Si algo falla (sin cobertura, sesión caducada), el widget se queda como estaba: mejor un dato de
// hace un rato que un error en la pantalla de inicio.

// A cada entrada, los colores y la imagen de la llama de su estado (src/widget/llamas.js).
const conColores = (entradas) =>
  entradas.map((e) => ({
    ...e,
    props: { ...e.props, colores: COLORES_WIDGET, ...(e.props.estado && urlLlama(e.props.estado) && { llama: urlLlama(e.props.estado) }) },
  }));

export const actualizarWidget = async (api) => {
  if (!WidgetRacha) return;
  try {
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
    const r = await api.pedir(`/estadisticas/actividad?zona=${encodeURIComponent(zona)}`);
    if (!r.ok) {
      if (__DEV__) console.warn(`Widget: la API respondió ${r.status}`);
      return;
    }
    const { actividad } = await r.json();
    await prepararLlamas();
    WidgetRacha.updateTimeline(conColores(lineaDeTiempo(actividad, Date.now())));
  } catch (error) {
    // Se queda el último dato. En desarrollo, se dice por qué en la consola de Metro.
    if (__DEV__) console.warn('Widget: no se pudo actualizar', error?.message);
  }
};

export const vaciarWidget = () => {
  if (!WidgetRacha) return;
  try {
    WidgetRacha.updateTimeline(conColores(lineaDeTiempo(null, Date.now())));
  } catch {
    // Nada que hacer: el widget seguirá con lo último hasta que se vuelva a iniciar sesión.
  }
};
