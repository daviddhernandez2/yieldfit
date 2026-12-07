---
id: "12a"
titulo: "Prueba de viabilidad de la app móvil"
estado: cerrado
orden:
inicio:
cierre: 2026-11-30
tags: [bloque]
---
# Bloque 12a — Prueba de viabilidad de la app móvil

[← Índice](../README.md)

Estado: **cerrado** (2026-11-30) en iOS; lo de Android, al [12b](../roadmap.md). Planteamiento aprobado
por David el 2026-11-30, con sus ajustes (abajo). Informe de cierre al final; decisión en
[0062](../../DECISIONS.md).

## Objetivo

Comprobar que la app móvil es viable con **React Native y Expo**, para iOS y Android, como otro
cliente de la misma API ([0058](../../DECISIONS.md)). La web sigue igual.

Primera versión de la app (bloque 12): iniciar sesión, empezar una rutina, sesión activa con el
temporizador de descanso animado con el móvil bloqueado (Live Activity en iOS, notificación fija
con cuenta atrás en Android) y un widget en los dos sistemas. El resto sigue en la web de momento.
El cardio, bloqueado como en la web hasta el 6b, con la sesión activa pensada para añadirlo.

## Ajustes de David al aprobarlo (2026-11-30)

- **`mobile/` en este repo.**
- **Auth:** el modo móvil (token de renovación en el cuerpo) **solo se acepta si la petición no
  trae cabecera `Origin`**: un navegador siempre la envía y una app nativa no. Igual que en la
  web: rotación, detección de reutilización, límite de intentos y que cerrar sesión invalide el
  token. **Una prueba por cada caso.**
- **Design system:** los tokens de la app se **generan con un script desde el mismo `tokens.json`**
  que la web, nunca copiados a mano. La revisión de diseño del bloque 10 entra aquí.
- **Live Activities con `expo-widgets` y el módulo de Kotlin:** sí; el módulo se explica antes de
  escribirlo.
- **Pruebas:** iPhone con iOS 27.2.1; **sin Android físico** (emulador). Siempre contra la API de
  desarrollo (`yieldfit-dev`) por la red de casa, **nunca contra producción** hasta la versión de
  los probadores. El permiso de iOS para http local, **solo en la configuración de desarrollo**.
- **Probadores de Google:** con fechas en el plan (abajo). David empieza a buscar a los 12.

## Planteamiento

El 12a no es la app: es una **prueba pequeña** que demuestra que las piezas difíciles funcionan en
un iPhone y un Android de verdad, para decidir el bloque 12 sin sorpresas. Termina con un sí o un
no y la lista de decisiones del 12. David no sabe Swift ni Kotlin: cada pieza nativa se explica
concepto a concepto antes de usarla.

### Qué tiene que demostrar (criterios de salida)

1. Una app Expo en `mobile/` que **inicia sesión** contra la API y **mantiene la sesión** tras
   cerrar la app.
2. **Lista las rutinas** con su Miniatura, dibujada con los mismos datos de `compartido/`.
3. Un **descanso de 90 s** que sigue contando con el móvil bloqueado: Live Activity en iOS y
   notificación fija con cuenta atrás en Android, también con la app cerrada.
4. Un **widget mínimo** en cada sistema con un dato que escribe la app (p. ej. la racha).
5. El **design system** (colores, Geist, radios, iconos) leído de una sola fuente, no copiado.
6. Las dos apps **instaladas en tus móviles** con un development build.

Fuera del 12a: la sesión activa completa, las gráficas y las tiendas, que son el 12.

### Las nueve preguntas, con lo que propongo

1. **Estructura: `mobile/` en este repo.** Encaja con cómo está hoy (sin `package.json` en la
   raíz; cada parte con el suyo) y con `compartido/`, que ya existe para esto. Metro (el
   empaquetador de React Native) se configura para leer `../compartido`, como hicimos con Vite.
   Lo que se comparte va pasando a `compartido/` cuando la app lo necesite: el 1RM (Epley), el
   formato de cifras y fechas y el esfuerzo (RPE/RIR). *Descartado:* repo aparte (duplicaría ese
   código) y npm workspaces (cambia toda la instalación del proyecto para poco a cambio).
