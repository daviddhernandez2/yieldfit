---
id: "16"
titulo: "Carpetas de rutinas y rutinas plantilla"
estado: cerrado
orden:
inicio: 2026-12-09
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 16 — Carpetas de rutinas y rutinas plantilla

[← Índice](../README.md)

Carpetas de un nivel y copias de una rutina base que guardan de qué plantilla vienen. Detalle en [la visión](../vision.md#16--carpetas-de-rutinas-y-rutinas-plantilla).

## Plan (aprobado por David el 2026-12-09)

- **Carpetas:** colección `Carpeta { userId, nombre, orden }`, **sin límite** (decisión de David,
  como las rutinas) y con el nombre único por usuario sin distinguir mayúsculas ni tildes (como
  Lugar, 0086). `Workout.carpetaId` opcional; el servidor comprueba que la carpeta es del usuario.
- **Quitar una carpeta** no borra sus rutinas: pasan a "Sin carpeta" en la misma transacción, tras
  confirmarlo.
- **La lista de rutinas:** una sección por carpeta, en su orden, con la cabecera para plegarla y
  desplegarla, y "Sin carpeta" al final. Empiezan abiertas y cada dispositivo recuerda cómo se
  dejaron. Sin carpetas, la lista es la de siempre. Dentro de cada carpeta, el orden de hoy (la más
  nueva primero).
- **Gestionar carpetas:** crear, renombrar, ordenar (arrastrando, con `ListaOrdenable`) y quitar.
- **Mover una rutina:** el campo "Carpeta" en su formulario y "Mover a…" en sus acciones.
- **Plantillas:** "Duplicar" en las acciones de una rutina. La copia la hace el servidor
  (`POST /api/workouts/:id/copia`): "Torso (copia)", en la misma carpeta, y se abre su formulario.
  Guarda `plantillaId`, siempre la rutina original (duplicar una copia no encadena). En la lista,
  "de Torso" bajo el nombre. Editar la plantilla no cambia las copias; borrarla deja las copias sin
  ese "de …".
- **Lite y Pro**, las dos cosas. Las sesiones, las estadísticas y el planificador no cambian.

**Descartado:** subcarpetas (más pantallas en el móvil), etiquetas (una rutina en varias carpetas
complica la lista), chips de filtro (esconden las demás rutinas), una marca `esPlantilla` (cualquier
rutina sirve de base) y duplicar desde el cliente (el servidor copia todo y valida).

## Pasos

- [x] Diseño en el artefacto (tarjeta Carpetas, aprobada el 2026-12-09): la lista con carpetas,
  Gestionar carpetas, Mover a…, Duplicar y "de Torso", en la web y en la app. Icono nuevo `carpeta`.
- [x] Servidor.
  - `Carpeta { userId, nombre, orden }` con el índice único con colación (como Lugar) y CRUD en
    `/api/carpetas`; `PUT /orden` recibe todas las del usuario o responde 409 (otro dispositivo
    cambió la lista). Quitar una deja sus rutinas sin carpeta, en una transacción.
  - `Workout.carpetaId` (el controlador comprueba que es tuya; null la quita) y `plantillaId`, que
    solo escribe `POST /api/workouts/:id/copia`. Borrar una rutina quita `plantillaId` de sus copias.
  - `compartido/carpetas.js`: la validación del nombre y `nombreCopia` (recorta el original para
    que quepa en 60 caracteres), con sus pruebas.
  - Carpeta en el borrado de cuenta y en las colecciones de los scripts.
- [x] `compartido/`: `agruparPorCarpeta` (las secciones de la lista, "Sin carpeta" al final y solo
  con rutinas; sin carpetas, la lista de siempre), `nombrePlantilla` ("de Torso"),
  `textoCabeceraCarpeta` (VoiceOver) y `alternarPlegada` (lo que recuerda cada dispositivo).
- [x] Web.
  - Entrenar en secciones (cabeceras que pliegan; cada navegador recuerda las plegadas en
    `localStorage`), "de Torso" en las copias y "Gestionar carpetas" al final.
  - El diálogo de una rutina suma Duplicar (abre el formulario de la copia) y "Mover a…".
  - "Mover a…" y "Gestionar carpetas" son hojas en el móvil y diálogos en escritorio (`Hoja`
    con `centrada`). El campo del nombre es `CampoNombre`, común con el de los lugares.
  - El formulario lleva el campo Carpeta (solo si tienes alguna) y la nota de la copia.
- [x] App.
  - Entrenar en secciones como en la web; el móvil recuerda las plegadas en `expo-secure-store` y
    las olvida al cerrar sesión.
  - El diálogo de la rutina gana acciones de texto (`secundarias` en `preguntar`): Duplicar y
    "Mover a…". La hoja se abre cuando el diálogo ya se ha ido: dos ventanas modales a la vez en
    iOS no siempre se presentan.
  - "Gestionar carpetas" en una hoja: arrastrar desde el asa, deslizar para quitar y la
    confirmación dentro de la misma hoja. El campo del nombre es `CampoNombre`, común con lugares.
  - El formulario lleva el Selector de carpeta y la nota de la copia.
- [x] Cierre: DECISIONS ([0087](../../DECISIONS.md)), esta página, NOW.md y el roadmap.

## Cierre (2026-12-09)

- Probado en la web a 375, 390, 1024 y 1280 px y en WebKit: secciones, plegar (se recuerda al
  recargar), "de Torso", "Mover a…" (también a una carpeta nueva y el nombre repetido), Duplicar y
  el formulario de la copia, renombrar, ordenar con el teclado y quitar (sus rutinas quedan sin
  carpeta), sin scroll horizontal. La app: el export de iOS compila; la revisión en el iPhone,
  de David.
- **Pendiente en producción:** se ve con el despliegue de `main` (servidor y web) y la próxima
  compilación de TestFlight. No necesita migración: las rutinas de hoy quedan sin carpeta.
