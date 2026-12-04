# Visión del producto

[← Índice](README.md)

Versión del 2026-12-04, a partir de las notas de David. Sirve de filtro para decidir qué entra en el
roadmap y cómo se diseña cada bloque. El detalle del bloque 13 está en
[bloques/13-datos-y-volumen.md](bloques/13-datos-y-volumen.md).

## Para quién es

Una persona **apasionada del entrenamiento** que:

- Busca el **máximo rendimiento con evidencia científica**.
- **No es atleta profesional**: tiene imprevistos. Cambia de gimnasio, viaja, a veces puede
  dedicarle más tiempo y estar a tope, y otras veces el entreno deja de ser la prioridad.
- Tiene claro que lo que cuenta es la **constancia** y el **efecto a largo plazo**.

## Las tres funciones

| Función | Qué es | Estado |
|---|---|---|
| **Recoger** | Registrar el entreno con el mínimo esfuerzo y datos fiables | Bloque 13 (13a–13c, 4c) |
| **Mostrar** | Estadísticas con respaldo, al terminar y durante la serie | Bloque 13 (13d–13f) |
| **Predecir** | Readiness, carga, estimación de progreso | Más adelante: lo que se recoge ahora debe servirle |

## Principios (propuesta)

1. **Evidencia, no adornos.** Cada métrica tiene que tener respaldo (series efectivas por músculo,
   1RM estimado…). Los rangos de referencia son orientativos y se explica de dónde salen.
2. **El largo plazo manda.** Las vistas miran tendencias de meses y años, no el día suelto. Una
   mala sesión o un mes flojo no se presentan como un fracaso: la metáfora de la cartera encaja
   aquí (drawdown y recuperación).
3. **El contexto cambia y la app se adapta:**
   - **Cambio de gimnasio:** marca de máquina por ejercicio (D6 del 13). En el futuro, ejercicios
     equivalentes.
   - **Viaje:** uso sin conexión (bloque 14) y rutinas base que no dependen del material (bloque
     16).
   - **Más o menos tiempo:** versiones corta y larga de una rutina (bloque 16).
   - **Época de baja prioridad:** un modo mantenimiento con el volumen mínimo para no perder lo
     ganado. Es una idea, sin bloque todavía.
   - **Cambiar de contexto nunca rompe el historial.**
4. **Registrar cuesta poco.** Los datos opcionales se activan o desactivan en el perfil (D7 del
   13). Lo que se puede capturar solo, como la hora de cada serie, se captura en silencio.

## Bloques nuevos (sin fecha, pendientes de ordenar)

### 14 — Uso sin conexión (app móvil)

**Hoy:**

- La sesión en curso se guarda en el dispositivo (`localStorage` en la web) y sobrevive a una
  recarga.
- Empezar una sesión, cargar ejercicios y rutinas y **guardar la sesión** necesitan el servidor.
- No hay cola de envío: sin conexión al terminar, la sesión no se sube.

**Propuesta (por decidir en su propio análisis):**

- **Caché local** de ejercicios, rutinas y el contexto de stats (D10 del 13) para poder empezar y
  entrenar sin red.
- **Bandeja de salida** solo para crear y editar sesiones. Cada sesión lleva un id generado en el
  cliente que hace de clave de idempotencia, con un índice único como el de la importación de
  Strong. Así un reintento nunca duplica.
- **Se envía en segundo plano** cuando vuelve la conexión. De paso, esconde el arranque en frío
  de Render.
- **El 1RM y los récords se ven como provisionales** offline (`compartido/unaRM.js`). Los
  definitivos los calcula el servidor.
- **Conflictos:** pocos, porque las sesiones casi solo se añaden. Las ediciones usan la
  comprobación de `updatedAt` de D8.
- **A revisar:** la duración del refresh token. Un viaje largo sin red no puede dejar la sesión
  caducada con entrenos sin subir.
- **Descartado en principio:** motores de sincronización completos (WatermelonDB, PowerSync…).
  Son demasiada infraestructura para un único tipo de dato que hay que sincronizar.
- **Solo la app.** La web asume conexión.

### 12b — Android (ya en el roadmap)

El código de Expo sirve para Android casi entero, pero no sale gratis:

- Compilación con EAS para Android.
- Probar en un emulador o en un Android físico.
- Canales de notificación.
- Los widgets (`expo-widgets`) se comportan distinto que en iOS.
- Google Play: 12 probadores durante 14 días antes de publicar.

### 15 — Lanzamiento: hero page, capturas e Instagram

Cuando la app esté avanzada:

- **Hero page** en yieldfit.app, en lugar de o junto a la portada actual.
- **Imágenes y descripción** para App Store y Google Play. Hacen falta igualmente para publicar.
- **Contenido para Instagram.**

Sale del design system Premium y del logotipo 2.0.

### 16 — Carpetas de rutinas y rutinas plantilla

