// Configuración de la app de Expo (bloque 12a). Es un .js y no un app.json para poder decidir con
// código qué lleva cada variante.
//
// Dos variantes, según la variable de entorno APP_VARIANT al compilar:
//   - "desarrollo" (por defecto): la que se instala en el iPhone para probar contra la API de
//     desarrollo de tu red de casa (http://192.168…). Nombre e identificador propios, para que
//     pueda convivir con la de verdad en el mismo móvil.
//   - "produccion": la de los probadores y las tiendas (bloque 12). Sin ningún permiso de red local.
//
// El permiso de iOS para http local (decisión de David): iOS solo deja conectar por https
// (App Transport Security, ATS). NSAllowsLocalNetworking abre una excepción SOLO para direcciones
// de la red local (192.168…, *.local), no para internet; y NSLocalNetworkUsageDescription es el
// texto del aviso que iOS enseña la primera vez que la app busca algo en tu red. Las dos cosas van
// solo en la variante de desarrollo: la de producción habla con https://api.yieldfit.app.
const DESARROLLO = (process.env.APP_VARIANT ?? 'desarrollo') !== 'produccion';

const permisoRedLocal = DESARROLLO
  ? {
      NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
      NSLocalNetworkUsageDescription:
        'Solo en la versión de desarrollo: para conectar con el servidor de pruebas de tu red.',
    }
  : {};

module.exports = {
  name: DESARROLLO ? 'Yield Fit (dev)' : 'Yield Fit',
  slug: 'yieldfit',
  scheme: 'yieldfit',
  version: '0.1.0',
  orientation: 'portrait',
  // La app es solo oscura, como la web (tema Premium).
  userInterfaceStyle: 'dark',
  ios: {
    bundleIdentifier: DESARROLLO ? 'app.yieldfit.mobile.dev' : 'app.yieldfit.mobile',
    // Equipo de Apple que firma la app (docs/movil.md). Va en mobile/.env (APPLE_TEAM_ID) y no aquí,
    // porque el repo es público; Expo carga ese .env antes de leer este archivo. Sin él, hay que
    // elegir el equipo a mano en Xcode cada vez que se regenera la carpeta ios/.
    appleTeamId: process.env.APPLE_TEAM_ID,
    supportsTablet: false,
    infoPlist: { ...permisoRedLocal },
  },
  android: {
    package: DESARROLLO ? 'app.yieldfit.mobile.dev' : 'app.yieldfit.mobile',
    // Android también bloquea http por defecto; en desarrollo se permite (el emulador llega a tu
    // ordenador por 10.0.2.2). En producción, solo https.
    usesCleartextTraffic: DESARROLLO,
  },
  // Los plugins van aquí y no en un app.json: `npx expo install` crea uno al añadir un paquete con
  // plugin; si aparece, se pasa su lista aquí y se borra (este archivo es la única configuración).
  plugins: ['expo-router', 'expo-status-bar', 'expo-font'],
  extra: { variante: DESARROLLO ? 'desarrollo' : 'produccion' },
};
