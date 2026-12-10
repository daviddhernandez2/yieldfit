# Documentación de Yield Fit

Documentación técnica del proyecto. Son archivos Markdown pensados para leerse en GitHub, que
renderiza los diagramas mermaid de forma nativa (ver [0016](../DECISIONS.md)).

> Este repo es público: aquí nunca van secretos, URLs de conexión ni datos de usuarios.

## Índice

| Documento | Qué explica |
|---|---|
| [Ahora](NOW.md) | Dónde estamos: el bloque en curso, el siguiente y lo pendiente en producción |
| [Arquitectura](arquitectura.md) | Despliegue, capas del backend y del cliente, recorrido de una petición |
| [Modelo de datos](modelo-datos.md) | Colecciones, qué va embebido y qué referenciado, snapshots, índices |
| [Autenticación](auth.md) | Registro, login, tokens de acceso y de renovación, límite de intentos e IP real |
| [Operaciones](operaciones.md) | Backups de producción, prueba de restauración y reparaciones puntuales |
| [Tokens de diseño](tokens.md) | De dónde salen los tokens (design system → `tokens.json` → web y app) y cómo se cambia uno |
| [App móvil](movil.md) | Instalar la versión de desarrollo en el iPhone y los problemas que ya han salido |
| [App Store y TestFlight](app-store.md) | Subir la app a TestFlight con Xcode, la ficha, la privacidad y la cuenta de revisión |
| [Privacidad](privacidad.md) | Dónde está la nota de privacidad de la app y cuándo hay que actualizarla |
| [Visión del producto](vision.md) | Para quién es la app, sus tres funciones, los principios y los bloques nuevos (14–17) |
| [Roadmap](roadmap.md) | Orden de trabajo y deuda técnica (qué es cada bloque y su estado, en su página) |
| [Decisiones](../DECISIONS.md) | Registro de decisiones técnicas y de producto (fuente única, no se duplica aquí) |

## Bloques del roadmap

Una página por bloque, que se crea al planificarlo ([0069](../DECISIONS.md)). El orden y qué es
cada bloque, en [roadmap.md](roadmap.md); el estado, en el frontmatter de cada página.