2. **Expo: development build, no Expo Go.** Las Live Activities y los widgets (`expo-widgets`) no
   funcionan en Expo Go. Un *development build* es tu propia versión de Expo Go con las piezas
   nativas de la app dentro. **EAS** es el servicio de Expo que compila en la nube; su plan
   gratuito da unas 15 compilaciones de iOS y 15 de Android al mes, en cola lenta. Propuesta:
   compilar en local con Xcode mientras se prueba (gratis e ilimitado) y usar EAS para las
   versiones de las tiendas en el 12. SDK: la última estable cuando empecemos (hoy la 57; la 58
   está en beta).
3. **Auth nativa.** Hoy el token de renovación viaja en una cookie `httpOnly` (`path /api/auth`,
   `sameSite lax`), que en una app nativa no se gestiona bien. Propuesta: **mismas rutas**; si la
   petición trae la cabecera `X-Cliente: movil`, el servidor devuelve el token de renovación en el
   cuerpo en vez de en la cookie, y lo acepta en el cuerpo en `/refresh` y `/logout`. La app lo
   guarda en `expo-secure-store` (Keychain en iOS, Keystore en Android), **nunca** en
   AsyncStorage. La web no cambia. La rotación y la detección de reutilización por familia ya
   existen y sirven igual. *Descartado:* rutas `/api/auth/movil/*` aparte (duplica la lógica) y
   gestionar la cookie a mano en la app (frágil).
4. **Descanso con el móvil bloqueado.**
   - **iOS:** Live Activity con `expo-widgets` (estable desde el SDK 56): se escribe como
     componente de React, sin SwiftUI a mano. La cuenta atrás la pinta el propio sistema, así que
     sigue con la app cerrada; lo que no se puede sin servidor de notificaciones (APNs) es
     *cambiarla* con la app cerrada. Para el descanso basta: se crea con la hora de fin y el
     sistema cuenta solo.
   - **Android:** no existe la Live Activity. El equivalente es una **notificación fija con
     cronómetro en cuenta atrás**, que también cuenta el sistema. Expo no lo trae: hace falta un
     módulo nativo pequeño en Kotlin (unas decenas de líneas), que se explica antes de escribirlo.
     Pide permiso de notificaciones (Android 13+).
5. **Widgets.** iOS con `expo-widgets` (React, sin Xcode a mano; comparte datos con la app por un
   *App Group* que gestiona Expo). Android: `expo-widgets` también lo trae, pero solo desde el SDK
   58 (beta) y con un subconjunto de componentes; la alternativa madura es
   `react-native-android-widget`, que pinta una vista de React Native como imagen. Propuesta:
   probar primero `expo-widgets` en los dos (una sola librería) y, si Android falla, la otra. El
   widget **no se actualiza solo** cuando quiere: muestra lo último que escribió la app, y el
   sistema limita cuántas veces se refresca (en Android, cada 30 minutos como mínimo).
6. **Gráficas.** La primera versión de la app **no tiene gráficas**, así que se decide en el 12 o
   después. Candidatas: **Victory Native XL** (dibuja con Skia, va bien con años de datos;
   necesita development build, que ya tendremos) y **react-native-gifted-charts** (SVG, más
   sencilla). Propuesta: Victory Native XL, por el volumen de historial.
7. **Design system en React Native, una sola vez**, con la revisión del bloque 10:
   - **Tokens:** una fuente única de colores, espacios, radios y tamaños en `compartido/`
     (`tokens.js`), sacada de `tokens.json` del design system. La app la lee directamente; la
     web sigue con `variables.css` y una prueba comprueba que los dos coinciden.
   - **Geist y Geist Mono** con `expo-font`, desde los mismos archivos de fontsource.
   - **Regla de dos familias:** los trazos de `Icono` pasan a `compartido/` y en la app se pintan
     con `react-native-svg`. La **Miniatura** se reutiliza casi entera: `trazosPictograma.js` ya
     devuelve trazos SVG, válidos en React Native tal cual.
   - **Radios concéntricos:** misma regla (tarjeta 24 − relleno 16 = 8), desde los tokens.
   - **Foco de la vista ampliada:** en el móvil no hay anillo de teclado; lo que cuenta es el lector
     de pantalla. Al abrir, el foco de VoiceOver/TalkBack va al título del diálogo, y al cerrar
     vuelve a la Miniatura.
   - El cristal (desenfoque) con `expo-blur`.
