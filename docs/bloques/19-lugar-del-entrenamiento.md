---
id: "19"
titulo: "Lugar del entrenamiento"
estado: cerrado
orden:
inicio: 2026-12-09
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 19 — Lugar del entrenamiento

[← Índice](../README.md)

Dónde se hizo cada sesión (gimnasio, casa, viaje…), para filtrar el volumen y la fuerza por lugar.
Aplazado el 2026-12-04 y puesto justo después del 13 por David el 2026-12-07: el volumen y la fuerza
del 13d–13e son lo que se filtra, así que conviene tenerlos antes.

## Punto de partida (diseño del 2026-12-04, sin revisar)

- **Modelo:**
  - Una colección `Lugar`: `{ userId, nombre, tipo }`.
  - Un campo `session.lugarId`, opcional.
- **Sin GPS.**
- **Al empezar la sesión** se propone el último lugar usado.
- **Es una preferencia del perfil**, desactivada por defecto.
- **Uso:** filtrar el volumen y la fuerza por lugar.

## Para más adelante

- Qué máquinas hay en cada sitio (con su marca, D6 del 13) para proponer ejercicios equivalentes al
  cambiar de gimnasio. Va aparte, fuera de este bloque (al planificarlo, 2026-12-09).

## Plan (aprobado por David el 2026-12-09)

- **Modelo:** colección `Lugar { userId, nombre }`, **sin `tipo`** (solo serviría para un icono; se
  añade después sin migrar si hace falta). Como mucho 20 por usuario, nombre único por usuario.
  `Session.lugarId` opcional; el servidor comprueba que el lugar es del usuario, como con los
  ejercicios.
- **Renombrar** un lugar cambia el nombre en todo el historial (va por id, sin snapshot).
- **Borrar** un lugar deja sus sesiones "sin lugar", tras confirmarlo. Sin snapshot del nombre: el
  lugar no cambia lo que se hizo, a diferencia del ejercicio.
- **Preferencia `lugar`**, desactivada por defecto y solo en Pro (en Lite no se ve; lo guardado se
  conserva).
- **En la sesión en curso:** un chip con el lugar bajo la fecha, que abre la lista (elegir, crear uno
  nuevo o "sin lugar"). **Se propone el de la última sesión**, que llega en `GET /sessions/contexto`
  (13f): sin peticiones nuevas. También en el detalle y al editar una sesión del historial.
- **Filtro:** "Todos / cada lugar" en Volumen y Fuerza (`?lugar=<id>` en sus endpoints). Los récords y
  el panel de la sesión no se filtran: un récord es un récord en cualquier sitio. Las sesiones
  importadas o antiguas, sin lugar, solo cuentan en "Todos".

## Pasos

- [x] Diseño en el artefacto (tarjeta Lugar: el chip y su lista en la sesión, "Tus lugares" en Perfil
  y el filtro de Volumen y Fuerza), aprobado por David el 2026-12-09. Icono nuevo `lugar` (un pin).
- [x] Servidor: modelo y CRUD `/api/lugares`; `lugarId` al crear y editar sesiones; el último lugar en
  `contexto`; el filtro en volumen y fuerza; la preferencia; los lugares en el borrado de cuenta.
  - `Lugar` en la colección `lugares`, con índice único `{ userId, nombre }` con colación española
    de fuerza 1: "Casa", "casa" y "Cása" chocan (409). Límites en `compartido/lugares.js`.
  - Quitar un lugar, en una transacción: borra el lugar y hace `$unset` de `lugarId` en sus sesiones,
    con el índice parcial `sesiones_por_lugar` (la consulta lleva `$type`, como la del lote del 7b).
  - `contexto` devuelve `ultimoLugarId`: el de la última sesión, tenga o no (un documento).
  - El filtro (`?lugar=`) solo descarta sesiones; en el detalle de Fuerza, los récords por
    repeticiones y la referencia de la intensidad siguen siendo de todas (`cuenta` en `utils/fuerza.js`).
  - La preferencia `lugar` (falsa por defecto y fija en Lite) en `compartido/preferencias.js`.
- [x] `compartido/`: la acción del reducer, el envío y la edición (la preferencia entró con el servidor).
  - `elegirLugar` (un id o null) y `guardarContexto`, que propone `ultimoLugarId` solo si aún no se ha
    elegido (`lugarId` undefined; null es "sin lugar" a propósito).
  - `construirEnvio(…, { conLugar })`: sin la preferencia, el lugar propuesto no se envía.
  - Editar: `sesionDesdeGuardada` trae `lugarId` (null si no tiene) y `construirEdicion` lo manda
    siempre, también null para quitarlo.
- [x] Web.
  - `SelectorLugar` (components/): el chip y su lista, hoja en el móvil y menú en escritorio; con
    `filtro`, "Todos los lugares" y sin crear. `CampoLugar`, el campo de crear y renombrar.
  - `useLugares` pide la lista solo con la preferencia encendida y la mantiene con cada cambio.
  - Sesión en curso y edición: el chip bajo la fecha y el título. La sesión guarda `ultimoLugarId`
    para "Tu última sesión"; un lugar que ya no existe se cambia a ninguno antes de enviar.
  - Detalle: el lugar en la línea de la fecha. Perfil: el interruptor y "Tus lugares".
  - Volumen y Fuerza: `FiltroLugar` bajo el periodo, `?lugar=` en la URL (al recargar se fía de
    ella mientras llegan los lugares) y "· solo en Casa" en la línea del periodo.
- [x] App.
  - `src/lugares/`: la API y `useLugares` (se vuelve a pedir con `version` en Inicio), `SelectorLugar`
    (siempre hoja) y `CampoLugar`.
  - Sesión en curso, edición y detalle como en la web. Perfil: "Tus lugares" con deslizar para
    quitar (`useDeslizarParaQuitar`, el de las series) y la acción de VoiceOver.
  - Volumen y Fuerza: `FiltroLugar` y "· solo en Casa"; el lugar elegido se recuerda como la sección.
- [x] Cierre: DECISIONS ([0086](../../DECISIONS.md)), esta página, NOW.md y el roadmap.

## Cierre (2026-12-09)

- Probado en la web a 375, 390, 1024 y 1280 px y en WebKit: proponer el último lugar, crear (y el
  nombre repetido), guardar la sesión con su lugar, editar, renombrar, quitar (las sesiones quedan
  sin lugar) y los filtros de Volumen y Fuerza, sin scroll horizontal.
- **Pendiente en producción:** se ve con el despliegue de `main` (servidor y web) y la próxima
  compilación de TestFlight. No necesita migración: las sesiones antiguas quedan sin lugar.