| Bloque | Página |
|---|---|
| 0 — Fundaciones | [bloques/0-fundaciones.md](bloques/0-fundaciones.md) |
| 1 — Saneamiento | [bloques/1-saneamiento.md](bloques/1-saneamiento.md) |
| 1b — Backups fuera del portátil | [bloques/1b-backups-fuera-del-portatil.md](bloques/1b-backups-fuera-del-portatil.md) |
| 1c — Dependencias del cliente y datos huérfanos | [bloques/1c-dependencias-y-huerfanos.md](bloques/1c-dependencias-y-huerfanos.md) |
| 2 — Máquina de discos | [bloques/2-maquina-de-discos.md](bloques/2-maquina-de-discos.md) |
| 3 — Loader de arranque (cold start de Render) | [bloques/3-loader-arranque.md](bloques/3-loader-arranque.md) |
| 4 — Historial escalable | [bloques/4-historial-escalable.md](bloques/4-historial-escalable.md) |
| 4b — Récords personales | [bloques/4b-records-personales.md](bloques/4b-records-personales.md) |
| 5 — Serie anterior | [bloques/5-serie-anterior.md](bloques/5-serie-anterior.md) |
| 5b — Cardio bloqueado | [bloques/5b-cardio-bloqueado.md](bloques/5b-cardio-bloqueado.md) |
| 5c — Esfuerzo por serie (RPE/RIR) | [bloques/5c-esfuerzo-por-serie.md](bloques/5c-esfuerzo-por-serie.md) |
| 6 — Reemplazar ejercicio en la sesión activa | [bloques/6-reemplazar-ejercicio.md](bloques/6-reemplazar-ejercicio.md) |
| 6b — Cardio en la sesión activa | [bloques/6b-cardio-sesion-activa.md](bloques/6b-cardio-sesion-activa.md) |
| 7 — Exportar CSV | [bloques/7-exportar-csv.md](bloques/7-exportar-csv.md) |
| 7b — Importar desde Strong | [bloques/7b-importar-strong.md](bloques/7b-importar-strong.md) |
| 8 — Calendario de días entrenados | [bloques/8-calendario.md](bloques/8-calendario.md) |
| 8b — Calendario en escritorio | [bloques/8b-calendario-escritorio.md](bloques/8b-calendario-escritorio.md) |
| 9 — Grupos de progreso | [bloques/9-grupos-progreso.md](bloques/9-grupos-progreso.md) |
| 9b — Mejoras de uso | [bloques/9b-mejoras-uso.md](bloques/9b-mejoras-uso.md) |
| 9c — Design system Premium | [bloques/9c-design-system-premium.md](bloques/9c-design-system-premium.md) |
| 9d — Dashboard personalizable | [bloques/9d-dashboard-personalizable.md](bloques/9d-dashboard-personalizable.md) |
| 10 — Pictogramas de ejercicios y rutinas | [bloques/10-pictogramas.md](bloques/10-pictogramas.md) |
| 10b — Pictogramas animados | [bloques/10b-pictogramas-animados.md](bloques/10b-pictogramas-animados.md) |
| 11 — Auth robusta | [bloques/11-auth-robusta.md](bloques/11-auth-robusta.md) |
| 11b — Beta cerrada | [bloques/11b-beta-cerrada.md](bloques/11b-beta-cerrada.md) |
| 11c — Registro en iOS | [bloques/11c-registro-ios.md](bloques/11c-registro-ios.md) |
| 11d — Feedback de la beta | [bloques/11d-feedback-beta.md](bloques/11d-feedback-beta.md) |
| 12 — La app móvil (iOS) | [bloques/12-app-movil.md](bloques/12-app-movil.md) |
| 12a — Prueba de viabilidad de la app móvil | [bloques/12a-app-movil.md](bloques/12a-app-movil.md) |
| 12b — App móvil en Android | [bloques/12b-app-android.md](bloques/12b-app-android.md) |
| 12c — La app con todo lo que tiene la web | [bloques/12c-app-como-la-web.md](bloques/12c-app-como-la-web.md) |
| 12d — Publicar en la App Store | [bloques/12d-publicar-app-store.md](bloques/12d-publicar-app-store.md) |
| 12e — Espaciados de la app como la web | [bloques/12e-espaciados-app.md](bloques/12e-espaciados-app.md) |
| 13 — Datos de entrenamiento y volumen | [bloques/13-datos-y-volumen.md](bloques/13-datos-y-volumen.md) |
| 13g — Volumen de un vistazo | [bloques/13g-volumen-de-un-vistazo.md](bloques/13g-volumen-de-un-vistazo.md) |
| 13h — Tonelaje por ejercicio | [bloques/13h-tonelaje-por-ejercicio.md](bloques/13h-tonelaje-por-ejercicio.md) |
| 14 — Uso sin conexión | [bloques/14-uso-sin-conexion.md](bloques/14-uso-sin-conexion.md) |
| 15 — Lanzamiento | [bloques/15-lanzamiento.md](bloques/15-lanzamiento.md) |
| 16 — Carpetas de rutinas y rutinas plantilla | [bloques/16-carpetas-de-rutinas.md](bloques/16-carpetas-de-rutinas.md) |
| 17 — Web pública: contenido, calculadoras y captación | [bloques/17-web-publica.md](bloques/17-web-publica.md) |
| 18 — Preparadores y asesorados | [bloques/18-preparadores-y-asesorados.md](bloques/18-preparadores-y-asesorados.md) |
| 19 — Lugar del entrenamiento | [bloques/19-lugar-del-entrenamiento.md](bloques/19-lugar-del-entrenamiento.md) |
| 20 — Intervalos de tiempo | [bloques/20-intervalos-de-tiempo.md](bloques/20-intervalos-de-tiempo.md) |
| 21 — Widgets de iPhone | [bloques/21-widgets-iphone.md](bloques/21-widgets-iphone.md) |

## Cómo mantener esta documentación

- La doc se actualiza **en el mismo commit** que el código que describe.
- Si un cambio tiene cierta complejidad (flujo, modelo, arquitectura), lleva un diagrama mermaid
  en la página que corresponda.
- El *porqué* de las decisiones va en [DECISIONS.md](../DECISIONS.md); aquí se describe *cómo
  funciona* y se enlaza a la decisión.
