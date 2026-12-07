---
id: "12c"
titulo: "La app con todo lo que tiene la web"
estado: cerrado
orden:
inicio:
cierre: 2026-12-02
tags: [bloque]
---
# Bloque 12c — La app con todo lo que tiene la web

[← Índice](../README.md)

Estado: **cerrado** (2026-12-02): la app tiene lo que tiene la web (salvo `/developer` e importar
de Strong, que se abren en la web) y va a TestFlight en la compilación 3. Viene del
[12](12-app-movil.md), que dejó la app en TestFlight con lo necesario para entrenar.

Decisión: [0064](../../DECISIONS.md).

## Qué se quiere (David, 2026-12-01)

La app tiene que tener **todo lo que tiene hoy la web**, y lo más fiel posible a ella. Si la app
necesita algo que el design system no tiene, se añade al sistema sin contradecirlo. La web seguirá
siendo más cómoda para editar en el ordenador, pero lo que está en la web está en la app. A partir
de ahí, las mejoras nuevas se harán para las dos.

**Solo en la web** (decisión de David): las páginas de administrador (`/developer`) y la
importación de Strong (la app enlaza a ella).

## Qué hay en la web y qué falta en la app

| Web | En la app hoy | En el 12c |
|---|---|---|
| Intro (el logotipo aparece y se va, ~2 s) | arranque con el logotipo | la misma intro |
| Portada (`Welcome`, fondo Dither en WebGL) y fondo DarkVeil | inicio de sesión directo | portada con el logotipo, sin WebGL |
| Iniciar sesión, registro | sí | — |
| Recuperar la contraseña (`/recuperar`) | no | pedir el email desde la app; el enlace del email abre la web |
| Barra de pestañas: Inicio, Historial, Entrenar, Ejercicios, Perfil | solo Entrenar y Cuenta | las 5 pestañas, como el `TabBar` de la web |
| Dashboard: widgets P/M/G, catálogo, reordenar | no | todo |
| Gráficas de progreso y grupos | no | con `react-native-svg` |
| Historial (por cursor), calendario, detalle, borrar sesión, récords | no | todo |
| Rutinas: lista, crear, editar, icono, reordenar arrastrando, acciones | lista y empezar | lo que falta |
| Ejercicios: lista, crear, editar, borrar | elegir en la sesión | lo que falta |
| Perfil: datos, esfuerzo, cambiar contraseña, eliminar cuenta | cerrar sesión, privacidad y eliminar cuenta (Cuenta) | lo que falta, en Perfil |
| Reportar un fallo | no | sí |
| Aviso "despertando el servidor" | no | sí |

## Cómo se trabaja cada pantalla

1. **Leer el design system** (README, la tarjeta de cada componente y sus assets) y la pantalla de
   la web. Lo que ya existe se copia; no se diseña de nuevo.
2. Si la app necesita algo que el sistema no tiene (por ejemplo, un gesto o una pieza de iOS), se
   **diseña en el artefacto** y David lo aprueba antes de programarlo.
3. Lo que hacen igual la web y la app (cálculos, validaciones, textos) va a **`compartido/`** con sus
   pruebas, y la web pasa a usarlo. La app solo pinta.
4. Pruebas de todo el repo, commit por paso y nueva compilación de TestFlight cuando haya algo que
   probar en el iPhone.

## Pasos (en este orden)

Primero lo que se usa cada día y lo que necesitan las demás pantallas.

1. **Base:** las 5 pestañas, la intro, el aviso "despertando el servidor" (su lógica, hoy en
   `client/src/utils/wakingUp.js`, pasa a `compartido/`) y los esqueletos de carga. Cuenta pasa a
   formar parte de Perfil.
2. **Historial:** lista paginada, calendario, detalle de una sesión con sus récords y borrarla.
3. **Dashboard:** los widgets en sus tamaños con la anatomía común; después, el catálogo, añadir y
   quitar, cambiar el tamaño y reordenar.
