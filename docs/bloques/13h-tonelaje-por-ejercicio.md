---
id: "13h"
titulo: "Tonelaje por ejercicio"
estado: cerrado
orden:
inicio: 2026-12-09
cierre: 2026-12-10
tags: [bloque]
---
# Bloque 13h — Tonelaje por ejercicio

[← Índice](../README.md)

La tarjeta "Tonelaje por ejercicio" de la sección Volumen (13d) solo ordenaba kg: no decía si son
muchos o pocos ni si suben, y su dato ("La semana", "Total · …") no explicaba qué se mide (David, al
probar el 20 en el iPhone).

## Plan (aprobado por David el 2026-12-09)

- **Cabecera:** el dato son las fechas del periodo; lo que se mide lo dice la cifra ("kg movidos").
- **El total** del periodo y su cambio frente al **periodo anterior del mismo largo**, con los kg de
  entonces.
- **Cada fila** con su cambio en %; "nuevo" si no se hizo en el anterior.
- **Al tocar un ejercicio**, sus kg por semana en una hoja (diálogo en escritorio).
- **Servidor:** lee el doble de semanas (como mucho 104, un tope fijo: no crece con el historial) y
  la misma respuesta de `/api/estadisticas/volumen` trae el total, el anterior y las semanas de cada
  ejercicio: la hoja abre sin otra petición.
- **Textos y % en `compartido/`**, con pruebas. Barras con elementos propios, como en el 13g.

**Descartado:** pedir cada ejercicio al tocarlo (espera y código de más), guardar el tonelaje (los
ejercicios son editables: se calcula al leer, como decidió el 13) y comparar con el mismo periodo del
año anterior (con poco historial no hay dato).

**Decidido en el diseño (2026-12-09, tarjeta Tonelaje):**
- **Color del cambio** (David): verde si sube y rojo tonal si baja, como el cambio de Fuerza; "nuevo"
  y "0 %", en gris. Descartado el neutro, aunque el 13g decidió "nunca rojo" para las series por
  debajo de 10.
- **La gráfica de la hoja** enseña el periodo (verde) y el anterior con el que se compara (verde
  oscuro): 2N semanas, como mínimo 12 y como mucho 104. Así se ve de dónde sale el %.
- **Tres datos** en la hoja: el periodo con su cambio, la media semanal y la mejor semana.
- **Qué ejercicios salen:** los de fuerza con kg en el periodo (y en el lugar, si hay filtro). Los que
  solo se hicieron en el anterior cuentan para el % del total, pero no tienen fila.

## Pasos

- [x] Plan y diseño en el artefacto (tarjeta Tonelaje, aprobada el 2026-12-09).
- [x] Servidor y `compartido/`: el periodo anterior, las semanas de cada ejercicio, los textos y el %.
  `tonelaje` sigue siendo la lista de filas (con `anterior` y `semanas`) para que las apps de antes
  no se rompan; el total, el anterior y los lunes de la gráfica van en `tonelajeTotal`.
- [x] Web: la tarjeta y la hoja del ejercicio (`pages/Dashboard/volumen/Tonelaje.jsx`). Los kg llevan
  el punto de los miles también con 4 cifras (8.130): en una columna se leen mejor todos iguales.
- [x] App: lo mismo (`mobile/src/inicio/volumen/Tonelaje.jsx`, con la `Hoja` común).
- [x] Cierre: DECISIONS (0090), esta página, NOW.md y el roadmap. La prueba en el iPhone queda para
  David con la compilación 7.
