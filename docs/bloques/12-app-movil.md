---
id: "12"
titulo: "La app móvil (iOS)"
estado: cerrado
orden:
inicio:
cierre: 2026-12-01
tags: [bloque]
---
# Bloque 12 — La app móvil (iOS)

[← Índice](../README.md)

Estado: **cerrado** (2026-12-01): la app está en **TestFlight**, versión 1.0.0 (2), probada por David
con su cuenta real. Primero iOS; Android en el [12b](../roadmap.md); lo que tiene la web y aún no la
app, en el 12c. Decisiones en [0062](../../DECISIONS.md) (viabilidad, [12a](12a-app-movil.md)) y
[0063](../../DECISIONS.md) (este bloque).

Esta página cuenta **cómo está montada la app**, para poder explicarla. Cómo instalarla en el
iPhone, en [docs/movil.md](../movil.md).

## La idea en una frase

La app es **otro cliente de la misma API** que la web: no tiene base de datos propia ni lógica de
negocio propia. Lo que la web y la app hacen igual (calcular, validar, preparar lo que se envía)
está escrito **una sola vez** en `compartido/`, con sus pruebas; cada una solo pinta y guarda a su
manera.

```mermaid
flowchart LR
  subgraph compartido["compartido/ (una sola vez, con pruebas)"]
    SA[sesionActiva.js<br/>empezar, reducer, resumen, envío]
    F[formato.js · esfuerzo.js · unaRM.js<br/>records.js · opciones.js · registro.js]
    P[pictogramas.js · iconos.js · tokens.json]
  end
  Web[client/ — la web] --> compartido
  App[mobile/ — la app] --> compartido
  Servidor[server/ — la API] --> F
  Web -- HTTPS --> API[(API)]
  App -- HTTPS, modo móvil --> API
```

## Qué hay en cada carpeta de `mobile/`

| Carpeta | Qué es |
|---|---|
| `app/` | Las **pantallas**. Con Expo Router, cada archivo es una pantalla y su nombre es su dirección (`app/sesion.jsx` → `/sesion`). `_layout.jsx` envuelve a todas (fuentes, pila de pantallas). |
| `src/api/` | Hablar con la API: el cliente con el **modo móvil** de la auth (token de renovación en el Keychain) y la URL según la variante. |
| `src/sesion/` | La **sesión en curso** en el móvil: guardarla en un archivo, empezar una rutina, guardarla con reintento sin cobertura y las piezas de su pantalla. |
| `src/descanso/` | El **descanso** con el móvil bloqueado: Live Activity y aviso al terminar. |
| `src/widget/` | El **widget** Racha de la pantalla de inicio. |
| `src/datos/` | Lo que varias pantallas comparten en memoria: el usuario y las opciones de ejercicio. |
| `src/componentes/` | Piezas de interfaz reutilizables (botones, campo, icono, Miniatura). |
| `src/tema/` | Colores, espacios y fuentes, **generados** desde `compartido/tokens.json` (nunca a mano). |

## Las pantallas

```mermaid
flowchart TD
  E[Entrada<br/>app/index.jsx] -->|sin sesión| L[Inicio de sesión]
  L --> R[Registro]
  E -->|sesión abierta| T[Entrenamiento<br/>lista de rutinas]
  E -->|entreno a medias| S[Sesión activa]
  L --> T
  R --> T
  T -->|tocar una rutina| S
  T --> C[Cuenta]
  S -->|tocar un pictograma| V[Vista ampliada]
  S -->|terminar| T
  C -->|cerrar sesión / eliminar cuenta| L
```

- **Entrada:** si hay sesión guardada entra sin pedir la contraseña; si había un entreno a medias,
  vuelve a él (cerrar la app no lo interrumpe).
- **Entrenamiento:** las rutinas con su pictograma. Arriba, la sesión en curso para continuarla, o
  el aviso de una sesión que quedó sin guardar. Al volver de guardar, el aviso de récords.
- **Sesión activa:** como en la web: series con peso y reps (en gris, lo de la vez anterior),
  marcar hecha (rellena con la vez anterior), esfuerzo si está activado en Perfil, añadir y quitar
  series, notas, terminar o descartar. El descanso abajo, con −15 s, +15 s y Saltar.
- **Vista ampliada:** el pictograma en grande con el nombre, el grupo y el tipo.
- **Registro** y **Cuenta** (cerrar sesión, privacidad y eliminar la cuenta con la contraseña).

Lo demás (historial, gráficas, editar rutinas y ejercicios, perfil) sigue en la web de momento.

## Cómo funciona una sesión de entrenamiento

1. **Empezar** (`src/sesion/empezar.js`): se piden la rutina, tus ejercicios y las opciones;
   `prepararSesion` (compartido) decide qué entra y qué se bloquea (el cardio), igual que en la web.
