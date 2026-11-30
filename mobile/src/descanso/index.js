import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import ActividadDescanso from './ActividadDescanso.jsx';
import { crearDescanso } from './controlador.js';
import { tokens } from '@/tema/index.js';
import { preguntar } from '@/componentes/Dialogo.jsx';

// El descanso montado con las piezas de verdad (bloque 12a, paso 4). La lógica está en
// controlador.js (con sus pruebas); aquí solo se traducen las llamadas a expo-notifications,
// expo-widgets y expo-secure-store.

// Android agrupa las notificaciones en canales (desde Android 8); el usuario puede silenciar cada uno
// en Ajustes. Se crea al pedir el permiso. En iOS no hace nada.
const CANAL = 'descanso';
const crearCanal = () =>
  Platform.OS === 'android'
    ? Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Fin del descanso',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 150, 250],
      })
    : Promise.resolve();

// La frase que explica para qué es el permiso, ANTES del aviso del sistema (regla de David). Devuelve
// true si quiere seguir.
// Con el diálogo del design system (src/componentes/Dialogo.jsx); cerrarlo tocando fuera cuenta como
// "Ahora no".
const explicarPermiso = async () =>
  (await preguntar({
    titulo: 'Aviso al terminar el descanso',
    mensaje:
      'Yield Fit te avisa con un sonido cuando acaba el descanso, aunque tengas el móvil bloqueado. Para eso necesita permiso para enviarte notificaciones. Solo las usa para esto.',
    botones: [
      { texto: 'Ahora no', variante: 'outline', valor: false },
      { texto: 'Continuar', variante: 'primary', valor: true },
    ],
  })) === true;

// Android 14+: las alarmas exactas vienen desactivadas. Esta frase va antes de llevar a su pantalla de
// Ajustes, solo la primera vez que empieza un descanso (lo decide controlador.js).
const explicarAlarma = async () =>
  (await preguntar({
    titulo: 'Aviso a la hora exacta',
    mensaje:
      'Para que el aviso suene justo al acabar el descanso con el móvil en reposo, Android necesita que permitas «Alarmas y recordatorios» a Yield Fit. Te llevamos a esa pantalla de Ajustes. Si no lo permites, el aviso puede llegar con algo de retraso.',
    botones: [
      { texto: 'Ahora no', variante: 'outline', valor: false },
      { texto: 'Ir a Ajustes', variante: 'primary', valor: true },
    ],
  })) === true;

// expo-notifications ya trae las dos cosas: comprobar (canScheduleExactAlarms) y abrir la pantalla
// de Ajustes del permiso (responde al volver). Y al programar, si no está concedido, usa sola una
// alarma no exacta. Por eso aquí no hace falta código nativo. Necesita SCHEDULE_EXACT_ALARM en
// android.permissions (app.config.js).
const alarmaExacta =
  Platform.OS === 'android'
    ? {
        concedida: async () => (await Notifications.getExactAlarmPermissionsAsync()).granted,
        pedir: async () => (await Notifications.requestExactAlarmPermissionsAsync()).granted,
      }
    : null;

const estadoPermiso = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'concedido' : status === 'denied' ? 'denegado' : 'sin-preguntar';
};

// El descanso en curso (hora de fin e id de la Live Activity) se guarda para sobrevivir a cerrar la
// app. Va en expo-secure-store aunque no es secreto: es el almacén que la app ya tiene, y evita añadir
// AsyncStorage solo para un dato pequeño.
const opcionesAlmacen = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// Colores de la Live Activity desde los tokens (el componente no puede importarlos: ver
// ActividadDescanso.jsx).
const COLORES = {
  fondo: tokens.color.surface1,
  texto: tokens.color.text,
  secundario: tokens.color.textMuted,
  acento: tokens.color.accent,
};

// Las Live Activities en curso, por id, para poder actualizarlas o cerrarlas. Tras cerrar la app,
// se recuperan con getInstances().
const buscarActividad = (id) => ActividadDescanso?.getInstances().find((a) => a.getId() === id) ?? null;

export const descanso = crearDescanso({
  ahora: () => Date.now(),
  explicarPermiso,
  explicarAlarma,
  alarmaExacta,
  notificaciones: {
    estadoPermiso,
    pedirPermiso: async () => {
      await crearCanal();
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted' ? 'concedido' : 'denegado';
    },
    programar: (id, fecha, titulo, texto) =>
      Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title: titulo, body: texto, sound: 'default' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fecha, channelId: CANAL },
      }),
    cancelar: (id) => Notifications.cancelScheduledNotificationAsync(id),
  },
  actividad: ActividadDescanso
    ? {
        empezar: async (props, staleDate) => ActividadDescanso.start({ ...props, colores: COLORES }, undefined, staleDate).getId(),
        actualizar: async (id, props, staleDate) => buscarActividad(id)?.update({ ...props, colores: COLORES }, staleDate),
        terminar: async (id) => buscarActividad(id)?.end('immediate'),
      }
    : null,
  almacen: {
    leer: (clave) => SecureStore.getItemAsync(clave, opcionesAlmacen),
    guardar: (clave, valor) => SecureStore.setItemAsync(clave, valor, opcionesAlmacen),
    borrar: (clave) => SecureStore.deleteItemAsync(clave, opcionesAlmacen),
  },
});