4. **Gráficas y grupos:** la gráfica de progreso con `react-native-svg` y crear y editar grupos.
5. **Rutinas:** crear y editar (con el icono), reordenar ejercicios arrastrando y el menú de
   acciones.
6. **Ejercicios:** lista, crear, editar y borrar (con los avisos de la web cuando está en una
   rutina).
7. **Perfil:** datos, preferencia de esfuerzo, cambiar la contraseña, recuperar la contraseña,
   reportar un fallo y el enlace a Importar de la web.
8. **Portada:** el logotipo sobre `color-bg` con entrar y crear cuenta, sin fondos de WebGL.
9. **Revisión de diseño** (pedida por David al acabar el 8): la cabecera de la app, la barra de
   pestañas con cristal y la píldora que se desliza (también en la web) y la sesión en curso como
   la de la web.
10. **Cristal y sesión** (pedido por David al revisar el 9): superficies de cristal con su contorno
   de luz en toda la app, la sesión en curso más limpia con el descanso que se carga y MiniSesion.
11. **Fondo de la portada** (pedido por David antes de pasar a producción): el Dither de la web,
   que el plan había dejado fuera.

## Hecho

**Paso 1 — Base** (2026-12-01):
- Las 5 secciones en `compartido/navegacion.js` (la web las tenía en `NavItems.jsx`). En la app, las
  pestañas son un grupo de Expo Router, `app/(pestanas)/`, con `BarraPestanas` (el `TabBar` de la
  web). Las que aún no están dicen "de momento está en la web" y la abren (`EnLaWeb`). Cuenta pasa
  a ser la pestaña Perfil.
- La intro: datos y tiempos en `compartido/marca.js`, que usan las dos. En la app, solo sin sesión
  guardada (`haySesionGuardada`, que mira el Keychain sin preguntar al servidor).
- "Despertando el servidor": `compartido/despertar.js` (antes `client/src/utils/wakingUp.js`). La
  app vigila su `fetch` y pinta `AvisoDespertando`, con el ticker de la web.
- Esqueletos de carga (`Esqueleto` y `ZonaCarga`) en la lista de rutinas.
- `expo-dev-client` 58.0.21: pantalla para elegir el Metro (docs/movil.md).

**Paso 2 — Historial** (2026-12-01):
- Lista de 20 en 20 con "Cargar más", tarjetas con duración, peso total, récords y notas; el
  calendario de días entrenados en su forma de móvil (mes y año, `src/historial/Calendario.jsx`); el
  detalle (`/historial/<id>`) con sus cifras, notas, series, esfuerzo y "Eliminar sesión".
- Lo común, a `compartido/`: `calendario.js` (antes `client/src/utils`) e `historial.js` (fecha,
  peso total y series, que la web tenía repetidos en dos páginas). El icono "nota", a `iconos.js`.
- Al guardar una sesión, la app va al Historial con el aviso de récords, como la web; sin
  cobertura, a Entrenar, que enseña la pendiente.
- El detalle va en una pila dentro de la pestaña (`historial/_layout.jsx`): conserva la barra y
  "volver" regresa a la lista.
- Componentes del design system nuevos en la app: `MarcaPR`, `Chip` y `AvisoRecords`. Las
  duraciones de movimiento (`tokens.movimiento`) se generan ya desde `tokens.json`.
- Importar de Strong abre la web. "Exportar datos" no se pone: en la web es un botón desactivado
  ("Próximamente").

**Paso 3 — Inicio (Dashboard)** (2026-12-01):
- 3a: a `compartido/`, la retícula (`reticula.js`, con `filasNecesarias` para la app), la edición
  (`edicionDashboard.js`), los rangos (`rangos.js`), `hayCambios` (`cambios.js`) y `tiempo.js`.
- 3b: los 8 widgets con la anatomía de la tarjeta Widget (`src/inicio/`): Progreso total, Sesiones,
  Racha, Frecuencia, Grupo (con el rango y "+N ejercicios"), Última sesión, Nuevos récords, Récord
  de un ejercicio y Empezar rutina. La gráfica, con `react-native-svg` y la misma curva que Recharts
  (`compartido/grafica.js`, con pruebas); al tocarla, la fecha y el progreso de ese punto.
