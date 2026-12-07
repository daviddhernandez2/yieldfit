---
id: "7"
titulo: "Exportar CSV"
estado: aplazado
orden:
inicio:
cierre:
tags: [bloque]
---
# Bloque 7 — Exportar CSV

[← Índice](../README.md)

Historial exportable, generado en el backend. Aplazado el 2026-11-23 por David; el botón del
Historial sigue con "Próximamente". Propuesta:

- `GET /api/sessions/export` que escribe el CSV **por partes con un cursor** de MongoDB: la
  memoria del servidor no crece con el historial (0015).
- **Una fila por serie**: `fecha`, `hora`, `sesion`, `ejercicio`, `serie`, `peso_kg`, `reps`,
  `1rm_estimado_kg`, `tiempo_s`, `distancia_m`, `rpe`, `duracion_sesion_min`. Ejercicios
  borrados con su nombre del snapshot.
- **Formato Excel en español**: separador `;`, decimales con coma y BOM UTF-8. Opción futura:
  formato internacional (`,` y punto decimal) para programas.
- **Zona horaria del cliente** (el cliente la envía, p. ej. `Europe/Madrid`): las fechas se
  guardan en UTC y el servidor está en Frankfurt.
- **Protección contra CSV injection** (OWASP): comilla delante de los valores que empiezan por
  `=`, `+`, `-` o `@`; escape estándar de comillas, separadores y saltos de línea. Formato en
  funciones puras con pruebas.
- En la web, descarga con axios (el token va en cabecera; un `<a href>` no lo envía). En la app
  móvil, con el menú de compartir del sistema.
