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
  : {
      // Producción: solo https. La plantilla de Expo deja NSAllowsLocalNetworking activado por su
      // cuenta (para Metro); aquí se apaga explícitamente (comprobado en el Info.plist generado).
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: false, NSAllowsLocalNetworking: false },
    };

// La variante también para Xcode (bloque 12, compilación 2 de TestFlight). APP_VARIANT solo existe
// mientras corre `prebuild`; pero al compilar (Archive), Xcode vuelve a leer este archivo para meter
// la configuración y las variables EXPO_PUBLIC_ en la app, y lo hacía sin APP_VARIANT: la compilación
// 1 salió de producción por fuera (nombre, identificador) y de desarrollo por dentro. Este plugin
// deja la variante escrita en ios/.xcode.env, el archivo que Xcode carga antes de empaquetar, para
// que las dos lecturas coincidan. Segunda capa, por si aun así fallara: src/api/urlApi.js
// (varianteDeLaApp), que decide por el identificador nativo de la app.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const conVarianteEnXcode = (config) =>
  withDangerousMod(config, [
    'ios',
    (c) => {
      const ruta = path.join(c.modRequest.platformProjectRoot, '.xcode.env');
      const linea = `export APP_VARIANT=${DESARROLLO ? 'desarrollo' : 'produccion'}`;
      const actual = fs.existsSync(ruta) ? fs.readFileSync(ruta, 'utf8') : '';
      const sinLaAnterior = actual.split('\n').filter((l) => !l.startsWith('export APP_VARIANT=')).join('\n');
      fs.writeFileSync(ruta, `${sinLaAnterior.replace(/\n*$/, '')}\n\n# Variante de Yield Fit (app.config.js, conVarianteEnXcode)\n${linea}\n`);
      return c;
    },
  ]);

module.exports = {
  name: DESARROLLO ? 'Yield Fit (dev)' : 'Yield Fit',
  slug: 'yieldfit',
  scheme: 'yieldfit',
  // Versión que ve el usuario (1.0.0 para TestFlight) y número de compilación: cada subida a App
  // Store Connect necesita uno mayor que la anterior, aunque la versión no cambie.
  version: '1.0.0',
  orientation: 'portrait',
  // Icono: el "icono de app principal" del design system (grupo IconoApp, logotipo 2.0): isotipo al
  // 60 % sobre #0D0D0D. Aquí sin la esquina redondeada (la pone iOS) y sin transparencia (App Store
  // no la admite). Las dos variantes comparten icono; el nombre ya las distingue.
  icon: './assets/icono.png',
  // La app es solo oscura, como la web (tema Premium).
  userInterfaceStyle: 'dark',
  ios: {
    bundleIdentifier: DESARROLLO ? 'app.yieldfit.mobile.dev' : 'app.yieldfit.mobile',
    // Equipo de Apple que firma la app (docs/movil.md). Va en mobile/.env (APPLE_TEAM_ID) y no aquí,
    // porque el repo es público; Expo carga ese .env antes de leer este archivo. Sin él, hay que
    // elegir el equipo a mano en Xcode cada vez que se regenera la carpeta ios/.
    appleTeamId: process.env.APPLE_TEAM_ID,
    buildNumber: '7',
    supportsTablet: false,
    // Español como idioma de la app: sin esto, lo que pinta el sistema dentro de ella (el selector de
    // fechas, los botones de los avisos, el permiso de notificaciones) sale en inglés aunque el
    // móvil esté en español.
    infoPlist: {
      ...permisoRedLocal,
      CFBundleDevelopmentRegion: 'es',
      CFBundleLocalizations: ['es'],
      // Cifrado: la app solo usa el de https del sistema, que está exento. Declararlo aquí evita
      // que App Store Connect pregunte por la normativa de exportación en cada subida.
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: DESARROLLO ? 'app.yieldfit.mobile.dev' : 'app.yieldfit.mobile',
    // Android también bloquea http por defecto; en desarrollo se permite (el emulador llega a tu
    // ordenador por 10.0.2.2). En producción, solo https.
    usesCleartextTraffic: DESARROLLO,
    // Alarmas exactas para que el aviso del descanso suene a su hora en reposo (Doze). Es
    // SCHEDULE_EXACT_ALARM, que concede el usuario en Ajustes, y no USE_EXACT_ALARM, que Google Play
    // reserva a apps de alarma o calendario con declaración (decisión de David, 2026-11-30).
    permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
  },
  // Los plugins van aquí y no en un app.json: `npx expo install` crea uno al añadir un paquete con
  // plugin; si aparece, se pasa su lista aquí y se borra (este archivo es la única configuración).
  // expo-widgets: crea la extensión de iOS que pinta la Live Activity del descanso (bloque 12a). Sin
  // declarar la Live Activity (no hace falta); sí el widget. expo-notifications: el aviso al terminar.
  // Widget Racha (paso 5): pequeño y mediano; el nombre coincide con createWidget en
  // src/widget/WidgetRacha.jsx.
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-font',
    [
      'expo-widgets',
      {
        widgets: [
          {
            name: 'Racha',
            displayName: 'Racha',
            description: 'Semanas seguidas entrenando.',
            supportedFamilies: ['systemSmall', 'systemMedium'],
          },
        ],
      },
    ],
    'expo-notifications',
    // Pantalla de arranque: el primer fotograma de la intro (12c, paso 10), el icono de la web
    // (compartido/marca.js, ICONO_MARCA) de 80 de lado sobre negro puro, sin margen en la imagen. Así,
    // al cargar, la intro (src/componentes/Intro.jsx) sigue sin salto. 80 = INTRO.lado. Desde el 9e
    // lleva el contorno de luz (color-glass-border): si cambia el icono o el token, se regenera.
    ['expo-splash-screen', { image: './assets/arranque.png', backgroundColor: '#000000', imageWidth: 80 }],
    conVarianteEnXcode,
  ],
  extra: { variante: DESARROLLO ? 'desarrollo' : 'produccion' },
};
