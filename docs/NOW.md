---
actualizado: 2026-12-10
---
# Ahora

[← Índice](README.md)

Dónde estamos. Esta página enlaza y no copia: el estado de cada bloque está en el frontmatter de su
página y los pasos, en la propia página ([0069](../DECISIONS.md)).

## Bloques en curso

[14 — Uso sin conexión](bloques/14-uso-sin-conexion.md): implementado (servidor, caché
de lecturas, bandeja de salida y récords provisionales); falta revisarlo en el iPhone y cerrarlo. Las revisiones en el iPhone del 13g y el 13h (compilación 7) son de
David.

[21 — Widgets de iPhone](bloques/21-widgets-iphone.md): diseño aprobado en el artefacto
(tarjeta Widgets de iPhone); sigue la prueba de qué se puede pintar. Va a la vez que el 14,
que solo espera la prueba de la compilación 8.

Cerrado el 2026-12-10: [13h — Tonelaje por ejercicio](bloques/13h-tonelaje-por-ejercicio.md) (0090).

Cerrados el 2026-12-09: [20 — Intervalos de tiempo](bloques/20-intervalos-de-tiempo.md) (0089),
[13g — Volumen de un vistazo](bloques/13g-volumen-de-un-vistazo.md) (0088),
[16 — Carpetas de rutinas y rutinas plantilla](bloques/16-carpetas-de-rutinas.md) (0087),
[19 — Lugar del entrenamiento](bloques/19-lugar-del-entrenamiento.md) (0086),
[13 — Datos de entrenamiento y volumen](bloques/13-datos-y-volumen.md)
(el 13f, datos en la sesión en curso, con 0085) y
[8c — Calendario: historial y planificador](bloques/8c-planificador.md) (0084).

## Siguiente

El 12b ([app en Android](bloques/12b-app-android.md)), después del 21.

## Pendiente en producción

- **9e:** el arranque nuevo de iOS se ve con la próxima compilación de TestFlight.
- **7b:** el backup y la primera importación de David
  ([pendiente en producción](bloques/7b-importar-strong.md#pendiente-en-producción)).
- **13f:** la app nueva pide `/api/sessions/contexto`: la próxima compilación de TestFlight, con
  el servidor ya desplegado. La de ahora sigue con `previous-sets`.
- **19:** el despliegue de `main` y la próxima compilación de TestFlight; sin migración.
- **16:** lo mismo: el despliegue de `main` y la próxima compilación de TestFlight; sin migración.
- **13g:** lo mismo; sin migración.
- **13h:** desplegado en `main` (2026-12-10); en la app, con la compilación 7. Sin migración.
- **20:** lo mismo; sin migración. La app nueva pide `/api/estadisticas/primera` y los rangos
  nuevos: el servidor tiene que estar desplegado antes de subir la compilación.
- **13:** nada más. Las migraciones del 13a-bis (2026-12-04) y la sesión del 13b (2026-12-07) están
  hechas ([operaciones](operaciones.md#sesión-de-producción-del-13b-una-sola-todo-junto)).

## Decisiones pendientes de David

- **Cuándo va el 10b** ([pictogramas animados](bloques/10b-pictogramas-animados.md), aplazado): David
  quiere retomarlo con renders 3D de un pipeline propio, en otro repositorio. Probado con 4 ejercicios
  (2026-12-09): se leen bien en la vista ampliada, no a 32–48 px. Falta decidir dónde va, tras el 20.
