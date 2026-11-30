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
| `expo config` no ve `appleTeamId` aunque `mobile/.env` existe | falta la línea `APPLE_TEAM_ID=` (o está mal escrita) | comprobarlo con `grep -c "^APPLE_TEAM_ID=" mobile/.env` (debe dar 1), sin mostrar el valor |