8. **Cuentas y tiendas.** Apple Developer, 99 €/año; Google Play, 25 $ una vez. Riesgos:
   - **Apple** exige poder **borrar la cuenta desde la app** (ya existe en la API: hay que ponerlo
     en la app), una cuenta de prueba para el revisor y la ficha de privacidad. Al no haber login
     de terceros, no obliga a "Iniciar sesión con Apple".
   - **Google:** una cuenta personal nueva necesita una **prueba cerrada con 12 personas durante 14
     días** antes de publicar en producción. Para los amigos, mejor la *prueba interna* (hasta 100
     personas, sin revisión) en Google y **TestFlight** en iOS.
9. **Arranque en frío de Render.** El plan gratuito se duerme a los 15 minutos y tarda unos 50 s
   en despertar: en el gimnasio, al abrir la app, es mala experiencia. Para el 12a da igual (la app
   enseña "despertando", como la web). Propuesta: pasar al plan de pago más barato de Render
   antes de dar la app a los amigos (en el 12), no ahora.

### Probado en el iPhone (2026-11-30)

Pasos 1 a 3 instalados en el iPhone de David (iOS 27.2.1, *Personal Team*) contra la API de
desarrollo de la red de casa: inicio de sesión, restaurar la sesión al reabrir la app, cerrar
sesión y lista de rutinas con su Miniatura, todo correcto. Cómo se instala y los tropiezos de la
primera vez, en [docs/movil.md](../movil.md).

### Paso 4 en iOS y Android aplazado (2026-11-30)

Probado en el iPhone: la Live Activity del descanso se ve en la pantalla bloqueada y en la Dynamic
Island, el aviso suena a su hora con el móvil bloqueado, ±15 s lo reprograma y "Saltar" lo cancela.
La parte de iOS del paso 4 queda cerrada.

**Android pasa a un bloque propio, el [12b](../roadmap.md)** (decisión de David): no hay Android
físico y el iPhone va primero. Se queda hecho y con pruebas el permiso de alarmas exactas
(`SCHEDULE_EXACT_ALARM`, no `USE_EXACT_ALARM`, que Google Play reserva a apps de alarma o calendario):
se comprueba antes de programar; si falta, el primer descanso lo explica y lleva a Ajustes, y si no
se concede el aviso se programa igual, no exacto, avisando del retraso. Falta probarlo en Android.

### Cómo se haría (pasos del 12a, cada uno revisable)

1. `mobile/` con Expo, Metro leyendo `compartido/`, tokens y Geist; pantalla de inicio de sesión.
2. Auth nativa en el servidor (cabecera `X-Cliente`) con sus pruebas, y en la app con
   `expo-secure-store`.
3. Lista de rutinas con la Miniatura.
4. Descanso: Live Activity (iOS) y notificación con cuenta atrás (Android).
5. Widget mínimo en los dos.
6. Informe: qué funcionó, qué no, decisiones del 12 y la entrada de DECISIONS.

### Probadores de Google (fechas)

Una cuenta personal nueva de Google Play necesita una **prueba cerrada con al menos 12 probadores
seguidos durante 14 días** antes de poder publicar en producción.

| Cuándo | Qué |
|---|---|
| Desde el 2026-11-30 | David busca a los 12 (cuentas de Google con Android; mejor 14-15 por si alguno se cae). |
| Al empezar el bloque 12 | Ficha de la app en Play Console y lista de probadores. |
| Primera versión del 12 (estimado: mediados de diciembre de 2026) | Se sube a la prueba cerrada y empiezan los 14 días. |
| 14 días después (estimado: finales de diciembre de 2026) | Se pide acceso a producción; Google lo revisa (días). |

