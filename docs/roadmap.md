# Roadmap

[← Índice](README.md)

**El estado de cada bloque está en el frontmatter de su página** de [bloques](bloques/)
(`estado`, `orden`, `inicio` y `cierre`; fuente única del estado, [0069](../DECISIONS.md)), y qué
es cada bloque, en esa misma página. Aquí, solo el orden de trabajo y la deuda técnica; el porqué de
cada decisión, en [DECISIONS.md](../DECISIONS.md). Dónde estamos ahora, en [NOW.md](NOW.md).

Los bloques llevan número con letra, junto al bloque del que nacen, para no renumerar (DECISIONS y
el código citan los números).

## Orden de trabajo

Revisado por David el 2026-12-04, con la [visión del producto](vision.md) (para quién es la app, sus
tres funciones —recoger, mostrar y predecir— y los principios con los que se filtra cada bloque):

1. **9e — Contorno del icono de la intro** ([página](bloques/9e-fondo-mas-claro.md)). Pedido por
   David el 2026-12-08, junto con el 8c; pequeño. En curso.
2. **8c — Calendario: historial y planificador** ([página](bloques/8c-planificador.md)).
3. **13 — Datos de entrenamiento y volumen** ([página](bloques/13-datos-y-volumen.md)): recoger
   (13a–13c y el antiguo 4c) y mostrar (13d–13f). Hecho hasta el 13e; el 13f va después del 9e y
   el 8c.
4. **19 — Lugar del entrenamiento** ([página](bloques/19-lugar-del-entrenamiento.md)). Puesto aquí
   por David el 2026-12-07: filtra el volumen y la fuerza del 13. Antes del 14, por la misma razón
   que el 13: cambia el modelo de la sesión.
5. **16 — Carpetas de rutinas y rutinas plantilla** ([página](bloques/16-carpetas-de-rutinas.md)).
   Pequeño; desbloquea el 17.
6. **14 — Uso sin conexión** ([página](bloques/14-uso-sin-conexion.md); solo la app). Después del
   13 a propósito: la caché y la cola guardan el modelo de datos definitivo.
7. **12b — App móvil en Android** ([página](bloques/12b-app-android.md)). Hereda el modo sin
   conexión.
8. **6b — Cardio** en la sesión activa ([página](bloques/6b-cardio-sesion-activa.md)).
9. **17 — Web pública: contenido, calculadoras y captación** ([página](bloques/17-web-publica.md)).
   Antes del lanzamiento: el posicionamiento tarda meses en dar fruto.
10. **12d — Publicar en la App Store** ([página](bloques/12d-publicar-app-store.md)) y
   **15 — Lanzamiento** ([página](bloques/15-lanzamiento.md)), juntos: la ficha y las capturas son
   las mismas. Mientras, la app sigue en TestFlight.

Sin fecha: **7 — Exportar CSV** ([página](bloques/7-exportar-csv.md)), **10b — Pictogramas
animados** ([página](bloques/10b-pictogramas-animados.md)), **18 — Preparadores y asesorados**
([página](bloques/18-preparadores-y-asesorados.md)), el **modo mantenimiento** (una idea de la
[visión](vision.md), sin bloque) y las **técnicas de serie en Pro** (drop, rest-pause y superseries;
análisis en [Fuera de este bloque](bloques/13-datos-y-volumen.md#fuera-de-este-bloque) del 13).

## Deuda técnica

No se arregla sin pedirlo, pero se tiene en cuenta y se avisa si un bloque la toca:

- **Pictogramas de ejercicio apagados** (2026-12-02, decisión de David): ni las figuras del bloque
  10 ni los dibujos de Workout Guide (tarjeta PictogramaGuia, descartada) le convencen. Mientras,
  `PICTOGRAMAS_ACTIVOS = false` en `compartido/pictogramas.js`: la pesa en todas las Miniaturas, sin
  vista ampliada ni selector de icono de rutina. Los datos siguen (el servidor valida con ellos).
- **Lo que quedó del 12c** (detalle en su [página](bloques/12c-app-como-la-web.md#cierre-2026-12-02)):
  - la app entra por Entrenar y no por Inicio, mientras el reintento de la sesión pendiente
    dependa de esa pestaña;
  - al arrastrar en la app, la lista no se desplaza sola cerca de los bordes;
  - el fondo de la portada usa `expo-gl`, que va sobre OpenGL ES, obsoleto en iOS: si Apple lo
    quita, la portada se queda en negro y habrá que pasar a Metal o Skia;
  - huecos del design system (el verde de la pestaña activa, cuatro iconos y tres tarjetas).
- **Copias de funciones de formato de fechas:** en la web, `PanelDia`, `GraficaProgreso`,
  `UsuariosAdmin`, `ReportesAdmin` y los widgets Récord de un ejercicio, Frecuencia, Última sesión
  y Racha; en la app, los mismos widgets otra vez. Llevarlas a `compartido/formato.js`.
- **Colores translúcidos sin token** (revisado en el 9c): verdes al 4, 5, 6, 12, 15, 20, 30, 35 y
  50 % (estados de la sesión activa, MiniSession, TabBar, ExercisePicker, Workouts, Profile,
  History), fondos negros al 30 y 50 % (campos internos, velo del modal de rutina) y el cristal de
  Sidebar y MiniSession. Proponer tokens (p. ej. la escala `green-*` o un `--color-accent-strong`)
  antes de cambiarlos: alterarían el aspecto. La portada (`pages/Welcome`) queda fuera a propósito.
- **Tokens que no existen en la portada de la web:** `--color-text-secondary` y
  `--font-weight-semibold` en `pages/Welcome/sections` (los párrafos salen en blanco, no en gris).
  Cambiarlos altera el aspecto, así que se decide aparte. **Sin prioridad** (David, 2026-11-30).
- **`Dither.jsx` de la web:** `useFrame` incompleto (solo actualiza el tiempo; las props no
  reaccionan tras montar y `prevColor` no se usa: uno de los dos avisos del lint).
- `window.__yieldfitReplayIntro` se asigna durante el render de `App.jsx` (efecto secundario en
  render).
- **Copia de los backups al NAS, a mano** (1b, 0061): depende de que David la haga después de cada
  backup. Automatizarla si crece el número de usuarios.
- **Vulnerabilidades de dependencias** (`npm audit`, 2026-12-04): 0 en el cliente y 0 en lo que el
  servidor usa en producción. Quedan 2 moderadas en el servidor (`minimatch` dentro de `nodemon`,
  solo desarrollo) y 3 en la app (`minimatch` dentro de una herramienta de compilación de Expo).
  El arreglo que propone npm es incompatible: cambiar de versión de `nodemon` y, en la app, bajar
  Expo a la 52. Se revisan al actualizar Expo.
