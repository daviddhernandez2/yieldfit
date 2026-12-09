---
id: "13g"
titulo: "Volumen de un vistazo"
estado: cerrado
orden:
inicio: 2026-12-09
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 13g — Volumen de un vistazo

[← Índice](../README.md)

La sección Volumen de Inicio (13d) se lee músculo a músculo. Este bloque añade lo que falta para verla
de un vistazo: si se llega a la referencia, cómo va cada grupo muscular grande y cómo se reparte el
perfil de resistencia en cada uno.

## Plan (aprobado por David el 2026-12-09)

- **Colores de las barras:** que se vea al momento si un músculo llega a la referencia (10–20 series
  efectivas a la semana). Hoy, gris por debajo, verde dentro y blanco por encima: el gris se confunde
  con "sin datos" y un 9 se ve igual que un 2. Dos opciones en el design system para que David elija:
  - **A:** todo en verde según cuánto se llega: tenue por debajo, pleno dentro y, por encima, pleno
    hasta 20 y lo que sobra en blanco. Sin colores nuevos.
  - **B:** ámbar por debajo, verde dentro y por encima. Se ve antes, pero es un color nuevo en el
    design system. Rojo nunca: no es una pérdida.
- **Radar al principio** de la sección, con un eje por grupo grande (los de `grupoMuscular`: Pecho,
  Espalda, Hombros, Brazos, Piernas y Core). Cada eje, la **media por músculo** del grupo, con la
  franja 10–20 como anillo: con el total, Piernas (5 músculos) aplastaría a Pecho (1). El total sale
  en la tabla y al tocar el eje. En la web, `RadarChart` de Recharts (ya instalado); en la app, SVG.
  La geometría, en `compartido/`.
- **Reparto por perfil de resistencia:** una barra al 100 % por grupo grande, en el orden de la
  longitud del músculo (alargado → medio → acortado), con constante y sin clasificar al final.
  Responde si cada grupo se entrena también estirado. Sustituye a la barra única de hoy.
- **La tabla** se agrupa por esos 6 grupos, cada uno con una cabecera con su total (la suma de sus
  músculos). Las zonas de `OPCIONES_MUSCULO` pasan a ser esos grupos (Torso se parte en Pecho y
  Espalda), sin migración: solo cambia la etiqueta de la zona.

**Descartado:** el radar con el total del grupo (no se pueden comparar grupos de distinto número de
músculos), una matriz grupo × perfil (no cabe bien a 375 px) y un anillo por perfil (no dice más que la
barra al 100 %).

**Decidido en el diseño (2026-12-09):** colores **A** (todo verde; el ámbar habría pasado a significar
"falta" fuera de las gráficas) y los chips de músculos del formulario de ejercicio se agrupan también
por los 6 grupos.

## Pasos

- [x] Diseño en el artefacto (tarjeta Volumen de un vistazo, aprobada el 2026-12-09 con la opción A):
  el radar, el reparto por grupo y la tabla con los totales, en la web y en la app.
- [x] `compartido/` y servidor: los grupos de los músculos, los totales, la media y la geometría del
  radar, con sus pruebas.
- [x] Web (radar con SVG propio y la geometría de `compartido/`, no Recharts: la app no puede usarlo).
- [x] App (los nombres del radar, en Pressable sobre el SVG: VoiceOver y 48 px). La revisión en el iPhone es de David.
- [x] Cierre: DECISIONS ([0088](../../DECISIONS.md)), esta página, NOW.md y el roadmap.

## Cierre (2026-12-09)

- **Comprobado:** las pruebas de `compartido/`, servidor y cliente, el lint, el build y la exportación
  de iOS; la web en el navegador a 375, 390, 1024 y 1280 px y en WebKit (radar, cabeceras de grupo,
  tramo blanco, perfil por grupo, periodos y sin scroll horizontal).
- **Cambio sobre el plan:** el radar es SVG propio en las dos plataformas, no Recharts (0088).
- **Queda:** la revisión de la app en el iPhone es de David. En producción, el despliegue de `main` y
  la próxima compilación de TestFlight; sin migración.