Definido por David el 2026-12-04.

- **Carpetas:** agrupan rutinas, por ejemplo Gimnasio, Casa o Viaje.
  - Una rutina está en una carpeta o en ninguna.
  - Un nivel, sin subcarpetas. Más niveles solo añaden navegación en el móvil.
  - Campo `carpetaId` opcional en `Workout` y una colección pequeña `Carpeta` con nombre y orden.
- **Rutinas plantilla:** una rutina base de la que se sacan copias para variarlas (corta/larga,
  con o sin material).
  - La copia guarda de qué plantilla viene (`plantillaId`), solo para agruparlas y mostrarlas.
  - Editar la plantilla no cambia las copias. Así es predecible, y la D9 del 13 ya ofrece
    actualizar una rutina concreta.
- **Base del bloque 17:** una rutina publicada en la web es una plantilla que se descarga.

### 17 — Web pública: contenido, calculadoras y captación (SEO e IA)

Objetivo: atraer público a la web con contenido útil y llevarlo a la app.

**Qué se quiere (David):**

- **Artículos de rutinas** basados en estudios. Cada uno con un botón "Añadir a mi YieldFit" que
  descarga la rutina como plantilla del bloque 16.
- **Calculadoras:** 1RM, tabla RPE/RIR, volumen semanal por músculo, fuerza relativa y DOTS, discos
  por lado de la barra…
  - Reutilizan las fórmulas de `compartido/`, como `unaRM.js`, así que la web, la app y las
    calculadoras dan los mismos números.
- **Indexación en buscadores y en IA** (SEO y lo que se llama GEO).

**Condición técnica clave:** la web actual es una SPA de React (Vite). El contenido se pinta con
JavaScript, y eso perjudica la indexación. Muchos rastreadores de IA ni siquiera ejecutan
JavaScript. Las páginas públicas tienen que servir **HTML ya generado**.

**Opciones:**

| Opción | Pros | Contras |
|---|---|---|
| **Sitio estático aparte con Astro** para la parte pública | HTML estático y rápido, pensado para contenido (Markdown/MDX). Puede usar componentes React y `compartido/` | Un proyecto más en el monorepo. Hay que repartir las rutas entre el sitio y la app |
| Prerenderizar páginas dentro de la SPA actual | No hay proyecto nuevo | Es un apaño para contenido que crece. Cada artículo arrastra el bundle de la app |
| Migrar todo a Next.js | SSR en todo | Rehacer el cliente sin ninguna necesidad en la parte privada |

**Recomendación inicial:** Astro para la parte pública. La app sigue siendo SPA porque está detrás
del login y no necesita indexarse. Queda por decidir el reparto de dominios:

- `yieldfit.app` para el contenido y `app.yieldfit.app` para la app, o
- rutas separadas en el mismo dominio con *rewrites* de Vercel.

**Técnicas de indexación:**

- Datos estructurados schema.org: `Article`, `FAQPage`, `HowTo` y `SoftwareApplication`.
- `sitemap.xml`.
- Metadatos Open Graph.
- Citar los estudios con enlace. Las respuestas de IA tienden a citar fuentes con datos y
  referencias claras.
- Una respuesta directa al principio de cada página.
- Permitir en `robots.txt` los rastreadores de IA que interesen.
- `llms.txt`: cuesta poco, pero su efecto no está demostrado.

**Formato de rutina descargable:** JSON con `presetId` en cada ejercicio. Como los `presetId` son
estables, el ejercicio se empareja con la copia del preset que tiene cada usuario. Los que no
casen pasan por el emparejamiento que ya existe para Strong.

### Idea sin bloque — Lugar del entrenamiento

Aplazado por David (2026-12-04). Así quedó el diseño, para cuando se retome:

- **Modelo:**
  - Una colección `Lugar`: `{ userId, nombre, tipo }`.
  - Un campo `session.lugarId`, opcional.
- **Sin GPS.**
- **Al empezar la sesión** se propone el último lugar usado.
- **Es una preferencia del perfil**, desactivada por defecto.
- **Uso:**
  - Filtrar el volumen y la fuerza por lugar.
  - Más adelante, saber qué máquinas hay en cada sitio para proponer equivalencias al cambiar de
    gimnasio.

## Orden

El orden de los bloques vive en el [roadmap](roadmap.md#orden-de-trabajo), que es la única fuente.
Aquí, solo el porqué de las dos posiciones que no son obvias:

- **14 después del 13:** el 13 cambia el modelo de datos (series, ejercicios, sesiones), y la caché y
  la cola tienen que guardar el modelo definitivo. Al revés, habría que rehacerlas. La D10 del 13 ya
  deja preparada la "petición única al empezar".
- **17 antes del 15:** el posicionamiento tarda meses en dar frutos, así que conviene que el
  contenido esté madurando cuando se anuncie la app.
