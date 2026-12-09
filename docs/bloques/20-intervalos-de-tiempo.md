---
id: "20"
titulo: "Intervalos de tiempo"
estado: cerrado
orden:
inicio: 2026-12-09
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 20 — Intervalos de tiempo

[← Índice](../README.md)

Hoy cada sitio tiene su lista de intervalos (los grupos de Inicio, Fuerza y Volumen) y algunos
widgets tienen una ventana fija. Este bloque deja una sola lista, con los que tienen sentido en cada
caso, y un intervalo completamente flexible: "Personalizado", con fechas.

## Ideación (aprobada por David el 2026-12-09)

Una lista en `compartido/periodos.js` (**1M, 3M, 6M, 1A, Total**), con la misma etiqueta y el mismo
cálculo de la fecha en todas partes, y **Personalizado** al final de cada selector: desde y hasta con
el calendario (hoja en el móvil, diálogo en escritorio).

| Dónde | Hoy | Queda |
|---|---|---|
| Grupos de Inicio | 1S, 1M, 1A, 5A, 10A, Total | 1M, 3M, 6M, 1A, Total + Personalizado |
| Fuerza | 1M, 3M, 6M, 1A, Total | Igual + Personalizado |
| Volumen | Semana (con flechas), 4S, 3M, 6M, 1A | Semana, 1M (4 semanas), 3M, 6M, 1A + Personalizado en semanas completas, como mucho 52 |
| Peso corporal (widget) | 12 semanas fijas | 1M, 3M, 6M, 1A, Total + Personalizado; 3M por defecto |
| Frecuencia semanal (widget) | 12 semanas fijas | 3M, 6M, 1A |
| Progreso total, Racha, Nuevos récords, Récord de un ejercicio | — | Sin cambios: su concepto es "todo" o "lo último" |

- **1S fuera de los grupos:** con una o dos sesiones, el % no dice nada. **5A y 10A** los cubre
  Personalizado.
- **Volumen sin Total:** se calcula al leer y crece con el historial; el límite de un año se mantiene.
- **Widgets guardados con 1S, 5A o 10A** se corrigen al leerlos (1S → 1M; 5A y 10A → Total), como ya
  se hace con los tamaños: sin migración.
- **Servidor:** el progreso de los grupos y Fuerza aceptan también `hasta`; Volumen, un tramo de
  semanas que no acabe en la actual; el rango del widget admite `PERSONALIZADO` con sus dos fechas, y
  el peso corporal y la frecuencia, su rango.

**Decidido en el diseño (2026-12-09, tarjeta Intervalos):**
- **Personalizado**, en las secciones, es la última pastilla, solo con el icono del calendario (con el
  texto no cabe a 375 px); en los widgets, "Personalizado…" al final del menú del rango.
- **La hoja** (diálogo de 400 px en escritorio) abre con las fechas del periodo que se ve y en el mes
  de Hasta. **Mandan las cajas Desde y Hasta** (David): el día tocado va a la caja activa; si una
  queda al otro lado de la otra, la otra se mueve al mismo día. Al probarlo en el iPhone (David), tras
  elegir Desde la caja activa pasa sola a Hasta: el segundo toque se esperaba en Hasta.
- **Alto fijo** (David): el mes ocupa siempre 6 filas, la vista de año (entre flechas) y sus 12 meses
  el mismo alto, y el resumen dos líneas.
- Ni días futuros ni anteriores a la primera sesión. En Volumen, semanas enteras, sin la de hoy y como
  mucho 52.
- Sin librerías nuevas: el mes es el de ElegirDia. Descartados los campos de fecha nativos (en iOS,
  una dependencia, y no enseñan el rango) y los dos toques seguidos en el mes.

**Descartado:** listas distintas por sección (lo que se quiere quitar), un Personalizado de "últimos
N días" (lo cubren los atajos y no deja mirar un tramo del pasado) y Volumen sin límite.

## Pasos

- [x] Ideación: qué intervalos tiene cada sitio (arriba).
- [x] Diseño en el artefacto (tarjeta Intervalos, aprobada el 2026-12-09): el selector con Personalizado y la hoja de fechas, en la web y en la app.
- [x] Servidor y `compartido/`: la lista en `compartido/periodos.js` (antes `rangos.js`), los rangos de los widgets con Personalizado y su corrección al leer, `hasta` en Fuerza, tramos de 1 a 52 semanas en Volumen y 53 semanas de actividad.
- [x] Web: la hoja de fechas (`HojaPeriodo`, alto fijo), la pastilla del calendario en Fuerza y Volumen, "Personalizado…" en los menús de Grupo y Peso corporal, el rango de Peso corporal y Frecuencia semanal, y `GET /api/estadisticas/primera` (el límite de la hoja).
- [x] App: lo mismo que la web (`mobile/src/inicio/HojaPeriodo.jsx` con la lógica de `compartido/`), con el menú de Peso corporal por encima de la tarjeta que se toca.
- [x] Cierre: DECISIONS, esta página, NOW.md y el roadmap.
