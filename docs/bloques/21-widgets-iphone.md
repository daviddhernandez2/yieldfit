---
id: "21"
titulo: "Widgets de iPhone"
estado: en curso
orden: 2
inicio: 2026-12-10
cierre:
tags: [bloque]
---
# Bloque 21 — Widgets de iPhone

[← Índice](../README.md)

Los widgets del Inicio de la app en la pantalla de inicio del iPhone, con su anatomía y sus textos y
el logo, sutil, en una esquina. Solo la app (iOS); ni el servidor ni la web cambian.

## Cómo estaba (2026-12-10)

- Un solo widget nativo, **Racha** (bloque 12a, `mobile/src/widget/`), pequeño y mediano, con
  `expo-widgets`: la app le manda los datos (`updateTimeline`) al abrirse, al volver a primer plano y
  al guardar una sesión; al cerrar sesión, lo vacía.
- El Inicio tiene nueve tipos de widget (`server/data/catalogoWidgets.js`) en tamaños P, M y G.

## Plan (aprobado por David el 2026-12-10)

- **Un widget de iOS por tipo**, cada uno con su nombre en la galería, en los tamaños de su catálogo:
  P = pequeño, M = mediano, G = grande. **Primera tanda** (decisión de David): Racha (se rehace con la
  anatomía nueva), Próximo entrenamiento, Récord de un ejercicio, Última sesión, Frecuencia semanal y
  Peso corporal. Progreso total, Sesiones totales y Grupo, en una segunda.
- **Los datos los manda la app**, como Racha: al abrirse, al volver a ella, al guardar una sesión y
  al subirse la bandeja de salida (bloque 14). El widget no se conecta solo.
- **Configurables** (mantener pulsado → Editar): Récord de un ejercicio elige el ejercicio de una
  lista que deja la app (opciones dinámicas de `expo-widgets`).
- **Tocarlo abre su pantalla** en la app (`widgetURL`): Próximo entrenamiento, su rutina; Récord, su
  ejercicio; Última sesión, su detalle.
- **Gráficas con formas** (barras y líneas); el primer paso comprueba qué se puede pintar en la
  extensión.
- **El logo** (solo el icono, sin la palabra), arriba a la derecha, pequeño y en gris (decisión de
  David), como imagen en la carpeta compartida, igual que las llamas.

**Descartado:** que el widget pida los datos al servidor (habría que compartirle el token, que solo
vive en el almacén seguro de la app, y escribir código nativo propio); un único widget "Yield Fit"
donde se elige el tipo (en iOS lo normal es uno por tipo y se entiende mejor en la galería); los de
la pantalla bloqueada (otro bloque).

## Pasos

- [x] Diseño en el artefacto (tarjeta Widgets de iPhone): los seis en sus tamaños, con el logo.
- [ ] Prueba: qué se puede pintar en la extensión (barras, líneas, imagen del logo, `widgetURL`).
- [ ] Los datos de cada widget, puros y con pruebas, y su envío desde la app.
- [ ] Los widgets, uno a uno, y su declaración en `app.config.js`.
- [ ] Cierre: DECISIONS, esta página, NOW.md, el roadmap y la compilación de TestFlight.