2. **Mientras dura**: cada cambio pasa por el **reducer compartido** (`compartido/sesionActiva.js`),
   el mismo que usa la web, y se escribe en un **archivo del móvil** (`src/sesion/index.js`). Por
   eso puedes cerrar la app y volver.
3. **Descanso**: al marcar una serie, la app le dice al sistema **a qué hora termina** el descanso.
   El sistema pinta la cuenta atrás en la pantalla bloqueada (Live Activity) y hace sonar el aviso
   a esa hora, **aunque la app esté cerrada**. La app no cuenta el tiempo.
4. **Terminar**: se prepara el envío (`construirEnvio`, compartido) y se manda a la API.
   - Con cobertura: se guarda, se actualiza el widget y vuelves a la lista con tus récords.
   - **Sin cobertura** (o si el servidor falla): la sesión queda **pendiente** en el móvil, ya
     preparada, y se reintenta sola al volver a la app y cada 30 s. Antes de reenviarla se mira si
     ya llegó (por si se perdió solo la respuesta): así **nunca se guarda dos veces**.
   - Si el servidor dice que algo no vale (por ejemplo, un ejercicio que borraste en la web), no se
     reintenta: la sesión vuelve a estar en curso con el mensaje, sin perder nada.

```mermaid
sequenceDiagram
  participant A as App
  participant M as Archivo del móvil
  participant API
  A->>M: cada cambio de la sesión
  A->>API: Terminar (POST /api/sessions)
  alt hay cobertura
    API-->>A: guardada (+ récords)
    A->>M: borrar
  else sin cobertura o error del servidor
    A->>M: pendiente (lo que se iba a enviar)
    loop al volver a la app y cada 30 s
      A->>API: ¿ya está? (últimas sesiones, misma hora de inicio)
      alt ya estaba
        A->>M: borrar
      else no estaba
        A->>API: reenviar
      end
    end
  end
```

## El widget y el descanso

- **Widget Racha** (`src/widget/`): las semanas seguidas entrenando, con los mismos textos que el
  Dashboard de la web. El widget no calcula nada: la app le deja escrito lo que tiene que pintar
  (en un *App Group*, una carpeta que comparten la app y el widget) y, además, lo que tocará el
  lunes a las 00:00, para que la racha cambie sola aunque no abras la app.
- **Descanso** (`src/descanso/`): explicado en el [12a](12a-app-movil.md). El permiso de
  notificaciones se pide en el primer descanso, con una frase que explica para qué.

## Seguridad y privacidad

- El **token de renovación** va en el Keychain del iPhone (solo con el móvil desbloqueado y sin
  copiarse a iCloud). El de acceso, solo en memoria.
- La sesión en curso va en un archivo de la app (no es secreta: series y pesos).
- **Eliminar la cuenta** desde la app (lo exige Apple a las apps que dejan crear cuentas): pide la
  contraseña, borra todo en el servidor y limpia el móvil (token, sesión, descanso y widget).

## Ayudas solo de desarrollo

En la variante de desarrollo, dos variables que se pasan **al arrancar Metro** (nunca en `.env`) y
que en producción no existen: `EXPO_PUBLIC_ENTRAR_COMO` (entra con la cuenta del seed) y
`EXPO_PUBLIC_CAPTURA` (abre una pantalla concreta). Sirven para revisar la app en el simulador,
que en este Mac no se puede tocar ([docs/movil.md](../movil.md)).

## Decisiones técnicas de este bloque (para el cierre y DECISIONS)

- **Sin duplicados al reintentar, sin tocar el servidor:** antes de reenviar una sesión pendiente,
  la app busca entre tus últimas 20 sesiones una con la misma hora de inicio (en milisegundos) y la
  misma rutina. Alternativa descartada: una clave de idempotencia en el modelo Session, que
  necesitaba un índice nuevo en producción.
- **La sesión en curso en un archivo** (`expo-file-system` 58.0.13, la versión con más de dos
  semanas; ya venía con Expo) y no en el Keychain, que es para secretos pequeños.
- **Lo común, a `compartido/`** (con sus pruebas): sesión activa, 1RM, formatos, esfuerzo, récords,
  opciones, registro, catálogo, valores por defecto y racha. La web usa los mismos archivos: el
  merge cambia `server/**` y `compartido/**`, así que Render vuelve a desplegar.
- **Reemplazar y añadir ejercicios:** la pantalla de elegir no toca la sesión; deja las acciones
  del reducer y la sesión las aplica al volver (un solo sitio cambia y guarda la sesión).
- **Nota de privacidad** (decisión de David, 2026-11-30): cuenta que la app guarda la sesión en
  el Keychain y el entreno en curso, los avisos y los datos del widget en el propio iPhone, y que la
  cuenta también se borra desde Cuenta en la app.
- **La app en español** (`CFBundleDevelopmentRegion`): sin eso, el selector de fechas y los
  botones del sistema salían en inglés.

