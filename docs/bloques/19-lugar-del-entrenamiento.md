---
id: "19"
titulo: "Lugar del entrenamiento"
estado: pendiente
orden: 2
inicio:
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
  cambiar de gimnasio. Se decide al planificar el bloque si entra o va aparte.

## Pasos

Se escriben al planificar el bloque.