Con Android en el 12b (2026-11-30), los 14 días empiezan con la primera versión del 12b, no del 12. Las fechas del 12 son estimaciones: se ajustan al empezar ese bloque. Sin Android físico, las
notificaciones y el widget de Android se prueban en el emulador; los probadores serán la primera
prueba en móviles reales.

### Qué tenía que decidir David (resuelto arriba)

- Las propuestas de arriba (sobre todo la 1, la 3 y la 7).
- **Con qué móviles se prueba:** tu iPhone (¿qué iOS?) y ¿tienes un Android físico? El emulador
  de Android sirve para casi todo, pero no para fiarse de las notificaciones ni del widget.
- **Instalar fuera del repo** (regla 12): para Android hacen falta Android Studio y su SDK (varios
  GB). Te diré versión, tamaño y cómo desinstalarlo antes de hacerlo.
- **Contra qué API se prueba:** la de desarrollo, desde el móvil por la red de casa (hay que
  arrancar el servidor escuchando en la IP local), o la de producción con tu cuenta.

## Informe de cierre (2026-11-30)

**Resultado: sí, la app es viable con Expo en iOS.** Todo lo difícil funciona en el iPhone de David
(iOS 27.2.1, *Personal Team*) contra la API de desarrollo:

| Criterio | Cómo quedó |
|---|---|
| 1. Iniciar sesión y mantenerla | Modo móvil de la auth (`X-Cliente: movil`, sin `Origin`), token de renovación en el Keychain. Probado: entrar, reabrir la app con la sesión y salir. |
| 2. Rutinas con su Miniatura | Los mismos datos de `compartido/` que la web (pictogramas e iconos). |
| 3. Descanso con el móvil bloqueado | Live Activity (pantalla bloqueada y Dynamic Island) y aviso que suena a su hora; ±15 s lo reprograma y "Saltar" lo cancela. |
| 4. Widget mínimo | Widget **Racha** (pequeño y mediano) con los textos del Dashboard de la web (`compartido/actividad.js`). La app lo escribe en el *App Group* y deja programado el cambio del lunes. Comprobado en el simulador que el *App Group* recibe los datos; el aspecto, en el iPhone de David. |
| 5. Design system de una sola fuente | `compartido/tokens.json` → `variables.css` (vigilado por prueba) y `mobile/src/tema/tokens.js` (generado). |
| 6. Instalada en el móvil | Development build en el iPhone. Android, al 12b. |

**Lo que costó (y queda en [docs/movil.md](../movil.md)):** firmar con el *Personal Team*, el modo
de desarrollador, el permiso de red local, y que `expo run:ios` no regenera `ios/` al añadir un
plugin nativo (`npx expo prebuild --platform ios --clean`). El App Group también funciona con el
*Personal Team*.

**Lo que aprendimos para el 12:**
- Los widgets y la Live Activity no pueden importar nada de la app: textos y colores van en las
  props, ya preparados por funciones puras con pruebas. Las props se guardan en las preferencias
  compartidas de iOS, que **no admiten `null`** (se quitan antes de enviarlas).
- El widget no se entera de nada si la app no se lo dice: se le deja una línea de tiempo (ahora y
  el lunes a las 00:00) para que la racha cambie sola.
- Revisión en el simulador: el Xcode instalado no trae la app Simulator con ventana, así que no se
  puede tocar la pantalla. Las capturas se hacen con `xcrun simctl io … screenshot` y una cuenta de
  desarrollo que entra sola (`EXPO_PUBLIC_ENTRAR_COMO` al arrancar Metro, nunca en `.env`).

**Decisiones del 12 (ya tomadas por David, 2026-11-30):** iOS primero; pasar a `compartido/` el
1RM, los formatos y el esfuerzo; sesión activa completa reutilizando el descanso; que sobreviva a
cerrar la app y se guarde con reintento sin cobertura; widget con datos reales; registro y borrado
de cuenta en la app; pictogramas y vista ampliada; la revisión de diseño del bloque 10.