## Preparar TestFlight (2026-11-30)

Decisiones de David: compilar con **Xcode en el Mac** (no EAS) y una página pública de **ayuda en
`/soporte`** como URL de soporte (sin email). Hecho:

- **Variante de producción** (`APP_VARIANT=produccion`): "Yield Fit", `app.yieldfit.mobile`,
  versión 1.0.0 (compilación 1), API **fija en el código** (`https://api.yieldfit.app/api`), solo
  https (se apaga el `NSAllowsLocalNetworking` que la plantilla de Expo pone por su cuenta) y el
  cifrado declarado como exento (`ITSAppUsesNonExemptEncryption`).
- **Ayuda** en https://yieldfit.app/soporte (enlazada desde Cuenta en la app).
- **Procedimiento, ficha, privacidad de App Store y cuenta de revisión:** [docs/app-store.md](../app-store.md).

## Alineado con el design system (2026-12-01)

David señaló que la app se salía de lo decidido para la web y del design system. Leídas sus
tarjetas, se corrigió:

- **Icono y arranque:** el "icono de app principal" del grupo IconoApp (logotipo 2.0, isotipo al
  60 % sobre `#0D0D0D`), no un diseño nuevo; el arranque, el isotipo sobre `color-bg`.
- **Botones** (`src/componentes/Boton.jsx`): las variantes de la tarjeta Button (`primary` de
  cristal con borde de luz en degradado, `outline`, `danger` tonal, `ghost`) y sus tamaños
  (`sm` 36, `md` 48, `lg` 52 para el CTA).
- **BotonIcono** (círculo de 40 en surface-1 o sin fondo de 32, zona táctil de 48, icono de 20) y
  **DeleteButton** (`BotonEliminar`) para entrar a un borrado.
- **ConfirmDialog** (`src/componentes/Dialogo.jsx`) en vez de los avisos nativos de iOS, con los
  textos de la web.
- **RadioGroup** del mismo ancho, **controles de 48**, valores de **Esfuerzo** de 52 × 44 (5 por
  fila a 375) y la barra del descanso en **cristal** (`color-bg-glass`).
- **Widget Racha:** la LlamaRacha de la web en sus tres estados (imágenes del mismo SVG y tokens,
  copiadas al App Group) y el anillo de la semana actual.

## TestFlight (2026-12-01)

- **Compilación 1 (no sirve):** por fuera era de producción (nombre, identificador, firma), pero
  por dentro llevaba la configuración y la API de desarrollo. `APP_VARIANT` solo existía durante el
  `prebuild`; al hacer el Archive, Xcode vuelve a leer `app.config.js` para empaquetar el código, y
  sin la variable eligió desarrollo. Se vio al abrirla: "API de desarrollo no responde".
- **Compilación 2:** dos capas para que no se repita. El prebuild deja `APP_VARIANT` en
  `ios/.xcode.env` (lo cargan las fases de Xcode que empaquetan) y la app decide la variante por su
  **identificador nativo** (`varianteDeLaApp` en `src/api/urlApi.js`, con `expo-application`), no
  por la configuración empaquetada. Antes de subir, se comprueba el Archive
  ([docs/app-store.md](../app-store.md), paso 5b).
- **Firma:** hace falta un certificado **Apple Distribution** (el de desarrollo da el error 90035).
  Apple no deja reutilizar el identificador de una app borrada en App Store Connect: se restaura.
- **Ayuda** abría la portada: `/soporte` estaba en la rama y no en `main`. Se arregló con el merge.

## Lo que falta

- **12c, todo lo que tiene la web:** historial, gráficas y grupos, Dashboard, editar rutinas y
  ejercicios (también reordenar arrastrando y crear ejercicios), perfil, la intro y el aviso de
  "despertando el servidor" que la web ya tiene (Render gratuito tarda 30-60 s tras 15 min sin uso).
  Decisiones de David (2026-12-01): gráficas con `react-native-svg`; las páginas `/developer` y la
  importación de Strong, solo en la web (la app enlaza a ella).
- **Render:** decidir si pasar al plan Starter antes de publicar en la App Store.
- **Design system:** añadir el icono "hecho" (el check de la sesión) al grupo Icons, y una tarjeta
  para la Live Activity del descanso (hoy, diseño mínimo con el símbolo del reloj de iOS).
- **Aviso de desarrollo sin leer:** al abrir la vista ampliada o la pantalla de elegir sale un
  aviso amarillo de desarrollo ("Open debugger to view warnings") que en el simulador no se pudo
  leer; en el iPhone no apareció (David, 2026-12-01).
- **App de desarrollo fuera de casa:** sin `expo-dev-client` no se puede elegir el servidor de
  Metro; se arregla compartiendo internet desde el iPhone y recompilando
  ([docs/movil.md](../movil.md)). Valorar `expo-dev-client` en el 12c.
