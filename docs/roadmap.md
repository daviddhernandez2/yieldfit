# Roadmap

[← Índice](README.md)

**El estado de cada bloque está en el frontmatter de su página** de [bloques](bloques/)
(`estado`, `orden`, `inicio` y `cierre`; fuente única del estado, [0069](../DECISIONS.md)). Aquí,
solo el orden de trabajo y qué es cada bloque; el porqué de cada decisión, en [DECISIONS.md](../DECISIONS.md)
y en las páginas de [bloques](README.md#bloques-del-roadmap).

Los bloques llevan número con letra, junto al bloque del que nacen, para no renumerar (DECISIONS y
el código citan los números).

## Orden de trabajo

Revisado por David el 2026-12-04, con la [visión del producto](vision.md) (para quién es la app, sus
tres funciones —recoger, mostrar y predecir— y los principios con los que se filtra cada bloque):

1. **13 — Datos de entrenamiento y volumen** ([página](bloques/13-datos-y-volumen.md)): recoger
   (13a–13c y el antiguo 4c) y mostrar (13d–13f).
2. **16 — Carpetas de rutinas y rutinas plantilla.** Pequeño; desbloquea el 17.
3. **14 — Uso sin conexión** (solo la app). Después del 13 a propósito: la caché y la cola guardan
   el modelo de datos definitivo.
4. **12b — App móvil en Android** ([página](bloques/12b-app-android.md)). Hereda el modo sin
   conexión.
5. **6b — Cardio** en la sesión activa.
6. **17 — Web pública: contenido, calculadoras y captación.** Antes del lanzamiento: el
   posicionamiento tarda meses en dar fruto.
7. **12d — Publicar en la App Store** y **15 — Lanzamiento**, juntos: la ficha y las capturas son
   las mismas. Mientras, la app sigue en TestFlight.

Sin fecha: **7 — Exportar CSV** (aplazado), **10b — Pictogramas animados**, **18 — Preparadores y
asesorados** ([visión](vision.md#18--preparadores-y-asesorados)) y el **modo mantenimiento** (una
idea de la visión, sin bloque).

## Bloques pendientes

- **13 — Datos de entrenamiento y volumen** ([página](bloques/13-datos-y-volumen.md); plan cerrado
  el 2026-12-04): tipo de serie (calentamiento), músculos editables con series fraccionadas, carga
  por lado y con peso corporal, registro de peso corporal, hora de cada serie, marca de máquina,
  perfil de resistencia, preferencias de qué registrar, **editar el historial** (el antiguo **4c**),
  aplicar a la rutina los cambios de la sesión, la sección Volumen, estadísticas de fuerza y stats
  en la sesión activa.
- **16 — Carpetas de rutinas y rutinas plantilla** ([visión](vision.md#16--carpetas-de-rutinas-y-rutinas-plantilla)):
  carpetas de un nivel y copias de una rutina base que guardan de qué plantilla vienen.
- **14 — Uso sin conexión** ([visión](vision.md#14--uso-sin-conexión-app-móvil)): caché local para
  empezar y entrenar sin red y bandeja de salida idempotente para guardar las sesiones. Solo la app.
- **12b — App móvil en Android** ([página](bloques/12b-app-android.md)): dónde probar, el descanso
  con el móvil bloqueado (Kotlin y alarmas exactas), el widget, revisar en Android lo del 12c y la
  prueba cerrada de Google Play (12 probadores durante 14 días antes de publicar). La página
  tiene la instalación de Android Studio propuesta (unos 20 GB) y cómo desinstalarlo.
- **12d — Publicar en la App Store** (con el 15, al final del orden; decisión de David del
  2026-12-04):
  - **Render Starter** (7 $/mes) o seguir en el plan gratuito, donde la API tarda 30-60 s en
    despertar tras 15 minutos sin uso: se decide antes de enviar a revisión.
  - La **cuenta para la revisión de Apple**, la **ficha** y la **privacidad** de App Store
    Connect (borradores en [app-store.md](app-store.md)).
  - Enviar a revisión y publicar.
- **6b — Cardio en la sesión activa:** hoy la sesión solo tiene peso y reps, así que el tiempo y la
  distancia no se pueden registrar (el cardio está bloqueado con "Próximamente", bloque 5b, 0030).
  La importación de Strong (7b) y el seed ya lo guardan con tiempo y distancia, y la app móvil
  nació preparada para añadirlo. Va antes del 7 para que el CSV nazca con tiempo y distancia
  reales. Alcance:
  - la sesión activa conoce el tracking de cada ejercicio: filas de cardio con tiempo (mm:ss) y
    distancia (km), que envían `tiempoSegundos` y `distanciaMetros`;
  - serie anterior y atajo de repetir, también para cardio;
  - Historial y detalle muestran tiempo y distancia, en la web y en la app;
  - quitar el bloqueo (una línea en `OPCIONES_TIPO`).

  Las sesiones de cardio guardadas con peso y reps a 0 no se pueden recuperar.
- **7 — Exportar CSV** (aplazado el 2026-11-23 por David; el botón del Historial sigue con
  "Próximamente"): historial exportable, generado en el backend. Propuesta:
  - `GET /api/sessions/export` que escribe el CSV **por partes con un cursor** de MongoDB: la
    memoria del servidor no crece con el historial (0015).
  - **Una fila por serie**: `fecha`, `hora`, `sesion`, `ejercicio`, `serie`, `peso_kg`, `reps`,
    `1rm_estimado_kg`, `tiempo_s`, `distancia_m`, `rpe`, `duracion_sesion_min`. Ejercicios
    borrados con su nombre del snapshot.
  - **Formato Excel en español**: separador `;`, decimales con coma y BOM UTF-8. Opción futura:
    formato internacional (`,` y punto decimal) para programas.
  - **Zona horaria del cliente** (el cliente la envía, p. ej. `Europe/Madrid`): las fechas se
    guardan en UTC y el servidor está en Frankfurt.
  - **Protección contra CSV injection** (OWASP): comilla delante de los valores que empiezan por
    `=`, `+`, `-` o `@`; escape estándar de comillas, separadores y saltos de línea. Formato en
    funciones puras con pruebas.
  - En la web, descarga con axios (el token va en cabecera; un `<a href>` no lo envía). En la app
    móvil, con el menú de compartir del sistema.
- **17 — Web pública: contenido, calculadoras y captación** ([visión](vision.md#17--web-pública-contenido-calculadoras-y-captación-seo-e-ia)):
  artículos de rutinas con "Añadir a mi YieldFit", calculadoras sobre `compartido/` e indexación
  en buscadores y en IA; propuesta inicial, Astro para la parte pública.
- **15 — Lanzamiento** ([visión](vision.md#15--lanzamiento-hero-page-capturas-e-instagram)): hero
  page, imágenes y descripción de las tiendas y contenido para Instagram.
- **10b — Pictogramas animados** (fase 2 del 10): una segunda postura por figura e interpolar entre
  las dos en la vista ampliada. Depende de rediseñar antes los pictogramas, hoy apagados (ver la
  deuda técnica).

## Bloques hechos

Una línea por bloque; el detalle, en su página y en sus decisiones.

- **0 — Fundaciones** ([página](bloques/0-fundaciones.md); 0012–0016): CLAUDE.md, DECISIONS y la
  documentación en `/docs`.
- **1 — Saneamiento** ([página](bloques/1-saneamiento.md); 0017–0023): borrado de ejercicios,
  base de desarrollo separada, backups, cierre ordenado y código de terceros.
- **1b — Backups fuera del portátil** (0061): copia manual al NAS de David.
- **1c — Dependencias y datos huérfanos** ([página](bloques/1c-dependencias-y-huerfanos.md); 0050).
- **2 — Máquina de discos** ([página](bloques/2-maquina-de-discos.md); 0024): nuevo tipo de ejercicio.
- **3 — Aviso de arranque en frío** ([página](bloques/3-loader-arranque.md); 0025): "despertando
  el servidor" de Render.
- **4 — Historial escalable** ([página](bloques/4-historial-escalable.md); 0026, 0027): progreso
  en el backend, 1RM al guardar e historial paginado.
- **4b — Récords personales** ([página](bloques/4b-records-personales.md); 0051).
- **5 — Serie anterior** ([página](bloques/5-serie-anterior.md); 0029).
- **5b — Cardio bloqueado** ([página](bloques/5b-cardio-bloqueado.md); 0030): "Próximamente"
  hasta el 6b.
- **5c — Esfuerzo por serie (RPE/RIR)** ([página](bloques/5c-esfuerzo-por-serie.md); 0056). Sin
  hacer, la fase 2: ajustar el 1RM con el RPE.
- **6 — Reemplazar ejercicio en la sesión** ([página](bloques/6-reemplazar-ejercicio.md); 0031, 0032).
- **7b — Importar desde Strong** ([página](bloques/7b-importar-strong.md); 0057, 0059).
- **8 — Calendario de días entrenados** ([página](bloques/8-calendario.md); 0033).
- **8b — Calendario en escritorio** ([página](bloques/8b-calendario-escritorio.md); 0049).
- **9 — Grupos de progreso** ([página](bloques/9-grupos-progreso.md); 0034).
- **9b — Mejoras de uso** ([página](bloques/9b-mejoras-uso.md); 0036).
- **9c — Design system Premium** ([página](bloques/9c-design-system-premium.md); 0047, 0048).
- **9d — Dashboard personalizable** ([página](bloques/9d-dashboard-personalizable.md); 0052, 0054).
- **10 — Pictogramas** ([página](bloques/10-pictogramas.md); 0060): hoy apagados (deuda técnica).
- **11 — Auth robusta** ([página](bloques/11-auth-robusta.md); 0035, 0037, 0038): límites,
  refresh token e IP real.
- **11b — Beta cerrada** ([página](bloques/11b-beta-cerrada.md); 0039–0046): admin, reportar
  fallos, `/developer`, borrar la cuenta, contraseña, privacidad y cambios sin guardar.
- **11c — Registro en iOS** ([página](bloques/11c-registro-ios.md); 0053).
- **11d — Feedback de la beta** ([página](bloques/11d-feedback-beta.md); 0055).
- **12a — Prueba de viabilidad de la app móvil** ([página](bloques/12a-app-movil.md); 0058, 0062).
- **12 — App móvil en iOS** ([página](bloques/12-app-movil.md); 0063): TestFlight.
- **12c — La app con todo lo que tiene la web** ([página](bloques/12c-app-como-la-web.md); 0064).
- **12e — Espaciados de la app como la web** ([página](bloques/12e-espaciados-app.md); 0065).

## Deuda técnica

No se arregla sin pedirlo, pero se tiene en cuenta y se avisa si un bloque la toca:

- **Pictogramas de ejercicio apagados** (2026-12-02, decisión de David): ni las figuras del bloque
  10 ni los dibujos de Workout Guide (tarjeta PictogramaGuia, descartada) le convencen. Mientras,
  `PICTOGRAMAS_ACTIVOS = false` en `compartido/pictogramas.js`: la pesa en todas las Miniaturas, sin
  vista ampliada ni selector de icono de rutina. Los datos siguen (el servidor valida con ellos).
- **Lo que quedó del 12c** (detalle en su [página](bloques/12c-app-como-la-web.md#cierre-2026-12-02)):
  - la app entra por Entrenar y no por Inicio, mientras el reintento de la sesión pendiente
    dependa de esa pestaña;
  - al arrastrar en la app, la lista no se desplaza sola cerca de los bordes;
  - el fondo de la portada usa `expo-gl`, que va sobre OpenGL ES, obsoleto en iOS: si Apple lo
    quita, la portada se queda en negro y habrá que pasar a Metal o Skia;
  - huecos del design system (el verde de la pestaña activa, cuatro iconos y tres tarjetas).
- **Copias de funciones de formato de fechas:** en la web, `PanelDia`, `GraficaProgreso`,
  `UsuariosAdmin`, `ReportesAdmin` y los widgets Récord de un ejercicio, Frecuencia, Última sesión
  y Racha; en la app, los mismos widgets otra vez. Llevarlas a `compartido/formato.js`.
- **Colores translúcidos sin token** (revisado en el 9c): verdes al 4, 5, 6, 12, 15, 20, 30, 35 y
  50 % (estados de la sesión activa, MiniSession, TabBar, ExercisePicker, Workouts, Profile,
  History), fondos negros al 30 y 50 % (campos internos, velo del modal de rutina) y el cristal de
  Sidebar y MiniSession. Proponer tokens (p. ej. la escala `green-*` o un `--color-accent-strong`)
  antes de cambiarlos: alterarían el aspecto. La portada (`pages/Welcome`) queda fuera a propósito.
- **Tokens que no existen en la portada de la web:** `--color-text-secondary` y
  `--font-weight-semibold` en `pages/Welcome/sections` (los párrafos salen en blanco, no en gris).
  Cambiarlos altera el aspecto, así que se decide aparte. **Sin prioridad** (David, 2026-11-30).
- **`Dither.jsx` de la web:** `useFrame` incompleto (solo actualiza el tiempo; las props no
  reaccionan tras montar y `prevColor` no se usa: uno de los dos avisos del lint).
- `window.__yieldfitReplayIntro` se asigna durante el render de `App.jsx` (efecto secundario en
  render).
- **Copia de los backups al NAS, a mano** (1b, 0061): depende de que David la haga después de cada
  backup. Automatizarla si crece el número de usuarios.
- **Vulnerabilidades de dependencias** (`npm audit`, 2026-12-04): 0 en el cliente y 0 en lo que el
  servidor usa en producción. Quedan 2 moderadas en el servidor (`minimatch` dentro de `nodemon`,
  solo desarrollo) y 3 en la app (`minimatch` dentro de una herramienta de compilación de Expo).
  El arreglo que propone npm es incompatible: cambiar de versión de `nodemon` y, en la app, bajar
  Expo a la 52. Se revisan al actualizar Expo.