- 3c: el modo edición (tarjeta "Editar dashboard"): borrador, tamaños, quitar, huecos, catálogo en
  hoja desde abajo (con el buscador de ejercicios, ahora común con Elegir) y arrastrar con el asa.
- **Arrastrar sin librerías:** con `PanResponder`, que trae React Native. No han hecho falta
  `react-native-gesture-handler` ni `react-native-reanimated` (el plan los preveía).
- **Barra de pestañas con desenfoque:** `expo-blur` 58.0.6 (decisión de David): sin él, el
  contenido se leía a través de la barra. Hay que reinstalar la app de desarrollo.
- Empezar una rutina, con su pregunta si hay otra en curso, en un solo sitio
  (`src/sesion/empezarConPregunta.js`) para Entrenar y el widget.
- **Pendiente:** al arrastrar, la lista no se desplaza sola cerca de los bordes (se suelta dentro de
  lo que se ve). La app sigue entrando por Entrenar: pasará a Inicio cuando el reintento de la
  sesión pendiente no dependa de esa pestaña.

**Paso 4 — Grupos** (2026-12-01):
- `app/grupo.jsx` (`/grupo` y `/grupo?id=…`): el GroupForm de la web, a pantalla completa. Nombre,
  ejercicios con el buscador común, "Todos" solo con nombre, y "Eliminar grupo". Lo abren el lápiz
  del widget y "Crear grupo nuevo" del catálogo (que, como en la web, sale del modo edición
  preguntando si había cambios).
- `src/formularios/avisoSalir.js`: "Cambios sin guardar" al salir de un formulario (también con el
  gesto de deslizar), como useAvisoSalir en la web, con `usePreventRemove` de Expo Router.
- La gráfica de progreso ya estaba en el paso 3. Crear un ejercicio desde el buscador, en el paso 6.

**Paso 5 — Rutinas** (2026-12-02):
- `app/rutina.jsx` (`/rutina` y `/rutina?id=…`): el WorkoutForm de la web en una sola página que se
  desplaza: nombre, icono (`SelectorIcono`), ejercicios añadidos en orden (arrastrar desde el asa
  con `ListaOrdenable`, también con `PanResponder`), series y descanso (`SelectorPasos`; la cuenta,
  en `compartido/pasos.js`), el buscador en línea y "Eliminar rutina".
- Entrenar: el "+" de rutina nueva y, al tocar una rutina, "¿Qué quieres hacer?" con Editar e
  Iniciar, como el WorkoutActionsModal de la web. La lista se pide de nuevo al volver.

**Paso 6 — Ejercicios** (2026-12-02):
- La pestaña Ejercicios (la página Exercises de la web): buscar, chips con "Todos", la lista en una
  tarjeta con el pictograma (tocarlo, en grande), "Próximamente" y la papelera.
- `app/ejercicio.jsx` (`/ejercicio` y `/ejercicio?id=…`): nombre, grupo, tipo y "Eliminar
  ejercicio", con el aviso de los de cardio.
- Crear un ejercicio desde los buscadores ("+ Crear «…»", `CrearEjercicio`) en rutina, grupo y
  Elegir de la sesión, como en la web.
- `Selector` (la tarjeta Select): con el aspecto del campo y, al tocarlo, una hoja con las opciones
  (en la web, el `<select>` nativo).
- A `compartido/ejercicios.js`: los textos de borrar (antes `client/src/utils/borradoEjercicio.js`),
  cuándo se ofrece crear, el tipo por defecto y los tipos bloqueados.

**Paso 7 — Perfil** (2026-12-02):
- La pestaña Perfil como la página Profile: avatar con iniciales, nombre, @usuario, datos personales
  con "Cerrar sesión" (pregunta si hay un entreno a medias), esfuerzo por serie (`RadioGrupo`, ahora
  común con el registro), cambiar la contraseña, ayuda, privacidad y eliminar la cuenta.
