---
id: "9e"
titulo: "Fondo más claro"
estado: pendiente
orden: 1
inicio:
cierre:
tags: [bloque]
---
# Bloque 9e — Fondo más claro

[← Índice](../README.md)

## Objetivo

Probar un fondo un poco más claro (no mucho) en toda la app, con el mismo tono en la pantalla de
arranque de iOS (la del icono) y en la intro animada, para que al abrir no haya salto de color.
Pedido por David el 2026-12-08.

## Decidido por David (2026-12-08)

- **Todo el mismo tono:** la app, la web, la pantalla de arranque con el icono y la intro. Hasta
  ahora la portada y la intro iban en negro puro (9c, 0048); eso cambia aquí, y con ello la línea de
  CLAUDE.md que lo dice (se confirma aparte, como todo lo de `CLAUDE.md`).

## Por qué no es solo un color

El fondo es `surface-0` (#08090a). Encima van `surface-1..3`, el cristal (`color-bg-glass`) y los
bordes: si solo se aclara el fondo, las tarjetas pierden contraste. Se sube la escala entera un poco,
manteniendo las distancias entre niveles.

**Descartado:** aclarar solo la web (la app y la web dejarían de ser iguales) y tocar los valores
en `variables.css` a mano (el original es el design system; 0047).

## Pasos

- [ ] Diseño: 2 o 3 variantes en el artefacto (en torno a #0d0e10, #111214 y #141518, con la escala
  ajustada), comparadas sobre pantallas reales (Inicio, sesión activa, Perfil). Elige David.
- [ ] Tokens: exportación a `compartido/tokens.json`, `variables.css` y `npm run tokens` (la app).
- [ ] Arranque e intro: `expo-splash-screen` (`backgroundColor` en `app.config.js`), la intro de la
  web y de la app y la portada. La pantalla de arranque es nativa: se ve con una compilación nueva.
- [ ] Cierre: DECISIONS, esta página, NOW.md y navegador (375, 390, 1024, 1280 y WebKit).
