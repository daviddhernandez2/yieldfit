# App móvil: instalar la versión de desarrollo en el iPhone

[← Índice](README.md)

Cómo poner **Yield Fit (dev)** en un iPhone físico para probarla contra la API de desarrollo de la
red de casa (bloque 12a). La app es `mobile/` (Expo, React Native); la decisión, en
[0058](../DECISIONS.md) y la [página del 12a](bloques/12a-app-movil.md).

## Una sola vez

1. **Xcode** desde la App Store. Después, en el Terminal (piden la contraseña del usuario del Mac;
   al escribirla no se ve nada):
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   sudo xcodebuild -license accept
   xcodebuild -runFirstLaunch
   ```
   `xcode-select -p` tiene que responder `/Applications/Xcode.app/Contents/Developer`.
2. **CocoaPods** con Homebrew: `brew install cocoapods` (1.17.0; unos 210 MB con Ruby). Se
   desinstala con `brew uninstall cocoapods && brew autoremove` y
   `rm -rf ~/.cocoapods ~/Library/Caches/CocoaPods`. React Native guarda además sus binarios en
   `~/Library/Caches/ReactNative` (se pueden borrar; se vuelven a descargar).
3. **Cuenta en Xcode:** Xcode → Settings → Accounts → **+** → Apple ID. Con el *Personal Team*
   (Apple ID gratuito) la app **caduca a los 7 días** y hay que reinstalarla; con la cuenta de
   Apple Developer, no.
4. **El iPhone, con cable:** desbloquearlo y **Confiar en este ordenador**. Después, **Modo de
   desarrollador**: Ajustes → Privacidad y seguridad → Modo de desarrollador (aparece tras
   conectarlo a Xcode; si no, Xcode → Window → Devices and Simulators), activarlo, reiniciar y
   **Activar** al arrancar.
5. **`mobile/.env`** a partir de `mobile/.env.example`: la URL de la API con la **IP del Mac en la
   red de casa** (no `localhost`) y el **Team ID** (`APPLE_TEAM_ID`).

## Instalar (cada vez que cambia algo nativo)

Con el servidor de desarrollo en marcha (`npm run dev` en `server/`) y el iPhone conectado y
desbloqueado, desde `mobile/`:

```bash
npx expo run:ios --device
```

Genera `ios/` (no se sube al repo), instala los pods, compila, instala **Yield Fit (dev)** y
arranca Metro, que le sirve el código por la Wi-Fi. La primera vez tarda varios minutos.

**La primera vez que se abre:**
- *Personal Team:* Ajustes → General → **VPN y gestión de dispositivos** → tu Apple ID → **Confiar**.
- **Red local:** tocar **Permitir**. Si se negó o no salió, Ajustes → Privacidad y seguridad →
  **Red local** → Yield Fit (dev), activado. Sin él la app se queda **en negro**: no llega a Metro.

## Cada día

Si solo cambia código JavaScript (pantallas, estilos), no hace falta reinstalar: basta con
arrancar Metro y abrir la app. Los cambios se recargan solos.

```bash
npx expo start --dev-client --host lan
```

Hay que reinstalar (`npx expo run:ios --device`) si cambia algo nativo: un paquete con código
nativo nuevo, `app.config.js` o los permisos.

**Elegir el servidor de Metro** (desde el 12c, con `expo-dev-client`): al abrir la app de desarrollo
sale una pantalla con los Metro que encuentra en tu red; si no sale el tuyo, *Enter URL manually* y
`http://<IP del Mac>:8081`. Agitar el móvil abre el menú de desarrollo (recargar, volver a esa
pantalla). Ya no hace falta recompilar al cambiar de red; solo que el iPhone llegue al Mac (en una
wifi que aísla los aparatos, el punto de acceso del iPhone).

## En el simulador (para revisar pantallas)

Este Xcode no trae la app Simulator con ventana: el simulador arranca sin pantalla y no se puede
tocar. Sirve para compilar y para capturas.