- Cambiar la contraseña desde la app guarda el token de renovación nuevo que da el servidor
  (`api.cambiarContrasena`, con pruebas); las comprobaciones, en `compartido/registro.js`.
- "Reportar un fallo": en la web es un botón flotante en todas las páginas; en la app va en Perfil,
  junto a la ayuda (la barra de pestañas ocupa abajo). Envía como "App y sistema" lo mismo que
  enseña (cabecera User-Agent).
- "¿Olvidaste tu contraseña?" en el inicio de sesión (`app/recuperar.jsx`); el enlace del email
  abre la web para elegir la nueva.
- A `compartido/perfil.js`: iniciales, @usuario, fecha de nacimiento y género (la web enseñaba un
  hueco con "Prefiero no decirlo"; ahora, "—").
- Importar de Strong se queda en la web: el botón Importar del Historial la abre.

**Paso 8 — Portada** (2026-12-02):
- `app/portada.jsx`: la de la web sin su fondo animado (decisión de David): el logotipo
  (`Logotipo`, con los trazos de `compartido/marca.js`, que ahora usa también el Logo de la web), el
  titular y "Iniciar sesión" y "Registrarse". Se llega después de la intro, sin sesión, y al cerrar
  sesión o eliminar la cuenta. Las secciones de presentación de debajo no se ponen en la app.
- Revisando la web (regla 15) salió que el DeleteButton de la app llevaba una papelera y el de la
  web un círculo con un menos: ahora los dos pintan el icono "eliminar" de `compartido/iconos.js`.

**Paso 9 — Revisión de diseño** (2026-12-02; tarjetas CabeceraApp, TabBar y BarraDescanso,
aprobadas por David):
- **CabeceraApp** (`mobile/src/componentes/CabeceraApp.jsx`): barra fija con el logotipo pequeño
  en el centro, la acción de la pestaña a la izquierda (editar, importar, "+") y Reportar un fallo a
  la derecha (sale de Perfil). El título sigue debajo, dentro del contenido. Al desplazar, cristal
  con desenfoque (`expo-blur`, con la protección de `requireOptionalNativeModule` para los builds
  sin él). Las pestañas la usan con `PantallaPestana`, que les da el margen de arriba.
- **Barra de pestañas:** la píldora verde se desliza a la pestaña nueva (280 ms, `ease-standard`;
  con reducir movimiento, salta). También en la web (`TabBar.jsx`).
- **Sesión en curso**, como la web: reordenar ejercicios con el asa ⋮⋮ (`ListaOrdenable`; el
  ejercicio abierto y el descanso se recolocan con `indiceTrasMover`), el crono en su píldora, la
  fecha con el año (hasta dos líneas), miniatura de 40, una línea bajo la cabecera abierta,
  "Reemplazar ejercicio" con el texto completo (gris y verde al pulsarlo, como el hover de la
  web), el contador de notas, "Terminar sesión" centrado a su ancho y "Descartar" tras una línea.
- La barra del descanso, que solo existe en la app, tiene su tarjeta **BarraDescanso**.

**Paso 10 — Cristal y sesión** (2026-12-02; tarjetas Cristal, opción B, SesionActiva y MiniSesion,
aprobadas por David; BarraDescanso queda sustituida):
- **Cristal** (`mobile/src/componentes/Cristal.jsx`): `FondoLuz` (dos halos quietos detrás de cada
  pantalla; sin algo detrás el cristal parece gris sólido), `ContornoCristal` (el borde de luz en
  diagonal, en SVG; en verde para lo activo), `estiloCristal` y `sombraCristal`. Tokens nuevos en
  `compartido/tokens.json` (`color-glass*`, `blur-glass-strong`, `color-glow-*`, `shadow-glass`).
  Las tarjetas no se desenfocan (en una lista que se desplaza iría a tirones): solo lo que flota.
