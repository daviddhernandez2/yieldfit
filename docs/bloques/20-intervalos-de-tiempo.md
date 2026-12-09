---
id: "20"
titulo: "Intervalos de tiempo"
estado: pendiente
orden: 1
inicio:
cierre:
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

**Descartado:** listas distintas por sección (lo que se quiere quitar), un Personalizado de "últimos
N días" (lo cubren los atajos y no deja mirar un tramo del pasado) y Volumen sin límite.

## Pasos

- [x] Ideación: qué intervalos tiene cada sitio (arriba).
- [ ] Diseño en el artefacto: el selector con Personalizado y la hoja de fechas, en la web y en la app.
- [ ] Servidor y `compartido/`.
- [ ] Web.
- [ ] App.
- [ ] Cierre: DECISIONS, esta página, NOW.md y el roadmap.
