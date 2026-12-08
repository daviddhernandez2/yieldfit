---
id: "12b"
titulo: "App móvil en Android"
estado: pendiente
orden: 7
inicio:
cierre:
tags: [bloque]
---
# Bloque 12b — App móvil en Android

[← Índice](../README.md)

Estado: **pendiente**. Aplazado desde el [12a](12a-app-movil.md) por decisión de David
(2026-11-30): no tiene un Android físico y el iPhone va primero. Va después del 13, el 16 y el 14 (uso sin conexión, que hereda), según el
[roadmap](../roadmap.md) (David, 2026-12-04).

## Qué incluye

- **Dónde probar:** el emulador de Android Studio o un móvil Android físico (se decide al empezar).
- **Descanso con el móvil bloqueado:** el módulo de Kotlin de la notificación fija con cuenta atrás
  (se explica línea a línea antes de escribirlo) y la **prueba de alarmas exactas** con Doze
  forzado. La lógica de `SCHEDULE_EXACT_ALARM` ya está en `mobile/src/descanso/` (comprobar,
  explicar la primera vez y llevar a Ajustes, aviso no exacto si no se concede); falta probarla en
  Android.
- **Widget de Android** y todo lo del 12 que dependa del sistema.
- **Lo del 12c que es solo de iOS:** revisar en Android el cristal (`expo-blur`), el fondo de la
  portada (`expo-gl`) y los gestos de arrastrar.
- **Google Play:** una cuenta personal nueva necesita una prueba cerrada con **al menos 12
  probadores durante 14 días** antes de publicar en producción. Por eso este bloque marca cuándo se
  puede salir en Android: los 14 días empiezan cuando sube la primera versión.

## Instalación propuesta (regla 12)

Pendiente de confirmar al empezar; la versión se revisa entonces.

- **Android Studio** Rabbit 2 Patch 1 (2026.2.2, del 2026-11-05: la estable más nueva con 2
  semanas al proponerla), desde el DMG de Apple chip de la página de versiones anteriores, porque
  Homebrew solo instala la última.
- **Qué se instala y dónde:** la app en `/Applications`; el SDK con NDK y CMake en
  `~/Library/Android/sdk`; el emulador con una imagen arm64 con Google APIs; el dispositivo virtual
  en `~/.android/avd`; la caché de Gradle en `~/.gradle`, y unas líneas en `~/.zshrc`
  (`ANDROID_HOME`, `platform-tools` en el `PATH` y `JAVA_HOME` al Java que trae Android Studio).
- **Cuánto ocupa:** unos **20 GB** (estimación: Studio ~3, SDK ~4-5, emulador e imagen ~4,
  dispositivo virtual en uso ~6, Gradle ~3-5).
- **Espacio en disco:** Google pide 16 GB libres como mínimo y recomienda 32; conviene tener **30 GB
  libres** antes de instalar (el 2026-11-30 había 40, que dejarían unos 20). Con 16 GB de RAM, el
  mínimo para el emulador, mejor con Xcode cerrado.
- **Desinstalar todo:**
  - borrar `Android Studio.app`;
  - `rm -rf ~/Library/Android ~/.android ~/.gradle`;
  - las carpetas `AndroidStudio2026.2` de `~/Library/Application Support/Google`,
    `~/Library/Caches/Google` y `~/Library/Logs/Google`;
  - `~/Library/Preferences/com.google.android.studio.plist`;
  - las líneas añadidas a `~/.zshrc`.
