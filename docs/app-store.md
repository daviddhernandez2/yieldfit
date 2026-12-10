# App Store y TestFlight

[← Índice](README.md)

Cómo se sube la app del iPhone a TestFlight y qué hay que rellenar en App Store Connect (bloque 12).
La compilación se hace con **Xcode en el Mac de David** (decisión de David, 2026-11-30), no con EAS.
Nada de esta página es secreto: las contraseñas (la cuenta de revisión) van solo en App Store
Connect, nunca aquí.

## Antes de la primera subida (una vez)

1. **Cuenta de Apple Developer** aprobada (99 €/año). Su Team ID sustituye al del *Personal Team*
   en `mobile/.env` (`APPLE_TEAM_ID`).
2. En **App Store Connect → Apps → +**: nueva app iOS.
   - Nombre: **Yield Fit** · Idioma principal: español (España).
   - Bundle ID: **app.yieldfit.mobile** (Xcode lo registra solo la primera vez que firma con la
     cuenta de pago y "Automatically manage signing").
   - SKU: `yieldfit-ios` (un identificador interno; no se ve).
3. Rellenar la ficha, la privacidad y la información de revisión (abajo).

## Cada versión

Desde `mobile/`, con el iPhone desconectado o no, no hace falta:

```bash
# 1. Proyecto nativo de PRODUCCIÓN (otro nombre e identificador; API https://api.yieldfit.app,
#    fija en el código). Borra el ios/ de desarrollo: se regenera igual con el comando sin
#    APP_VARIANT cuando vuelvas a probar en casa.
APP_VARIANT=produccion npx expo prebuild --platform ios --clean

# 2. Abrir en Xcode
open ios/YieldFit.xcworkspace
```

3. En Xcode, para **los dos targets** (la app y `ExpoWidgetsTarget`): Signing & Capabilities →
   Team = tu cuenta de pago (no el *Personal Team*).
4. Arriba, como destino: **Any iOS Device (arm64)**.
5. **Product → Archive** (unos minutos). Al terminar se abre el **Organizer**.
5b. **Antes de subir, comprobar que el Archive es de producción por dentro.** La compilación 1 salió
   con el nombre y el identificador de producción, pero con la configuración y la API de
   desarrollo: Xcode empaqueta el código leyendo `app.config.js` de nuevo y no tenía `APP_VARIANT`.
   Desde la compilación 2, el prebuild la deja en `ios/.xcode.env` y la app decide por su
   identificador nativo (`src/api/urlApi.js`). Aun así, se mira que diga `"variante":"produccion"`:
   ```bash
   grep -o '"variante":"[a-z]*"' "$(ls -dt ~/Library/Developer/Xcode/Archives/*/*.xcarchive | head -1)/Products/Applications/YieldFit.app/EXConstants.bundle/app.config"
   ```
6. **Distribute App → App Store Connect → Upload**. Xcode firma para distribución y la sube.
7. En App Store Connect → TestFlight, la compilación aparece "Procesando" (10-30 min). Después:
   añadir probadores (internos: hasta 100 con cuenta en tu equipo; externos: hasta 10 000 por
   enlace, con una revisión rápida de Apple la primera vez).

**Número de compilación:** cada subida necesita un `buildNumber` mayor en `mobile/app.config.js`
(`ios.buildNumber`), aunque la versión (`version`, 1.0.0) no cambie. Subidas: 1 (no sirve, con la
API de desarrollo dentro), 2 y 3 (bloque 12c: la app con todo lo que tiene la web), 4 (bloque 12e: espaciados y botón
primario como la web), 5 (bloque 13 hasta el 13d: modo Lite/Pro, peso corporal, músculos,
calentamientos y la sección Volumen), 6 (13e: la sección Fuerza), 7 (13f, 13g, 13h, 16, 19 y 20: datos en la sesión, Volumen de un
vistazo, carpetas, lugar e intervalos) y 8 (14: uso sin conexión).

## Ficha de la app (borrador)

- **Subtítulo** (30 caracteres): *Tu progreso como una cartera*
- **Descripción:**
  > Yield Fit registra tus entrenamientos de fuerza y te enseña el progreso como el rendimiento
  > de una cartera: cada ejercicio es un activo y su 1RM estimado, el valor.
  >
  > - Empieza una rutina y apunta series, peso y repeticiones; la vez anterior sale en gris.
  > - El descanso sigue con el móvil bloqueado y suena al terminar.
  > - Récords personales al guardar, y tu racha de semanas en un widget.
  > - Sin cobertura en el gimnasio, la sesión se guarda en el móvil y se sube sola después.
  >
  > Las rutinas, el historial y las gráficas, en yieldfit.app con la misma cuenta.
- **Palabras clave:** gimnasio,fuerza,entrenamiento,1RM,rutinas,series,progreso,récords
- **Categoría:** Salud y forma física.
- **URL de soporte:** https://yieldfit.app/soporte
- **URL de la política de privacidad:** https://yieldfit.app/privacidad
- **Capturas:** las pide para el iPhone de 6,9" (o 6,5"). Se sacan del simulador del iPhone 16 Pro
  Max con la cuenta de revisión (docs/movil.md, "En el simulador").

## Privacidad en App Store Connect (borrador)

App Store pregunta qué datos **recoge** la app (los que salen del móvil hacia el servidor) y para
qué. Según la nota de privacidad (`/privacidad`):

| Tipo de dato (App Store) | Qué es en Yield Fit | ¿Vinculado a ti? | Uso |
|---|---|---|---|
| Información de contacto → Nombre | Nombre completo | Sí | Funcionalidad de la app |
| Información de contacto → Correo electrónico | Email de la cuenta | Sí | Funcionalidad de la app |
| Salud y forma física → Forma física | Entrenamientos, series (con su hora), pesos, esfuerzo, notas, músculos y perfil de cada ejercicio | Sí | Funcionalidad de la app |
| Salud y forma física → Salud | Peso con su historial (un registro al día) y altura, opcionales | Sí | Funcionalidad de la app |
| Otros datos | Fecha de nacimiento, género (opcional) | Sí | Funcionalidad de la app |
| Identificadores → ID de usuario | El id de tu cuenta | Sí | Funcionalidad de la app |

- **Seguimiento (tracking): no.** Sin publicidad, sin analítica, sin compartir con terceros.
- No se recogen: ubicación, contactos, fotos, datos de uso ni diagnósticos.
- Lo que se queda en el iPhone (el token en el Keychain, el entreno en curso, los avisos y el
  widget) **no cuenta** como recogido: no sale del móvil.

Si la app empieza a recoger algo más, se cambia aquí, en la nota de privacidad y en App Store
Connect a la vez.

## Información para la revisión de Apple

Apple entra en la app para revisarla y necesita una cuenta que funcione:

1. Crear en la app (o en yieldfit.app) una cuenta solo para la revisión, con un email tuyo de
   alias, y dejarle **una rutina** creada en la web para que pueda empezar una sesión.
2. Ponerla en App Store Connect → la versión → **Información de la revisión** (usuario y
   contraseña). Nunca en el repo.
3. Notas para el revisor (borrador): *"Inicie sesión con la cuenta de prueba. Toque la rutina
   para empezar una sesión, marque una serie para ver el descanso (Live Activity en la pantalla
   bloqueada). Las rutinas se crean en https://yieldfit.app. La cuenta se elimina en Cuenta →
   Eliminar mi cuenta."*
