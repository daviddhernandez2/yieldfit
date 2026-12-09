---
id: "9e"
titulo: "Contorno del icono de la intro"
estado: cerrado
orden:
inicio: 2026-12-08
cierre: 2026-12-08
tags: [bloque]
---
# Bloque 9e — Contorno del icono de la intro

[← Índice](../README.md)

## Objetivo

Pedido por David el 2026-12-08 como "un fondo un poco más claro", con el fondo de la pantalla del
icono al abrir. Al probarlo en el artefacto (tarjeta **Fondo**) se quedó en otra cosa: el fondo se
queda negro y el icono de la intro, que se perdía sobre él, lleva un contorno de luz. (El nombre del
archivo es el del plan inicial; se deja para no romper enlaces.)

## Decidido por David (2026-12-08), en cuatro revisiones

1. **El fondo de la app sigue negro** (`surface-0`, #08090a): se probaron tres más claros y no.
2. **Los contenedores, como están** (`surface-1..3`, `color-glass`): se probaron dos más claros y no.
3. **Sin halos** detrás del icono: se probaron tres degradados y no.
4. **Ni la intro más clara con la baldosa más oscura**: se probaron cuatro combinaciones y no.
5. **Elegido: variante A.** La intro y la pantalla de arranque siguen en negro puro, la baldosa sigue
   #0d0d0d y lleva el contorno de luz de la navegación de la app (`color-glass-border`: trazo de 1 px,
   luz arriba, tenue a los lados y un reflejo abajo), por dentro del borde.

Con eso, la línea de CLAUDE.md ("la portada sin sesión y la intro mantienen el negro puro") sigue
siendo cierta y no se toca. El icono de la App Store no cambia (es otro archivo, `assets/icono.png`).

## Cómo está hecho

- **Dato común:** `ICONO_MARCA.contorno` en `compartido/marca.js` (`{ token, ancho }`). Los colores no
  se copian: son el token.
- **Web** (`components/Intro`): el SVG no puede usar un degradado de CSS en el trazo, así que lo pinta
  un `::after` encima del icono, con `background: var(--color-glass-border)` y una máscara que deja
  solo el anillo de 1 px. El radio de la baldosa llega de `marca.js` como variable CSS.
- **App** (`componentes/Intro.jsx`): un segundo `Rect` en el SVG, con el trazo en unidades del viewBox
  (175,52 / 80 = 1 px) y el degradado leído del token con `tema/degradado.js`, como `CristalNavegacion`.
- **Arranque de iOS:** `assets/arranque.png` (480 × 480, transparente) se regenera con los mismos datos
  y el token. Es nativo: se ve con una compilación nueva de TestFlight.

**Descartado:** un borde de CSS liso (no admite degradados) y copiar las paradas del degradado en
`marca.js` (duplicaría el token).

## Pasos

- [x] Diseño: variantes en el artefacto (tarjeta Fondo). Elige David: A.
- [x] Intro de la web y de la app y `arranque.png`, con el contorno.
- [x] Cierre: [0083](../../DECISIONS.md), esta página, NOW.md y navegador (375, 390, 1024, 1280 y
  WebKit; la intro de la web). La de la app, compilada; el arranque, en la próxima de TestFlight.