- Dos trampas de `react-native-svg` resueltas en `tema/degradado.js`: ignora el alfa de un `rgba()`
  en una parada (`propsParada` lo pasa a `stopOpacity`) y estira el degradado a la caja, que aplana
  los 135° en una tarjeta ancha (`lineaEnPixeles` calcula la línea como el navegador).
- **Sesión en curso:** crono en su píldora de cristal verde, título y fecha corta en el contenido,
  tarjetas de cristal (la abierta con el contorno verde), columnas en versalitas, "+ Añadir serie" y
  "Reemplazar ejercicio" como texto y quitar una serie deslizando la fila. Al marcar una serie su
  pastilla se carga de izquierda a derecha mientras cuenta (`RellenoDescanso`: `translateX` con el
  driver nativo, para que no se trabe), y el descanso flota abajo en una píldora con el mismo
  relleno (`DescansoFlotante`). El controlador del descanso devuelve también `inicio`.
- **MiniSesion** (`mobile/src/sesion/MiniSesion.jsx`): la sesión en curso flota encima de la barra
  en todas las pestañas, con el crono (o la cuenta del descanso, que se carga), la rutina y el
  ejercicio en el que vas. Sustituye a la tarjeta de Entrenar; la sesión pendiente sigue allí.
- Fallo encontrado al revisar: `StyleSheet.absoluteFillObject` ya no existe en React Native 0.88 y
  expandir `undefined` no da error; la capa quedaba en el flujo (CabeceraApp, Calendario y la fila
  de la serie). Ahora `StyleSheet.absoluteFill`.
- Al probarlo David: salir de la sesión y volver apagaba la pastilla (la serie solo vivía en la
  memoria de la pantalla). Ahora el descanso guarda el id estable de la serie (`serieId`).
- **Intro al abrir** (decisión de David: solo mientras carga, sin añadir espera): la pantalla de
  arranque nativa es el icono de la web (80 pt sobre negro, `assets/arranque.png`, hecho con los
  datos de `ICONO_MARCA`) y la intro la continúa mientras se restaura la sesión; con sesión se
  desvanece en cuanto está lista y, sin ella, a los 1,5 s, como la web. Cambiar la pantalla de
  arranque exige `npx expo prebuild` y reinstalar.

```mermaid
flowchart LR
  S[sesion.jsx] -- cada cambio --> G[(guardado: archivo del móvil)]
  S -- marcar serie --> D[descanso: Live Activity y aviso]
  D -- inicio, fin --> P[Pastilla y DescansoFlotante]
  R[cambio de ruta o volver a la app] --> M[MiniSesion]
  G -- leer --> M
  D -- actual --> M
  M -- visible --> H[useHuecoBarra: hueco de las listas]
```

**Huecos del design system que quedan:**
- El verde al 12 % de la pestaña activa no es un token (la web lo escribe a mano).
- Faltan en el grupo Icons "hecho", "nota", "importar" y "reportar".
- No tienen tarjeta el Calendario ni las páginas Historial y detalle.

**Paso 11 — Fondo de la portada** (2026-12-02): David pidió la animación de la portada de la web,
que el plan había dejado fuera (abajo, "Sin fondos de WebGL").
- `expo-gl` 58.0.4 (WebGL de Expo sobre la GPU) y **un solo shader** (`src/portada/shaderDither.js`)
  que junta las dos pasadas de la web, las ondas y el efecto retro de postprocessing, con los mismos
  valores. Lo dibuja `src/portada/Dither.jsx`; en `app/portada.jsx`, detrás del contenido y con el
  degradado oscuro de abajo de la web en el móvil. El fondo de la portada pasa a negro puro, como la
  de la web (0048).
- La tabla de Bayer de 8 × 8 de la web no cabe en el GLSL del móvil: se calcula con una fórmula de
  bits (`umbralBayer`) que da los mismos 64 valores (`shaderDither.test.js`).
