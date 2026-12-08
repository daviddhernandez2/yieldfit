---
id: "8c"
titulo: "Calendario: historial y planificador"
estado: en curso
orden: 1
inicio: 2026-12-08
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

La página `/history` se llama Calendario (la ruta no cambia): arriba **Próximos** (los cuatro
siguientes; filas en el móvil, baldosas en escritorio), en medio el calendario y abajo **Hechos**.
El calendario se ve también sin sesiones. Las piezas nuevas están en `components/Calendario/`:
`SeccionPlan` (junta `DetalleDia` y `FormPlanificar`), `ElegirDia` (mover en el móvil) y la hoja
genérica `components/Hoja`. El estado de cada día lo da `estadoDia` de `compartido/planificador.js`.

- **Mover en escritorio es con clic, no arrastrando:** el mes pasa a "elige el nuevo día" y un clic
  lo mueve (Esc o Cancelar lo dejan). Arrastrar con dnd-kit queda pendiente de que David decida si
  hace falta.

## Pasos

- [x] Diseño en el artefacto (tarjetas Calendario y Widget), aprobado por David.
- [x] Modelo, API y pruebas (con ownership de la rutina y límite de copias).
- [x] Web: pestaña Calendario, Próximos y planificar desde el calendario.
- [ ] App: lo mismo.
- [ ] Widget Próximo entrenamiento (sustituye a Empezar rutina), en la web y en la app.
- [ ] Cierre: DECISIONS, esta página, NOW.md y navegador.
