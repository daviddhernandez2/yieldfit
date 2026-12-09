---
id: "8c"
titulo: "Calendario: historial y planificador"
estado: cerrado
orden:
inicio: 2026-12-08
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 8c — Calendario: historial y planificador

[← Índice](../README.md)

## Objetivo

Que la pestaña Historial pase a ser **Calendario**: lo que has hecho y lo que vas a hacer. Además del
historial de siempre, planificar los próximos entrenamientos. Crece del calendario de los bloques 8
y 8b. Pedido por David el 2026-12-08.

## Decidido por David (2026-12-08)

- **Días sueltos y repetir:** se elige una rutina para un día; "Repetir cada semana durante N
  semanas" crea copias, que luego se mueven o se quitan una a una.
- **Lo planificado que no se hizo se queda en gris** en su día, como "no hecho" (nunca en rojo: no es
  perder). Se puede mover a otro día.
- **La pestaña se llama Calendario** (web y app).

## Diseño aprobado (2026-12-08)

Tarjetas **Calendario** y **Widget** del design system (tarjeta Calendario: estados, hojas y panel).

- **La vista:** arriba, Próximos (tres filas; en escritorio, una franja de fichas); en medio, el mes
  con lo hecho en verde, lo planificado con un aro discontinuo y lo no hecho en gris; debajo, las
  sesiones como antes. Tocar un día de hoy en adelante sin nada abre Planificar; uno con plan,
  empezar (solo hoy), mover o quitar.
- **El icono de la pestaña pasa a ser un calendario** (decisión de David).
- **Hecho:** un plan está hecho si ese día hay una sesión de **esa rutina** (decisión de David); si
  se entrena otra, el día sale en verde y el plan, en gris. No se guarda en el plan ni en la sesión:
  se deduce (`compartido/planificador.js`). Empezar desde el plan crea justo esa sesión, así que no
  hace falta enlazarlos (la propuesta de guardar el plan en la sesión se quitó por eso).
- **Quitar no pide confirmación** (decisión de David): se rehace en un momento.
- **El widget Empezar rutina pasa a ser Próximo entrenamiento** (pedido por David): el siguiente
  del Calendario, sin elegir rutina. Si el próximo no es hoy, **Empezar lo adelanta**: el plan se
  mueve a hoy (decisión de David).

## Modelo y API

`EntrenoPlanificado { userId, fecha (día a las 00:00 UTC), workoutId, nota? }`, índice
`{ userId, fecha }`; las copias de "repetir" son documentos normales. `/api/planificados`: `GET`
por rango o los primeros, `POST` (de 1 a 12 semanas, rutina propia, no en el pasado, como mucho 200
futuros), `PATCH` (mover o nota) y `DELETE`. Detalle y diagrama en
[modelo-datos.md](../modelo-datos.md#entrenoplanificado).

- **Descartado:** una regla de repetición (tipo calendario, con excepciones): más difícil de editar y
  de explicar; un plan semanal fijo sin fin, por lo mismo.
- **Fuera de este bloque:** recordatorios (notificaciones), programas de varias semanas y planes en
  el widget de iOS.

## Web

La página `/history` se llama Calendario (la ruta no cambia). En el móvil, de arriba abajo:
**Próximos**, el mes y **Hechos**; el día tocado se abre en una hoja (`components/Hoja`).

**Escritorio (propuesta C, 2026-12-08).** La primera versión (celdas altas con píldoras, panel con
Select y la comparación con el mes anterior) se alejaba demasiado del móvil y David la descartó.
Ahora son las mismas piezas en dos columnas de tarjetas: a la izquierda el mes y Hechos; a la
derecha el día elegido y Próximos. La página decide las columnas por su propio ancho (`useAncho`,
900 px) y le pasa al calendario el hueco del panel; el calendario pinta ahí el día con un portal,
con el mismo contenido que la hoja (`cuerpoDia` y `cuerpoMover`). Mover es igual que en el móvil
(su mes y "Mover al…"), sin arrastrar.

- **Descartado:** subir el estado de los planes a la página (un hook compartido por el mes y el
  panel): más código movido para lo mismo; el portal deja el contenido en el calendario y el sitio
  en la página.

## App

La pestaña Calendario de la app tiene las piezas de la web en el móvil, pero con el mes primero
(decisión de David, 2026-12-09): el mes con los tres estados y la leyenda, Próximos (una tarjeta por
plan, Empezar en lo de hoy) y Hechos. El día tocado se abre en una hoja
(`mobile/src/componentes/Hoja.jsx`) con las mismas piezas que la web, en `mobile/src/historial/`:
`SeccionPlan`, `DetalleDia`, `FormPlanificar` y `ElegirDia`. Empezar usa el mismo flujo que Entrenar
(`empezarConPregunta`). Las peticiones, en `mobile/src/api/planificados.js`.

## Widget Próximo entrenamiento

Sustituye a Empezar rutina en la web y la app (el `tipo` sigue siendo `empezarRutina`). Pide los tres
próximos con `cargarProximos` (el mismo que Próximos) y el resumen de la rutina del primero. Empezar
usa el flujo de siempre (`useStartSession` en la web, `empezarConPregunta` en la app) con un paso
`antes` que mueve el plan a hoy solo si la sesión arranca. Planificar abre el Calendario en hoy (en la
web, por el estado de la navegación; en la app, por parámetros). `normalizarWidgets` deja un solo
widget y quita el `workoutId` de los antiguos.

## Pasos

- [x] Diseño en el artefacto (tarjetas Calendario y Widget), aprobado por David.
- [x] Modelo, API y pruebas (con ownership de la rutina y límite de copias).
- [x] Web: pestaña Calendario, Próximos y planificar desde el calendario.
- [x] Web: escritorio como el móvil, en dos columnas de tarjetas (propuesta C).
- [x] App: lo mismo (como la web en el móvil: Próximos, el mes con sus estados y la hoja del día).
- [x] Widget Próximo entrenamiento (sustituye a Empezar rutina) en la web y la API.
- [x] Widget Próximo entrenamiento en la app.
- [x] Cierre: [0084](../../DECISIONS.md), esta página, NOW.md y navegador (375, 390, 1024, 1280 y
  WebKit).