- **Dos pasadas por fotograma:** las ondas en una imagen pequeña, de un píxel por bloque (unos 40 000
  en un iPhone, en vez de 3 millones), y esa imagen ampliada sin suavizar. A tamaño real, el
  simulador tardaba segundos por fotograma.
- **Cada fotograma espera al anterior** (`gl.flushEXP()`): sin esa espera, si la GPU va más lenta
  que el bucle, expo-gl acumula fotogramas en su cola y no enseña ninguno (la portada salía negra).
- Gasto: 30 fotogramas por segundo y solo con la portada a la vista (se para con el inicio de sesión
  encima y en segundo plano); con "Reducir movimiento", quieto.
- Descartados: three.js con react-three-fiber y postprocessing, como la web (~950 KB y tres librerías
  para un rectángulo); Skia (varios MB, Reanimated para el reloj y el shader en otro lenguaje); un
  vídeo en bucle (pesa más y el ruido no cierra el bucle).

```mermaid
flowchart LR
  B[bucle a 30 fps<br/>si se ve la portada] -- time --> O[shader de las ondas<br/>un píxel por bloque]
  O --> I[(imagen pequeña<br/>textura)]
  I --> A[shader de ampliar<br/>sin suavizar]
  A --> P[pantalla]
  P -- flushEXP: dibujado --> B
```

- **Riesgo:** `expo-gl` usa OpenGL ES, obsoleto en iOS desde la 12 aunque sigue funcionando. Si Apple
  lo quita, la portada se queda en negro (sin GL no pinta nada) y habría que pasar a Metal o Skia.

## Cierre (2026-12-02)

- **Revisión en el navegador** (regla 15), con la cuenta del seed: la web a 375, 390, 1024 y 1280 px
  y WebKit a 390, en la portada, el inicio de sesión, Inicio, Historial, Entrenar, Nueva rutina,
  Ejercicios, Perfil y la sesión. Sin desbordes ni errores. Comparando las portadas salió que la
  de la app era más oscura que la de la web: faltaba la conversión de color a sRGB (paso 11).
- **TestFlight:** compilación 3 (`ios.buildNumber`), con el procedimiento de `docs/app-store.md`.
- **Queda para después:**
  - La app entra por Entrenar y no por Inicio (cuando el reintento de la sesión pendiente no
    dependa de esa pestaña; paso 3).
  - Al arrastrar, la lista no se desplaza sola cerca de los bordes.
  - Pictogramas apagados hasta que David los rediseñe (deuda técnica del roadmap).
  - Huecos del design system del paso 10 (el verde de la pestaña activa, cuatro iconos y tres
    tarjetas).
  - Render Starter, antes de publicar en la App Store (abajo).

## Decisiones técnicas previstas

- **Gráficas con `react-native-svg`** (decisión de David): ya está en la app; sin librería nueva.
- **Arrastrar para reordenar** (rutinas y Dashboard): `react-native-gesture-handler` 3.5.0 y
  `react-native-reanimated` 4.8.0. **Ya están instalados** (los trae `expo-router`); hay que
  declararlos en `package.json` con la versión exacta, como se hizo con `expo-application`.
  Alternativa descartada: botones de subir y bajar (en la web se arrastra).
- **Navegación por pestañas** con las de Expo Router (`Tabs`), pintadas como el `TabBar` del design
  system.

## Decididas al aprobar el plan (David, 2026-12-01)

- **Sin fondos de WebGL en la app:** ni Dither en la portada ni DarkVeil detrás. La portada es el
  logotipo sobre `color-bg`, como la pantalla de arranque, y la app va sobre el fondo liso.
  Descartado: `expo-gl` y three.js (varios MB, batería y sin probar en el móvil).
  *Cambiado en el paso 11 (David, 2026-12-02):* la portada lleva el Dither, con `expo-gl` y sin
  three.js; DarkVeil sigue fuera.
- **`expo-dev-client`** en la app de desarrollo, para elegir el servidor de Metro sin recompilar.
- **Render Starter (7 $/mes):** se decide antes de publicar en la App Store.