```bash
# Desde mobile/. Una vez: compilar e instalar en el simulador (sin firma).
npx expo run:ios --device "iPhone 16 Pro (Yield Fit)"
# Arrancar Metro con una cuenta de desarrollo que entra sola (solo variante de desarrollo;
# en la línea de comandos, nunca en .env). La del seed es pública (server/scripts/seed.js).
EXPO_PUBLIC_ENTRAR_COMO="dev@yieldfit.test desarrollo123" npx expo start --dev-client
# Para abrir una pantalla concreta sin tocar nada, añade EXPO_PUBLIC_CAPTURA=<pantalla> al
# arrancar Metro: rutinas, sesion (empieza la primera rutina si no hay sesión), pictograma,
# registro, o una pestaña (inicio, historial, ejercicios, perfil); detalle (la última sesión) o
# editar (el Inicio en modo edición), grupo (el primero que no es "Todos") o rutina (la primera).
# Solo en desarrollo.
# Con expo-dev-client, la primera vez sale su menú encima y no se puede cerrar sin tocar: se
# apaga una vez con sus preferencias (solo en el simulador).
xcrun simctl spawn booted defaults write app.yieldfit.mobile.dev EXDevMenuIsOnboardingFinished -bool YES
xcrun simctl spawn booted defaults write app.yieldfit.mobile.dev EXDevMenuShowsAtLaunch -bool NO
# Abrir la app y decirle qué Metro usar (el puerto en el que lo arrancaste), y sacar una captura
xcrun simctl launch "iPhone 16 Pro (Yield Fit)" app.yieldfit.mobile.dev
xcrun simctl openurl booted "exp+yieldfit://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"
xcrun simctl io "iPhone 16 Pro (Yield Fit)" screenshot captura.png
# Para ver la intro (sin sesión guardada): xcrun simctl keychain booted reset
```

Lo que el widget recibe se puede leer en el *App Group* del simulador:
`xcrun simctl get_app_container <simulador> app.yieldfit.mobile.dev groups` y, dentro,
`Library/Preferences/group.app.yieldfit.mobile.dev.plist` (con `plutil -p`).

## Problemas que ya han salido

| Síntoma | Causa | Solución |
|---|---|---|
| `xcodebuild requires Xcode, but active developer directory … CommandLineTools` | `xcode-select` no apunta a Xcode | `sudo xcode-select -s …` (paso 1) |
| `No code signing certificates are available` | Xcode aún no ha creado el certificado | Abrir `mobile/ios/YieldFitdev.xcworkspace` → target → **Signing & Capabilities** → *Automatically manage signing* y el equipo; y `APPLE_TEAM_ID` en `mobile/.env` |
| Xcode: *Could not compute dependency graph* | su servicio de compilación no respondió a tiempo | ignorarlo para elegir el equipo; si molesta, cerrar Xcode y `rm -rf ~/Library/Developer/Xcode/DerivedData/YieldFitdev-*` |
| `Timed out waiting for all destinations … Developer Mode disabled` | Modo de desarrollador apagado | paso 4 |
| `Unable to launch … profile has not been explicitly trusted` | *Personal Team* sin confiar | Ajustes → General → VPN y gestión de dispositivos → Confiar |
| La app abre en negro y Metro no registra nada | sin permiso de red local | Ajustes → Privacidad y seguridad → Red local |
| `{"error":"Not Found", … GET /api no existe}` en Safari | `/api` es solo la base | probar `http://<IP>:3000/api/health` |
| `Failed to start live activity … Target does not include NSSupportsLiveActivities` | `ios/` ya existía y `expo run:ios` no lo regenera, así que el plugin nuevo (`expo-widgets`) no se aplicó | tras añadir un plugin nativo a `app.config.js`: `npx expo prebuild --platform ios --clean` y volver a elegir el equipo si hace falta |
| El widget no cambia y Metro dice `Widget: no se pudo actualizar Exception in HostFunction` | alguna prop vale `null`: las preferencias compartidas de iOS no lo admiten | quitar los `null` antes de enviarlas (`sinNulos` en `src/widget/datosWidget.js`) |
| `xcrun simctl openurl` deja un "¿Abrir en Yield Fit (dev)?" que no se puede tocar | iOS pide confirmar los enlaces abiertos desde fuera | no usar `openurl`; `xcrun simctl launch` (o reiniciar el simulador para quitarlo) |
| Fuera de casa (p. ej. en el trabajo) la app abre en negro y Metro no registra nada | hasta el 12c, la app de desarrollo no traía pantalla para elegir servidor (buscaba Metro en la IP del Mac al compilarla); y muchas wifis de empresa aíslan los aparatos entre sí | desde el 12c, elegir el servidor en la pantalla de `expo-dev-client`; si la wifi los aísla, compartir internet desde el iPhone y conectar el Mac a esa red. En `mobile/.env`, `EXPO_PUBLIC_API_URL` con el nombre del Mac (`http://<nombre>.local:3000/api`, `scutil --get LocalHostName`) para no cambiarla en cada red |
| El QR de Metro empieza por `app.yieldfit.mobile://` | `ios/` es el de producción (el de TestFlight) y Expo saca el enlace de ahí | no escanearlo; regenerar `ios/` sin `APP_VARIANT` |
| Xcode: *The workspace file … has disappeared* | `prebuild --clean` borró y regeneró `ios/` con Xcode abierto | **Close** (nunca *Re-save*: escribiría el proyecto viejo encima) |
| `expo config` no ve `appleTeamId` aunque `mobile/.env` existe | falta la línea `APPLE_TEAM_ID=` (o está mal escrita) | comprobarlo con `grep -c "^APPLE_TEAM_ID=" mobile/.env` (debe dar 1), sin mostrar el valor |
