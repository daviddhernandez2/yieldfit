---
id: "8c"
titulo: "Calendario: historial y planificador"
estado: pendiente
orden: 2
inicio:
cierre:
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

## Propuesta (se concreta en el diseño)

- **La vista:** arriba, "Próximos" (lo planificado); debajo, el historial como hoy. En el calendario,
  los días futuros se tocan para planificar y los planificados se distinguen de los hechos.
- **Modelo:** colección nueva `EntrenoPlanificado { userId, fecha (día), workoutId, nota? }`, con
  índice `{ userId, fecha }`. Las copias de "repetir" son documentos normales (por eso se mueven y
  quitan una a una).
- **Enlace con lo hecho:** empezar desde un día planificado guarda el plan en la sesión; y una sesión
  de esa rutina ese día lo cuenta como hecho.
- **Descartado:** una regla de repetición (tipo calendario, con excepciones): más difícil de editar y
  de explicar; un plan semanal fijo sin fin, por lo mismo.
- **Fuera de este bloque:** recordatorios (notificaciones), programas de varias semanas y planes en
  el widget de iOS.

## Pasos

- [ ] Diseño en el artefacto (tarjeta nueva y la de Historial), aprobado por David.
- [ ] Modelo, API y pruebas (con ownership de la rutina y límite de copias).
- [ ] Web: pestaña Calendario, Próximos y planificar desde el calendario.
- [ ] App: lo mismo.
- [ ] Opcional: widget "Próximo entrenamiento" en Inicio (se diseña con la anatomía Widget).
- [ ] Cierre: DECISIONS, esta página, NOW.md y navegador.
