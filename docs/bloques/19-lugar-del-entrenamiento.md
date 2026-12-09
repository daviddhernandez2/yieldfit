---
id: "19"
titulo: "Lugar del entrenamiento"
estado: en curso
orden: 1
inicio: 2026-12-09
cierre:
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

- [ ] Diseño en el artefacto: el chip y su lista en SesionActiva, "Lugares" en Perfil y el selector
  en Volumen y Fuerza.
- [ ] Servidor: modelo y CRUD `/api/lugares`; `lugarId` al crear y editar sesiones; el último lugar en
  `contexto`; el filtro en volumen y fuerza; la preferencia; los lugares en el borrado de cuenta.
- [ ] `compartido/`: la preferencia, la acción del reducer, el envío y la edición.
- [ ] Web.
- [ ] App.
- [ ] Cierre: DECISIONS, esta página, NOW.md y el roadmap.
