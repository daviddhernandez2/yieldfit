---
id: "6b"
titulo: "Cardio en la sesión activa"
estado: pendiente
orden: 5
inicio:
cierre:
tags: [bloque]
---
# Bloque 6b — Cardio en la sesión activa

[← Índice](../README.md)

Hoy la sesión solo tiene peso y reps, así que el tiempo y la distancia no se pueden registrar (el
cardio está bloqueado con "Próximamente", bloque [5b](5b-cardio-bloqueado.md), 0030). La
importación de Strong (7b) y el seed ya lo guardan con tiempo y distancia, y la app móvil nació
preparada para añadirlo. Va antes del [7](7-exportar-csv.md) para que el CSV nazca con tiempo y
distancia reales. Alcance:

- la sesión activa conoce el tracking de cada ejercicio: filas de cardio con tiempo (mm:ss) y
  distancia (km), que envían `tiempoSegundos` y `distanciaMetros`;
- serie anterior y atajo de repetir, también para cardio;
- Historial y detalle muestran tiempo y distancia, en la web y en la app;
- quitar el bloqueo (una línea en `OPCIONES_TIPO`);
- las fichas (D12 del [bloque 13](13-datos-y-volumen.md)) de los 6 presets de cardio, en
  `server/data/fichasPresets.js`, con la misma estructura y sin perfil de resistencia. David las
  revisa antes del commit, y la prueba de `presets.test.js` pasa a exigir ficha también al cardio.

Las sesiones de cardio guardadas con peso y reps a 0 no se pueden recuperar.
