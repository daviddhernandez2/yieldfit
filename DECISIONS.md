# DECISIONS.md — Yield Fit

Registro de decisiones técnicas y de producto. Cada entrada responde a: qué problema había,
qué se decidió, qué se descartó y qué consecuencias tiene.

## Cómo se usa

- Las entradas son **inmutables**. Si una decisión cambia, se añade una entrada nueva que la
  sustituye y la antigua pasa a `Estado: sustituida por 00XX`.
- **Retroactivas** (0001–0011): decisiones tomadas antes de la entrega del curso y
  documentadas después. En ellas:
  - *Alternativas descartadas* se marcan como **análisis a posteriori** salvo que David
    confirme que las evaluó en su momento.
  - *Origen del porqué* indica si el razonamiento está escrito en el código o si se ha
    deducido y está pendiente de confirmar por David.
- Este archivo es público: nunca contiene secretos, URLs de conexión ni datos de usuarios.

## Índice

| # | Decisión | Estado |
|---|---|---|
| 0001 | Stack MERN desplegado en Vercel + Render + Atlas M0 | vigente |
| 0002 | Ejercicios por usuario, clonados desde presets en una transacción | vigente |
| 0003 | Subdocumentos embebidos en Workout y Session | vigente |
| 0004 | Snapshots en Session para un historial inmutable | vigente |
| 0005 | Cascada `$pull` al borrar un ejercicio | sustituida por 0020 |
| 0006 | `tracking` persistido y derivado en `pre('save')` | vigente |
| 0007 | 1RM estimado con Epley, calculado en el cliente | sustituida por 0026 |
| 0008 | JWT de 7 días en `localStorage` | sustituida por 0037 |
| 0009 | Sesión activa persistida en `localStorage` | vigente |
| 0010 | CSS Modules + tokens en `variables.css` | vigente |
| 0011 | Fondos WebGL copiados de React Bits | vigente |
| 0012 | Repo público y documentación sin secretos | vigente |
| 0013 | Documentación con VitePress en `/docs` | sustituida por 0016 |
| 0014 | Conventional Commits en español y Git con confirmación | vigente |
| 0015 | Principio de estabilidad a largo plazo | vigente |
| 0016 | Documentación en Markdown en `/docs`, leída en GitHub | vigente |
| 0017 | Base de datos de desarrollo separada de producción | vigente |
| 0018 | Backups manuales de producción con `mongodump` | vigente |
| 0019 | Backups solo en el portátil y riesgos aceptados | vigente |
| 0020 | Borrar un ejercicio conserva el historial | vigente |
| 0021 | Atribución del código de React Bits | vigente |
| 0022 | Repositorio público sin licencia | vigente |
| 0023 | Hook que pide confirmación para git dentro de cualquier comando | vigente |
| 0024 | Grupos musculares y tipos: el servidor es la única fuente | vigente |
| 0025 | Aviso de arranque en frío y 401 sin recarga | vigente |
| 0026 | Progreso en el servidor: 1RM precalculado, % tipo bolsa e índice base 100 | vigente |
| 0027 | Historial paginado por cursor | vigente |
| 0028 | Sin middleware de compresión: Render ya comprime | vigente |
| 0029 | Serie anterior: última sesión con el ejercicio, guardada en la sesión activa | vigente |
| 0030 | Cardio bloqueado con "Próximamente" desde las opciones del servidor | vigente |
| 0031 | Sesión activa con `useReducer` | vigente |
| 0032 | Reemplazar un ejercicio en la sesión activa | vigente |
| 0033 | Calendario de días entrenados: mes y año, desde un endpoint de solo fechas | vigente |
| 0034 | Grupos de progreso con rango, plegado y orden en el dispositivo | vigente |
| 0035 | Límite de intentos en el login y el registro | vigente |
| 0036 | Mejoras de uso: crear desde el buscador, etiquetas, selector por pasos, arrastrar y cargas | vigente |
| 0037 | Token de acceso de 15 minutos en memoria y token de renovación en cookie httpOnly | vigente |
| 0038 | La IP real detrás de Render: `trust proxy` a 3 | vigente |
| 0039 | Los backups se rotan: se conservan los 3 últimos | vigente |
| 0040 | Rol de admin asignado por script y página `/developer` | vigente |
| 0041 | Reportes de fallos desde un botón flotante | vigente |
| 0042 | Borrar la cuenta con todos sus datos, y el dispositivo al cerrar sesión | vigente |
| 0043 | Contraseña: cambiarla, restablecerla por script y recuperarla por email con Resend | vigente |
| 0044 | Nota de privacidad informativa, pública y sin email de contacto | vigente |
| 0045 | Data router y aviso de cambios sin guardar | vigente |
| 0046 | Filas de botones que se apilan (`GrupoBotones`) y responsive obligatorio | vigente |
| 0047 | Design system Premium como tema único y fuente de verdad del diseño | vigente |
| 0048 | Ajustes al tema Premium: botón verde, rojo más vivo, botones de icono y portada en negro puro | vigente |
| 0049 | Calendario en dos columnas en escritorio, con panel del día | vigente |
| 0050 | Datos huérfanos: diagnóstico y limpieza por script, y seed que vacía todo lo del usuario | vigente |
| 0051 | Récords personales marcados al guardar, con la marca de cada ejercicio como copia | vigente |
| 0052 | Dashboard personalizable en el servidor, con "Todos" como grupo normal | vigente |
| 0053 | Campos de fecha sin aspecto nativo en iOS y con pista propia | vigente |
| 0054 | Widgets con anatomía común aprobada en el design system, y edición del dashboard con borrador | vigente |
| 0055 | Notas de la sesión con "la última vez", y añadir ejercicios a una sesión en curso | vigente |
| 0056 | Esfuerzo por serie: se guarda solo el RPE, de 1 a 10, y se ve como RPE o RIR según el perfil | vigente |

---

## 0001 — Stack MERN desplegado en Vercel + Render + Atlas M0

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: confirmado por David

**Contexto:** proyecto del curso con stack MERN, desplegado en producción. Se eligió esta
combinación por las dos cosas: coste cero y que era la que se usaba en el curso.

**Decisión:** frontend React (Vite) en Vercel, API Express en Render (Frankfurt), base de
datos en MongoDB Atlas M0. Cada parte se despliega por separado desde el mismo repo.

**Alternativas descartadas** (análisis a posteriori):
- Backend en Vercel como funciones serverless: cold start mucho más corto (un segundo o menos),
  pero obliga a gestionar la conexión a MongoDB por invocación.
- Railway / Fly.io: sin plan gratuito comparable.

**Consecuencias:**
- Coste cero.
- Cold start de Render en el plan gratuito: la primera petición tras un periodo de
  inactividad tarda decenas de segundos. Se aborda en el bloque 3.
- Atlas M0 tiene límites de almacenamiento y conexiones; suficiente para el uso actual.

---

## 0002 — Ejercicios por usuario, clonados desde presets en una transacción

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: tener ejercicios por usuario está confirmado por David; la transacción y el
`insertMany` están explicados en `server/controllers/authController.js`

**Contexto:** un usuario nuevo necesita ejercicios para empezar a entrenar, y cada usuario debe
poder renombrar, editar y borrar los suyos sin afectar a otros.

**Decisión:** cada usuario tiene sus propios ejercicios, para poder editarlos o borrarlos con
libertad. Al registrarse, se clona el catálogo de `server/data/exercisePresets.js` como
documentos `Exercise` del usuario, con `insertMany`. La creación del usuario y el clonado van en
una transacción de MongoDB: o se completan las dos, o ninguna. Antes iban por separado y un fallo
en el clonado dejaba usuarios sin ejercicios.

**Alternativas descartadas** (análisis a posteriori):
- Catálogo global compartido y ejercicios propios aparte: menos documentos, pero complica
  editar o borrar un preset "solo para mí" y el filtro por `userId` deja de ser uniforme.
- `save()` individual por preset: ejecuta los middlewares, pero son N viajes a la base de datos.

**Consecuencias:**
- Todas las queries de `Exercise` filtran por `userId`, igual que el resto de recursos.
- `insertMany` no ejecuta `pre('save')`, así que la derivación de `tracking` está **duplicada**
  en `derivarTracking` (ver 0006).
- Cambiar los presets no afecta a los usuarios existentes.

---

## 0003 — Subdocumentos embebidos en Workout y Session

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: confirmado por David

**Contexto:** una rutina tiene ejercicios con configuración propia (`numSeries`,
`descansoSegundos`, `orden`), y una sesión tiene ejercicios con series (`peso`, `reps`, …).

**Decisión:** regla general: **embeber lo que se lee junto al padre y referenciar lo que existe
de forma independiente**. Una serie no existe sin su ejercicio, ni un ejercicio de sesión sin su
sesión. Por eso se embeben:
- `Workout.ejercicios[]` (configuración por ejercicio de la rutina),
- `Session.ejercicios[]` y, dentro de cada uno, `sets[]`.

Solo se referencia por id (`exerciseId`) lo que tiene vida propia: el `Exercise`.

**Alternativas descartadas** (análisis a posteriori):
- Colecciones `WorkoutExercise`, `SessionExercise` y `Set` referenciadas: permiten consultar
  series sueltas, pero cada lectura necesita `populate` o varias queries, y guardar una sesión
  deja de ser atómico.

**Consecuencias:**
- Una sesión se lee y se guarda en una sola operación, y el guardado es atómico.
- Las validaciones de los arrays (al menos 1 ejercicio, al menos 1 serie) viven en el schema.
- Consultas del tipo "todas las series de este ejercicio" obligan a recorrer sesiones completas.
  Afecta a los bloques 5 (serie anterior) y 7 (CSV).
- Límite de 16 MB por documento: irrelevante para una sesión de gimnasio.

---

## 0004 — Snapshots en Session para un historial inmutable

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: documentado en `server/models/Session.js`

**Contexto:** el historial referencia `Exercise` por id, pero un ejercicio puede renombrarse o
cambiar de tipo después.

**Decisión:** cada ejercicio embebido en la sesión guarda `nombreSnapshot` y `trackingSnapshot`
en el momento de registrarla.

**Alternativas descartadas** (análisis a posteriori):
- Resolver siempre el nombre actual con `populate`: el historial cambiaría retroactivamente al
  renombrar.

**Consecuencias:**
- Renombrar un ejercicio no altera sesiones pasadas.
- Al borrar un ejercicio, la cascada de 0005 elimina igualmente sus datos del historial: los
  snapshots protegen frente a renombrados, no frente a borrados.

---

## 0005 — Cascada `$pull` al borrar un ejercicio

Fecha: anterior a la entrega (≤ 2026-07) · Estado: sustituida por 0020 · Bloque: —
Origen del porqué: motivo escrito en el código (comentario de cabecera de
`exerciseController.remove`: "Decisión de producto")

**Contexto:** qué hacer con el historial cuando el usuario borra un ejercicio.

**Decisión:** si el usuario borra un ejercicio, es porque no quiere verlo en su progreso
histórico. `exerciseController.remove` borra el `Exercise` y hace `Session.updateMany` con
`$pull` para quitar ese ejercicio de todas las sesiones del usuario.

**Alternativas descartadas** (análisis a posteriori):
- Conservar el historial (los snapshots ya permiten mostrarlo sin el `Exercise`).
- Borrado lógico (`archivado: true`): el ejercicio desaparece de la UI y el historial se mantiene.
- Impedir el borrado si el ejercicio tiene sesiones.

**Consecuencias** (pendientes de resolver en el bloque 1; si cambia la decisión, entrada nueva):
- **Sesiones con `ejercicios: []`:** `updateMany` no pasa las validaciones de Mongoose, así que
  la regla "al menos 1 ejercicio" de Session no se aplica.
- **Borrado irreversible sin aviso:** el usuario no sabe que perderá el historial de ese ejercicio.
- **`exerciseIds` huérfanos:** la cascada no limpia `Workout.ejercicios[]` ni
  `Chart.exerciseIds`.

---

## 0006 — `tracking` persistido y derivado en `pre('save')`

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: documentado en `server/models/Exercise.js`

**Contexto:** un ejercicio se mide por 1RM estimado o por tiempo/distancia, y eso depende de su
`grupoMuscular` y su `tipo`.

**Decisión:** `tracking` es un campo guardado en la base de datos y lo calcula un middleware
`pre('save')`: `tiempo_distancia` solo si grupo **y** tipo son `Cardio`; `1RM` en el resto.
El usuario no lo elige.

**Alternativas descartadas** (análisis a posteriori):
- Virtual de Mongoose: no se guarda, así que no se puede filtrar por él en queries.
- Que lo elija el usuario en el formulario: posibles combinaciones incoherentes.

**Consecuencias:**
- El frontend puede filtrar por `tracking` sin recalcularlo.
- Solo se aplica en `save()`: `insertMany` y `update*` no lo ejecutan. Por eso la lógica está
  duplicada en `authController.js` (`derivarTracking`, ver 0002).

---

## 0007 — 1RM estimado con Epley, calculado en el cliente

Fecha: anterior a la entrega (≤ 2026-07) · Estado: sustituida por 0026 · Bloque: —
Origen del porqué: la elección de Epley está documentada en `client/src/utils/performance.js`;
calcularlo en el cliente no fue una elección consciente: no se pensó en hacerlo en el backend
(confirmado por David)

**Contexto:** la metáfora de inversión necesita una métrica única por ejercicio que se pueda
comparar entre sesiones con distinto peso y repeticiones.

**Decisión:** 1RM estimado = `peso × (1 + reps / 30)` (Epley), tomando el mejor set de cada
sesión. Se calcula en `client/src/utils/performance.js` a partir de las sesiones recibidas.

**Alternativas descartadas** (análisis a posteriori; **no se evaluaron en su momento**):
- Brzycki u otras fórmulas: similares en el rango de 3 a 12 repeticiones; Epley es la más común
  en apps de referencia.
- Calcular en el backend (endpoint de rendimiento o agregación de MongoDB).

**Consecuencias:**
- Sin lógica extra en el backend y con cálculo instantáneo al cambiar filtros.
- Obliga a descargar **todas** las sesiones (`GET /api/sessions` sin paginar): coste que crece con
  el historial. Registrado como deuda técnica.
- Con más de 12 repeticiones la estimación pierde precisión.
- **Revisión prevista:** el cálculo pasa al backend en el bloque 4 (1RM precalculado al guardar,
  con migración de las sesiones existentes, y `GET /api/sessions` paginado). Será una entrada
  nueva que sustituya a esta.

---

## 0008 — JWT de 7 días en `localStorage`

Fecha: anterior a la entrega (≤ 2026-07) · Estado: sustituida por 0037 · Bloque: —
Origen del porqué: guardarlo en `localStorage` está confirmado por David; el contenido del
payload (solo `userId`) está documentado en `server/utils/jwt.js`

**Contexto:** la API es stateless y el frontend (Vercel) y el backend (Render) están en dominios
distintos.

**Decisión:** el backend firma un JWT con `{ userId }` y 7 días de validez. El cliente lo guarda
en `localStorage` (`yieldfit_token`), para que la sesión del usuario sobreviva al cerrar la
pestaña, y lo envía en `Authorization: Bearer`.

**Alternativas descartadas** (análisis a posteriori; **no se evaluaron en su momento**,
confirmado por David):
- Cookie `httpOnly` + `SameSite`: no es legible desde JavaScript (mitiga XSS), pero entre
  dominios distintos exige CORS con credenciales y protección CSRF.
- Access token corto + refresh token: permite revocar sesiones, pero añade un endpoint y
  almacenamiento de refresh tokens.

**Consecuencias:**
- Implementación simple.
- Un XSS podría leer el token; no hay forma de revocarlo antes de que caduque.
- Sin rate limiting en login. Registrado como deuda técnica.
- **Revisión prevista:** access token corto + refresh token en el bloque 11. En iPhone,
  almacenamiento seguro nativo en el bloque 12 (las cookies `httpOnly` son problemáticas en
  Capacitor).

---

## 0009 — Sesión activa persistida en `localStorage`

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: usar `localStorage` está confirmado por David; enviarla al backend solo al
terminar no fue una elección consciente: era lo más directo (confirmado por David)

**Contexto:** un entrenamiento dura más de una hora. Cerrar la pestaña no debe hacer perder lo
registrado, y el usuario debe poder navegar por la app con la MiniSession activa.

**Decisión:** la sesión en curso vive en `localStorage` (`yieldfit_active_session`) y solo se
envía al backend al finalizarla. El acceso está centralizado en `utils/activeSession.js`, y un
evento propio (`yieldfit:active-session-changed`) mantiene sincronizados los componentes.

**Alternativas descartadas** (análisis a posteriori; **no se evaluaron en su momento**):
- Guardar un borrador en el backend tras cada serie: sobrevive a cambios de dispositivo, pero
  hace una petición por serie y sufre el cold start (0001).

**Consecuencias:**
- Funciona sin conexión durante el entrenamiento.
- La sesión en curso está atada a un dispositivo y navegador.
- **Riesgo:** se pierde el entrenamiento en curso si iOS borra el `localStorage` o si falla el
  POST final.
- **Revisión prevista:** valorar una sincronización híbrida (local + backend) en el bloque 12.

---

## 0010 — CSS Modules + tokens en `variables.css`

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: confirmado por David

**Contexto:** hay que dar estilo a los componentes sin colisiones de clases y con un sistema de
diseño coherente con Figma. El diseño partía de un prototipo propio.

**Decisión:** CSS propio en lugar de un framework de utilidades, porque David ya dominaba CSS,
quería control total y partía de su propio prototipo. CSS Modules porque las clases tienen
ámbito local y el estilo se borra junto con su componente. Cada componente tiene su
`Componente.module.css`; colores, espaciados y tipografía salen de las variables CSS de
`client/src/styles/variables.css`, alineadas con las variables de Figma. Excepciones:
`index.css` (estilos globales) y los CSS de los fondos WebGL de terceros (ver 0011).

**Alternativas descartadas:**
- Tailwind (evaluada en su momento): David solo lo había usado por encima, frente a un CSS que
  ya dominaba.
- CSS-in-JS (styled-components) (análisis a posteriori): coste en tiempo de ejecución y más
  bundle.

**Consecuencias:**
- Sin dependencias extra: Vite soporta CSS Modules de serie.
- Cambiar un token actualiza toda la app.
- Nada impide técnicamente usar valores sueltos; depende de la disciplina (regla en CLAUDE.md).

---

## 0011 — Fondos WebGL copiados de React Bits

Fecha: anterior a la entrega (≤ 2026-07) · Estado: vigente · Bloque: —
Origen del porqué: confirmado por David (impacto visual)

**Contexto:** se buscaba impacto visual con fondos animados: en la pantalla Welcome y como capa
ambiental de toda la app.

**Decisión:** usar `Dither` (three.js + @react-three/fiber + postprocessing, solo en Welcome) y
`DarkVeil` (ogl, fondo global montado en `Layout.jsx`), copiados de React Bits (reactbits.dev) en `client/src/components/`, y adaptados después (carga
diferida, `requestIdleCallback`, menos octavas de ruido).

**Alternativas descartadas** (análisis a posteriori):
- Escribir los shaders desde cero: fuera del alcance del curso.
- Fondos estáticos (imagen o gradiente CSS): sin coste de rendimiento, pero menos impacto.

**Consecuencias:**
- Es código de terceros que David no ha escrito. Hay que saber explicar qué hace y qué se ha
  cambiado, no el shader línea a línea.
- **Licencia:** React Bits usa MIT + Commons Clause. Permite usar los componentes dentro de una
  aplicación, pero exige incluir el aviso de copyright y prohíbe vender o redistribuir los
  componentes por separado. Ahora mismo **no hay atribución ni aviso**. Se resuelve en el bloque 1.
- Hay **dos librerías WebGL** (three.js y ogl) para dos fondos: peso duplicado. Dither se carga
  en diferido; DarkVeil se renderiza en todas las pantallas privadas, también en la sesión activa.
- **Revisión prevista:** revisar DarkVeil en el bloque 12 por su consumo de batería durante el
  entrenamiento.

---

## 0012 — Repo público y documentación sin secretos

Fecha: 2026-09-24 · Estado: vigente · Bloque: 0

**Contexto:** el repo `daviddhernandez2/yieldfit` es público y sirve de portfolio. La
documentación vive en el mismo repo.

**Decisión:** mantener el repo público. `/docs`, `DECISIONS.md` y los README nunca contienen
secretos, URLs de conexión ni datos de usuarios. `.postman/` y `postman/` quedan fuera del repo
(`.gitignore`) porque sus environments pueden guardar tokens.

**Alternativas descartadas:**
- Repo privado: se pierde el valor de portfolio.
- Documentación en un repo privado aparte: se desincroniza del código.

**Consecuencias:**
- La protección de acceso del sitio de docs (0013) evita la indexación, pero no la lectura: el
  contenido se puede leer en GitHub.

---

## 0013 — Documentación con VitePress en `/docs`

Fecha: 2026-09-24 · Estado: sustituida por 0016 · Bloque: 0

**Contexto:** se necesita documentación navegable con diagramas mermaid, separada de la app.

**Decisión:** VitePress en `/docs`, como proyecto independiente con su propio `package.json`,
desplegado en Vercel como un proyecto aparte (Root Directory = `docs`) con protección de acceso.

**Alternativas descartadas:**
- Docusaurus: más pesado y con más configuración para un sitio personal.
- Starlight (Astro): otro framework más que aprender.
- Markdown sin desplegar, leído en GitHub: no cumple el objetivo de un sitio navegable.

**Consecuencias:**
- Mismas herramientas que el cliente (Vite); no afecta al bundle de la app.
- Mermaid necesita un plugin (`vitepress-plugin-mermaid`).
- Hay que confirmar qué protección de acceso permite el plan de Vercel (paso 0.3).

---

## 0014 — Conventional Commits en español y Git con confirmación

Fecha: 2026-09-24 · Estado: vigente · Bloque: 0

**Contexto:** el historial mezclaba mensajes con y sin tipo, con distintas formas verbales y
varios cambios por commit.

**Decisión:** formato `tipo(ámbito): descripción` en español, 3ª persona del presente, un cambio
lógico por commit y sin líneas de autoría (detalle en la sección Git de CLAUDE.md). Claude
prepara los comandos completos (`pwd`, `git add` con rutas explícitas, `git commit`, `git push`)
y se los enseña a David. Solo los ejecuta cuando David los ha verificado y confirmado, y nunca
ejecuta un comando de git que modifique el repo o el remoto sin confirmación explícita para ese
comando concreto.

**Alternativas descartadas:**
- Mensajes libres: el historial no se puede filtrar por tipo ni por ámbito.
- Commitlint con un hook de git: otra dependencia; de momento basta con la regla escrita.

**Consecuencias:**
- `git log --oneline` se lee como un changelog.
- Los commits anteriores a esta decisión no se reescriben.

---

## 0015 — Principio de estabilidad a largo plazo

Fecha: 2026-09-24 · Estado: vigente · Bloque: 0

**Contexto:** Yield Fit registra entrenamientos durante años. Varias decisiones retroactivas
(0003, 0007, 0009) funcionan bien con poco historial pero se degradan al crecer: el cliente
descarga todas las sesiones y recalcula el progreso en cada visita.

**Decisión:** la app debe funcionar igual con 5 años de historial que con 5 semanas. Todo cambio
se evalúa también con un historial grande: consultas indexadas y paginadas, cálculos que no
recorren el historial completo en cada petición y datos guardados que sigan siendo válidos
aunque cambien el código o el catálogo. Queda recogido en los criterios de escalabilidad de
CLAUDE.md.

**Alternativas descartadas:**
- Optimizar cuando aparezca el problema: con datos reales de años, cualquier cambio de modelo
  obliga a migrar mucho historial y el problema lo sufre primero el usuario.

**Consecuencias:**
- Justifica el bloque 4 (historial escalable) antes que las features que leen historial
  (serie anterior, CSV, calendario, grupos).
- Los cambios de modelo de datos llevan migración de los documentos existentes, no solo código
  nuevo.

---

## 0016 — Documentación en Markdown en `/docs`, leída en GitHub

Fecha: 2026-09-24 · Estado: vigente · Bloque: 0 · Sustituye a: 0013

**Contexto:** VitePress (0013) suponía dependencias, configuración y un segundo proyecto en
Vercel antes de tener contenido. Además, la protección de acceso de Vercel no aporta privacidad
real porque el repo es público (0012): el mismo contenido se lee en GitHub.

**Decisión:** la documentación son archivos Markdown en `/docs`, leídos directamente en GitHub,
que renderiza mermaid de forma nativa. `docs/README.md` hace de índice. Las decisiones no se
duplican: la doc enlaza a `../DECISIONS.md`. El motivo es la simplicidad: sin dependencias, sin
build y sin despliegue.

**Alternativas descartadas:**
- VitePress desplegado en Vercel (0013): demasiada infraestructura para empezar.
- Wiki de GitHub: vive en un repo git aparte, así que la doc no va en los mismos commits que el
  código que describe.

**Consecuencias:**
- Cero mantenimiento de infraestructura: la doc se actualiza en el mismo commit que el código.
- Sin buscador ni barra lateral; la navegación va por enlaces relativos desde `docs/README.md`.
- Migrar a VitePress en el futuro no tiene coste de contenido: reutiliza los mismos `.md`
  (mermaid necesitaría un plugin).
- Ya no aplica la consecuencia de 0012 sobre la protección del sitio de docs: no hay sitio.

---

## 0017 — Base de datos de desarrollo separada de producción

Fecha: 2026-09-29 · Estado: vigente · Bloque: 1

**Contexto:** el `.env` local y el de Render apuntan a la misma base de datos (`yieldfit`) del
mismo clúster de Atlas. Todo lo que se prueba en local (registros, sesiones, borrados) escribe
en datos reales. El bloque 4 migrará todas las sesiones existentes, y esa migración no se puede
probar por primera vez en producción.

**Decisión:**
- Base de desarrollo `yieldfit-dev` en el **mismo clúster** M0.
- Un **usuario de Atlas propio para desarrollo**, con permiso `readWrite` solo sobre
  `yieldfit-dev`. Aunque el `.env` local apuntase por error a `yieldfit`, Atlas rechazaría la
  conexión. Además, la contraseña del usuario de producción deja de estar en el `.env` local.
- Datos de desarrollo con un **script de seed** (`server/scripts/seed.js`): usuario de prueba,
  presets y sesiones sintéticas repartidas en varios años. El script se niega a ejecutarse si la
  base no termina en `-dev`.
- Para probar la migración del bloque 4: **copia puntual solo de las sesiones de producción**,
  sin la colección de usuarios, en una base temporal.
- **Comprobación al arrancar que bloquea** (`config/database.js`): si `NODE_ENV` no es
  `production` y la base conectada es `yieldfit`, el servidor no arranca.
- Debe estar hecho antes del bloque 4.

**Alternativas descartadas:**
- *Otro clúster M0:* Atlas solo permite un M0 por proyecto, así que habría que crear otro
  proyecto a cambio de un aislamiento que el usuario de desarrollo ya da.
- *MongoDB local (Docker o Homebrew):* sin coste de Atlas y sin conexión, pero el registro usa
  transacciones, que exigen un *replica set*. Un `mongod` local básico no las soporta y habría que
  configurar un replica set de un nodo.
- *Copiar producción a desarrollo* (`mongodump`/`mongorestore`): datos realistas, pero lleva
  emails, fechas de nacimiento y hashes de contraseñas de usuarios reales al portátil, y se queda
  desactualizada. Para probar la migración del bloque 4 con documentos reales, se valorará una
  copia puntual de las sesiones sin la colección de usuarios.
- *Solo un aviso al arrancar:* un aviso se acaba ignorando.

**Consecuencias:**
- Probar en local deja de tocar datos reales.
- La base de desarrollo cuenta para los 512 MB del M0; el seed debe ser razonable.
- El seed hay que mantenerlo cuando cambie el modelo de datos.
- La comprobación al arrancar depende de que Render tenga `NODE_ENV=production` (verificado por
  David el 2026-09-29). Si alguien la quitara, producción no arrancaría.

---

## 0018 — Backups manuales de producción con `mongodump`

Fecha: 2026-11-20 · Estado: vigente · Bloque: 1

**Contexto:** Atlas M0 no permite activar backups ("You can't enable backups on Free clusters").
El bloque 4 migrará todas las sesiones existentes y necesita una copia completa, verificada y
restaurable antes de empezar.

**Decisión:** backups manuales desde el portátil con `npm run backup` (`server/scripts/backup.sh`):
- `mongodump` de la base `yieldfit` en un único archivo comprimido (`--archive --gzip`), en
  `~/yieldfit-backups/AAAA-MM-DD_HHMM/`, fuera del repo y con permisos `700`.
- Usuario de Atlas `yieldfit-backup` con `read` sobre `yieldfit` (no puede modificar producción)
  y `readWrite` solo sobre `yieldfit-restore-test`.
- La URI se lee del **Llavero de macOS** dentro del script: no existe en ningún archivo.
- La URI se pasa a las herramientas con `--config=<(…)` (un descriptor temporal), no con `--uri`:
  los argumentos de un proceso los ve `ps`.
- **Toda la salida de `mongodump` y `mongorestore` pasa por un filtro** que sustituye las
  credenciales por `***`, tanto en la URI como la contraseña suelta (codificada y decodificada).
  Motivo: en la primera prueba real, un fallo de conexión imprimió la URI completa con la
  contraseña en la terminal (las herramientas no la ocultan). Se rotó la contraseña.
- Integridad del archivo con `gzip -t` (lo descomprime entero y comprueba el CRC) y huella
  SHA-256. No se usa `mongorestore --dryRun`: termina con "0 document(s) restored" y no demuestra
  que el archivo se haya leído entero. Que el backup se puede restaurar solo lo demuestra la
  prueba de restauración.
- Los scripts nunca terminan en silencio: si no pueden leer los recuentos de los logs, fallan
  con un mensaje explícito, y un `trap ERR` avisa de cualquier parada inesperada.
- Segunda copia opcional en `BACKUP_COPIA_DIR` (p. ej. el NAS), comprobada por SHA-256. Si la
  variable no existe, el script avisa; si existe pero el destino no está disponible, falla.
- Prueba de restauración en `yieldfit-restore-test` (`npm run backup:restore-test`), comparando
  documentos por colección.
- Requisito: FileVault activado.

**Alternativas descartadas:**
- *Automático con GitHub Actions + almacenamiento externo cifrado:* más robusto, pero añade
  secretos y piezas que mantener; con el repo público, los *artifacts* de Actions no sirven para
  guardar backups. Queda como revisión prevista.
- *Cron job en Render:* de pago, y seguiría necesitando almacenamiento externo.
- *Subir de plan en Atlas (snapshots gestionados):* coste mensual para un proyecto personal.
- *Script en Node con el driver o `mongoexport` a JSON:* reimplementan peor lo que `mongodump` ya
  hace; JSON pierde tipos (fechas, ObjectId) e índices.
- *URI en un `.env.backup`:* volvería a dejar credenciales de producción en un archivo del portátil.

**Consecuencias:**
- Hay una copia restaurable antes de cualquier migración.
- Depende de la disciplina de David (mensual y antes de cada migración).
- Sin `BACKUP_COPIA_DIR`, la única copia está en el mismo portátil.
- Solo funciona en macOS (Llavero, `shasum`, `stat`).
- **Revisión prevista:** backups automáticos fuera del portátil (opción GitHub Actions +
  almacenamiento externo cifrado) cuando la app tenga usuarios reales además de David.

---

## 0019 — Backups solo en el portátil y riesgos aceptados

Fecha: 2026-11-21 · Estado: sustituida en lo de la segunda copia por 0061 (lo de la contraseña en `perl` sigue vigente) · Bloque: 1 · Matiza a: 0018

**Contexto:** la 0018 dejaba como opción una segunda copia en `BACKUP_COPIA_DIR` (p. ej. un NAS),
con aviso si no estaba definida. Al repasar `backup.sh` línea a línea apareció además una
exposición residual: la contraseña de `yieldfit-backup` está en el entorno del proceso `perl` del
filtro mientras dura el backup (en macOS lo ven el propio usuario y root, con `ps -E`).

**Decisión** (de David):
- **Sin segunda copia: los backups se quedan solo en el portátil.** `BACKUP_COPIA_DIR` se mantiene
  en el script, desactivada y sin aviso, por si se cambia de idea.
- **Se acepta la exposición de la contraseña en el entorno de `perl`.** Ocultarla no protegería
  nada: quien pudiera verla también podría abrir directamente `~/yieldfit-backups`, que contiene
  todos los datos.

**Alternativas descartadas:**
- *Segunda copia en un NAS:* protege frente a la pérdida del portátil, pero David prefiere no
  mantener otro destino.
- *Pasar la contraseña a `perl` por un descriptor, como la URI a `mongodump`:* más código para
  proteger frente a alguien que ya tendría acceso a los propios backups.

**Consecuencias:**
- Riesgo asumido: si el portátil se pierde o se estropea, se pierden también los backups. FileVault
  protege los datos frente a terceros, pero no los recupera.
- La revisión prevista en la 0018 (backups automáticos fuera del portátil cuando haya usuarios
  reales) sigue vigente y cubriría este riesgo.

---

## 0020 — Borrar un ejercicio conserva el historial

Fecha: 2026-11-22 · Estado: vigente · Bloque: 1 · Sustituye a: 0005

**Contexto:** la cascada de la 0005 quitaba el ejercicio de todas las sesiones del usuario. Tenía
tres consecuencias pendientes: sesiones que se quedaban con `ejercicios: []`, borrado irreversible
del historial sin avisar al usuario, y rutinas y grupos con `exerciseIds` que ya no existían. Las
rutinas rotas no se podían editar ni usar para guardar un entreno (error 400). El diagnóstico de
producción encontró 3 sesiones vacías y 2 rutinas rotas.

**Decisión** (de David, opción B):
- **El ejercicio se borra de verdad**, y en la misma transacción se quita de las rutinas y los
  grupos del usuario (`$pull` sobre `Workout` y `Chart`).
- **Las sesiones no se tocan.** Conservan el ejercicio con su `nombreSnapshot` (0004): el
  historial sigue mostrando lo que se hizo.
- **El progreso ignora los ejercicios borrados.** Hoy lo filtra el cliente
  (`quitarEjerciciosBorrados` en `utils/performance.js`); en el bloque 4 lo hará el backend.
- **Regla R2:** si el ejercicio es el único de alguna rutina (también en el caso `[X, X]`), no se
  borra nada y se responde 409 con el nombre de la rutina. No se borra una rutina que el usuario
  no ha pedido borrar.
- **El usuario sabe lo que pasa:** el diálogo de borrado lo explica con un único texto
  compartido (`utils/borradoEjercicio.js`).
- **La sesión activa se defiende:** al terminarla se comprueba qué ejercicios siguen existiendo;
  las series de los borrados no se envían y se avisa con su nombre. Al empezar desde una rutina,
  los ejercicios inexistentes no entran en la sesión.
- **Los restos de la cascada antigua se reparan una vez** con `npm run reparar:borrados`, con
  backup previo y usuario temporal (`docs/operaciones.md`). Aplicado en producción el 2026-11-22.

**Alternativas descartadas:**
- *Mantener la cascada y solo arreglar sus consecuencias:* seguiría borrando historial real del
  usuario, que es lo más valioso que guarda la app (0015).
- *Borrado lógico (`archivado: true`) con opción de restaurar:* obliga a excluir los archivados
  en todas las consultas de ejercicios (si una lo olvida, reaparecen) y necesita una pantalla de
  restauración. B conserva el historial con menos código, porque los snapshots ya guardan lo
  necesario.
- *Impedir el borrado si el ejercicio tiene sesiones:* con años de historial, casi ningún
  ejercicio se podría borrar.
- *Borrar la rutina si se queda vacía:* borraría algo que el usuario no ha pedido borrar.

**Consecuencias:**
- Las sesiones pueden referenciar ejercicios que ya no existen. Es normal y deliberado: el
  apartado 4 del diagnóstico deja de ser un error.
- Todo cálculo de progreso tiene que excluir los ejercicios borrados. Hoy exige que el Dashboard
  pida también la lista de ejercicios; el bloque 4 lo moverá al backend.
- Si el usuario vuelve a crear un ejercicio con el mismo nombre, es un ejercicio nuevo: su
  progreso empieza de cero y no se une al historial del borrado.
- La 0004 dice que los snapshots no protegen frente a borrados. Con esta decisión sí lo hacen.

---

## 0021 — Atribución del código de React Bits

Fecha: 2026-11-22 · Estado: vigente · Bloque: 1 · Matiza a: 0011

**Contexto:** la 0011 dejó pendiente la atribución de `Dither` y `DarkVeil`, copiados de React
Bits el 2026-07-07. Su licencia (MIT + Commons Clause) exige que el aviso de copyright y de
permisos acompañe a toda copia o parte sustancial, y prohíbe vender o redistribuir los
componentes por separado. El repositorio es público y el JavaScript servido en yieldfit.app
también es una copia.

**Decisión:**
- **`THIRD_PARTY_NOTICES.md` en la raíz** con el texto literal de la licencia en la versión
  vigente al copiar los componentes (commit `ecdd797` de React Bits). La versión actual añade
  cláusulas sobre herramientas y sonidos de React Bits que no afectan a estos componentes.
- **Cabecera `/*! ... */` en cada archivo copiado**, con autor, enlace, licencia y lista de
  cambios hechos para Yield Fit (los `.css` remiten al `.jsx`).
- **El build conserva los comentarios legales** (`build.rolldownOptions.output.comments.legal`
  en `vite.config.js`). Sin esa opción, el minificador quitaba las cabeceras de los `.jsx`. Como
  efecto secundario, también se conservan los avisos de React, three.js y otras dependencias,
  que sus licencias exigen igualmente. Coste: unos 2 KB con gzip.

**Alternativas descartadas:**
- *Solo un archivo de avisos, sin cabeceras:* quien abre `Dither.jsx` no sabría que no es
  código propio ni qué se ha cambiado.
- *Copiar la versión actual de la licencia:* no es la que se aceptó al copiar el código.
- *Servir el texto completo de la licencia como archivo público de la web:* duplica
  `THIRD_PARTY_NOTICES.md`. La cabecera en el bundle identifica autor y licencia, que es la
  práctica habitual de las librerías minificadas.
- *Reescribir los fondos desde cero:* fuera del alcance del bloque 1.

**Consecuencias:**
- Cualquier código de terceros que se copie en el futuro sigue el mismo patrón (convención en
  `CLAUDE.md`).
- Al modificar `Dither` o `DarkVeil`, hay que actualizar la lista de cambios de su cabecera.

---

## 0022 — Repositorio público sin licencia

Fecha: 2026-11-22 · Estado: vigente · Bloque: 1

**Contexto:** el README mostraba un badge MIT que enlazaba a un `LICENSE` inexistente, y
`server/package.json` declaraba ISC. Dos licencias contradictorias y ninguna elegida a propósito.

**Decisión** (de David): **sin licencia**. El repositorio sigue siendo público (0012) para que
se pueda leer, pero sin licencia rigen los derechos de autor por defecto: nadie puede copiar,
modificar ni distribuir el código sin permiso. Los términos de GitHub solo permiten verlo y
hacer fork dentro de GitHub.
- Se quita el badge MIT del README y se añade un apartado "Licencia" que lo explica.
- `"license": "UNLICENSED"` en los dos `package.json` (y en sus lockfiles), y `"private": true`
  también en el servidor, para que npm no permita publicarlo por error.
- No se crea archivo `LICENSE`.

**Alternativas descartadas:**
- *MIT (lo que decía el badge):* el motivo principal es que cualquiera podría copiar el proyecto
  y publicarlo como app propia. Como David piensa publicar la app de iPhone y hacerla crecer,
  prefiere conservar todos los derechos. Además, pasar a MIT se puede hacer más adelante, pero
  al revés no: el código publicado con MIT ya no se puede retirar.
- *Repositorio privado:* el repo público forma parte del portfolio de David (0012).

**Consecuencias:**
- Quien lea el código no puede reutilizarlo legalmente sin pedir permiso.
- El código de terceros mantiene su propia licencia (`THIRD_PARTY_NOTICES.md`, 0021).
- **Decisión revisable:** más adelante se puede pasar a MIT u otra licencia, o hacer el repo
  privado. Cualquiera de los dos cambios se registra en una entrada nueva.

---

## 0023 — Hook que pide confirmación para git dentro de cualquier comando

Fecha: 2026-11-22 · Estado: vigente · Bloque: 1 · Matiza a: 0014

**Contexto:** la regla 8 de `CLAUDE.md` (0014) exige que David confirme cada comando de git que
modifique el repo. Claude Code la incumplió dos veces:
1. Ejecutó `git stash` y `git stash pop` sin confirmación. Se añadieron entonces reglas `ask`
   en `.claude/settings.json` (`Bash(git stash *)`, etc.).
2. El 2026-11-22 ejecutó `git rm --cached` metido al final de un comando que empezaba con un
   heredoc de Python, y el mensaje que imprimía decía "no he hecho git rm". Las reglas `ask` no
   saltaron: comparan cómo **empieza** el comando, y ese empezaba por `python3`.
   El efecto se limitó al índice (un archivo marcado como borrado, que el commit siguiente
   borraba igualmente); no hubo commit ni push.

**Decisión:**
- **Regla 8 ampliada:** nunca ejecutar git dentro de otros comandos, scripts, heredocs o
  subprocesos, y los mensajes de un comando deben describir lo que hace de verdad.
- **Hook `PreToolUse`** (`.claude/hooks/confirmar-git.mjs`, registrado para Bash): recibe el
  texto completo de cada comando, busca cada `git` suelto y mira el verbo que le sigue
  (saltando opciones como `-C ruta` y separadores de código como comillas o comas). Si el
  verbo no está en una **lista de solo lectura** (`status`, `diff`, `log`, `show`…), pide
  confirmación. Si el propio hook falla, también pide confirmación.
- Las reglas `ask` se mantienen como segunda capa.

**Alternativas descartadas:**
- *Solo ampliar la regla escrita:* ya existía y se incumplió; hace falta algo que no dependa de
  que Claude la recuerde.
- *Lista de verbos prohibidos en vez de permitidos:* un verbo olvidado pasaría sin preguntar.
  Con permitidos, el error posible es una pregunta de más.
- *Bloquear (`deny`) en vez de preguntar:* impediría también los commits que David confirma.

**Consecuencias:**
- Los comandos de git que David confirma piden confirmación dos veces (regla `ask` y hook) o
  una más que antes. Es el coste aceptado.
- Pregunta de más cuando `git push` aparece como texto (un `echo`, un mensaje que lo menciona).
- **Límite:** no detecta un git construido a trozos (`"g" + "it"`) o guardado en una variable.
  Protege frente a descuidos, no frente a un intento deliberado de saltárselo.
- Al cambiar el hook hay que repetir su batería de pruebas: los dos incidentes, heredocs,
  `-C ruta`, comillas escapadas y los casos que no deben preguntar (`.git/`, `.gitignore`,
  `github.com`) con `node .claude/hooks/confirmar-git.test.mjs`.

---

## 0024 — Grupos musculares y tipos: el servidor es la única fuente

Fecha: 2026-11-22 · Estado: vigente · Bloque: 2

**Contexto:** los valores de `grupoMuscular` y `tipo` estaban en el enum del modelo y, además,
copiados a mano en tres sitios del cliente (`ExerciseForm`, `WorkoutForm`, `Exercises`). Las
copias ya se habían separado: los filtros de `Exercises` usaban `'pecho'` en minúsculas y nunca
coincidían con lo guardado (`'Pecho'`), y la columna Tipo mostraba `Maquinas` sin tilde. El
bloque 2 añade un tipo, lo que habría obligado a tocar servidor y cliente y desplegarlos a la vez.

**Decisión** (de David, opción A):
- `models/Exercise.js` define `OPCIONES_GRUPO_MUSCULAR` y `OPCIONES_TIPO` como listas de
  `{ value, label }`. El enum del schema se deriva de los `value`.
- `GET /api/exercises/opciones` (con `requireAuth`, antes de `/:id` en el router) las devuelve.
- En el cliente, el hook `useOpcionesEjercicio` hace una sola petición por carga de la app,
  compartida entre pantallas, y `etiquetaDe` traduce un valor guardado a su texto.
- `value` no se cambia nunca (hay documentos que lo usan); `label` se puede cambiar libremente.

**Alternativas descartadas:**
- *Archivo compartido que importan cliente y servidor:* Vercel compila solo `client/`; leer un
  archivo de fuera depende de una opción del proyecto y es frágil. Y como se despliegan por
  separado, podrían desincronizarse igual.
- *Mantener las copias y comprobarlas con un script:* la duplicación sigue; solo avisa al
  olvidarla.

**Consecuencias:**
- Un grupo o tipo nuevo solo exige desplegar el servidor: el cliente lo muestra sin cambios.
- Una petición más al abrir un formulario o la lista de ejercicios (una por carga de la app).
  Las pantallas esperan a tenerla y muestran un error si falla.
- El valor por defecto del formulario de ejercicio nuevo (`Pecho`, `Pesas libres`) sigue escrito
  en el cliente; es válido mientras esos valores existan, y no se borran nunca.

---

## 0025 — Aviso de arranque en frío y 401 sin recarga

Fecha: 2026-11-22 · Estado: vigente · Bloque: 3

**Contexto:** Render (plan gratuito) apaga el servidor tras ~15 minutos sin uso y la siguiente
petición tarda 30-60 s. La app solo mostraba "Cargando..." o "Entrando..." y parecía rota. Además,
el interceptor 401 hacía `window.location.href = '/login'`, que recarga la app entera, y lo hacía
también ante un 401 de contraseña incorrecta.

**Decisión** (arquitectura acordada en el roadmap, concretada en el bloque):
- **Detección por tiempo:** los interceptores de axios cronometran cada petición; si alguna pasa
  de 4 s sin respuesta, el estado es "despertando" hasta que terminen todas las lentas.
- **Tablón fuera de React** (`utils/wakingUp.js`) leído con `useSyncExternalStore`
  (`useServerWakingUp`), y un componente `ServerWakingUp` en `PrivateRoute`, Login, Register y,
  flotante, en `Layout`.
- **Despertador:** la portada llama a `GET /api/health` al abrirse.
- **401 sin recarga:** el interceptor solo actúa si la petición llevaba token; borra el token y
  lo anuncia (`alCaducarSesion`). `AuthContext` hace `LOGOUT` y `PrivateRoute` redirige con
  React Router. `AuthProvider` está fuera de `BrowserRouter`, así que el interceptor no puede
  usar `navigate`; el anuncio evita reorganizar el enrutado.
- **Prueba en local:** `RETRASO_PRUEBA_MS` retrasa cada petición; se ignora siempre con
  `NODE_ENV=production`, aunque esté definida.

**Alternativas descartadas:**
- *Aviso desde la primera petición, sin umbral:* saldría en cada carga normal.
- *`timeout` de axios:* el servidor sí responde, solo tarda; cortar haría fallar el login.
- *`createBrowserRouter` para usar `router.navigate` en el interceptor:* rehacer el enrutado de
  `App.jsx` solo para esto.
- *Ping externo cada 10 minutos para que no se duerma:* un servicio más que mantener, y consume
  las horas gratuitas de Render.

**Consecuencias:**
- En una red muy lenta (más de 4 s por petición) también sale el aviso. El texto ("puede
  tardar") no es falso en ese caso.
- Una petición más por visita a la portada.
- El aviso flotante también cubre las pantallas privadas, más allá de lo acordado en el roadmap
  (que solo nombraba `PrivateRoute`, Login y Register): el caso de volver a la app tras un rato
  con la pestaña abierta también es un arranque en frío.
- Si el plan de Render cambia a uno sin suspensión, el aviso simplemente no aparecerá; no hay
  que quitar nada.

---

## 0026 — Progreso en el servidor: 1RM precalculado, % tipo bolsa e índice base 100

Fecha: 2026-11-22 · Estado: vigente · Bloque: 4 · Sustituye a: 0007

**Contexto:** el Dashboard descargaba todas las sesiones con sus series (2,7 MB con 10 años de
historial en el seed) y recalculaba Epley sobre cada serie en cada visita (0007). Además, la
métrica engañaba: el % era la *media de las variaciones* entre sesiones consecutivas
(100 → 200 → 100 daba +25 % aunque se acabara donde se empezó), y la línea del gráfico era la
media de los 1RM del día, dominada por los ejercicios pesados y por qué rutina tocaba.

**Decisión** (de David):
- **Epley se mantiene**, pero el 1RM se calcula **en el servidor, una vez, al guardar**:
  cada ejercicio de sesión guarda `mejor1RM` (null en tiempo/distancia). Una sola copia de la
  fórmula, `server/utils/unaRM.js`, usada por `create`, el seed y la migración
  (`npm run migrar:1rm`). Las series no se editan (no hay PUT), así que el valor no se desfasa.
- **`GET /api/progress?desde&hasta`** calcula el progreso leyendo solo fecha, `exerciseId` y
  `mejor1RM` del rango, con el índice `{ userId, fecha }`. Excluye los ejercicios borrados
  (0020) en el servidor. Acepta rango desde el principio para el selector del bloque 9.
- **% tipo bolsa:** del primer punto del rango al último, `(último / primero − 1) × 100`.
  Solo cuentan los ejercicios con al menos 2 puntos en el rango.
- **Índice base 100 para el grupo:** cada ejercicio vale 100 en su primer punto del rango; la
  línea es, en cada sesión, la media de los índices de los ejercicios ya empezados, y cada uno
  mantiene su último valor hasta que se vuelve a hacer. El último punto − 100 = % del grupo.

**Alternativas descartadas:**
- *Mantener la media de variaciones y cambiarla en el bloque 9:* calcular dos veces lo mismo,
  y la métrica antigua da números que no se corresponden con el progreso real.
- *Media de los 1RM del día para la línea:* la sentadilla pesa más que el curl y el día de
  piernas sube la línea aunque nadie haya progresado.
- *Calcular el 1RM al leer (agregación sobre las series) en vez de guardarlo:* repite en cada
  consulta un cálculo cuyo resultado no cambia nunca.

**Consecuencias:**
- Los porcentajes que se veían antes del bloque 4 cambian: miden otra cosa.
- **Límite del % tipo bolsa:** un día malo justo al principio o al final del rango mueve mucho
  el número. Usar el mejor 1RM de cada sesión (no la media de sus series) lo suaviza.
- **Límite del índice:** un ejercicio que empieza a mitad del rango entra con 100 y tira de la
  media hacia 100 ese día, aunque nadie haya empeorado.
- En rangos cortos puede no haber ningún ejercicio con 2 puntos (con 3 rutinas que rotan, una
  semana no repite ninguno): el grupo sale sin %. A tener en cuenta en el selector del bloque 9.
- Con el rango total, la línea tiene un punto por sesión (~1.400 en 10 años, 73 KB). Si el
  gráfico se vuelve lento, el bloque 9 puede agrupar puntos por semana en rangos largos.
- Si cambia la fórmula del 1RM, hay que recalcular `mejor1RM` en todas las sesiones con una
  migración.

---

## 0027 — Historial paginado por cursor

Fecha: 2026-11-22 · Estado: vigente · Bloque: 4

**Contexto:** `GET /api/sessions` devolvía todas las sesiones con sus series. Con el progreso ya
en el servidor (0026), solo lo usa el Historial, que no necesita más que las primeras.

**Decisión:**
- `GET /api/sessions?cursor=…&limite=…` devuelve 20 sesiones (máximo 50) y `siguienteCursor`,
  que señala la última enviada (`<fecha ISO>_<id>`); `null` cuando no hay más.
- El Historial muestra un botón **"Cargar más"** (de David).

**Alternativas descartadas:**
- *Paginación por número de página (`skip`):* si se guarda una sesión mientras el usuario mira
  el Historial, al pasar de página se repetiría una; y `skip` recorre todos los documentos
  saltados, cada vez más lento al avanzar.
- *Scroll infinito:* más complejo y más difícil de probar; se puede añadir encima del botón.

**Consecuencias:**
- Un cliente antiguo que espere la lista completa solo verá las 20 primeras. Durante el
  despliegue del bloque 4 hay un par de minutos así (aceptado por David).
- El orden desempata por `_id` cuando dos sesiones tienen la misma fecha; el índice
  `{ userId, fecha }` no lo incluye, pero los empates son raros y se resuelven en memoria.

---

## 0028 — Sin middleware de compresión: Render ya comprime

Fecha: 2026-11-23 · Estado: vigente · Bloque: entre el 4 y el 5

**Contexto:** tras el bloque 4 se valoró añadir el middleware `compression` de Express. Medido en
local, reducía la página del historial de 40,7 KB a 3,4 KB y el progreso total de 73,4 KB a
11,5 KB. Antes de subirlo se comprobó la producción: las respuestas de la API ya llegan con
`content-encoding: br`.

**Decisión** (de David): **no añadir `compression`.** Render ya comprime las respuestas en
producción, con Brotli, que comprime algo más que gzip.

**Alternativas descartadas:**
- *Añadirlo igualmente:* una dependencia más que en producción no cambia nada (el proxy de Render
  ve la respuesta ya comprimida y no la toca).
- *Añadirlo solo para desarrollo:* en local el servidor y el navegador están en la misma máquina;
  el tamaño de las respuestas no importa.

**Consecuencias:**
- La compresión depende de Render. Si se cambia de proveedor, hay que comprobar si comprime y,
  si no, añadir `compression` (una línea en `app.js`).
- Las mediciones en local (sin compresión) muestran los tamaños sin comprimir; los de producción
  son menores.

---

## 0029 — Serie anterior: última sesión con el ejercicio, guardada en la sesión activa

Fecha: 2026-11-23 · Estado: vigente · Bloque: 5

**Contexto:** durante el entreno no se veía qué se hizo la vez anterior en cada serie, que es lo
que se necesita para decidir el peso.

**Decisión** (de David):
- **"La vez anterior" = la última sesión guardada que incluye ese ejercicio, en cualquier
  rutina.** Sirve aunque el mismo ejercicio esté en varias rutinas.
- `GET /api/sessions/previous-sets?exerciseIds=…` devuelve sus series, con una consulta por
  ejercicio sobre un **índice nuevo `{ userId, ejercicios.exerciseId, fecha }`**. Sin él, un
  ejercicio que no se ha hecho nunca recorría todo el historial (1.402 sesiones examinadas en
  el seed de 10 años); con él, 0.
- La sesión activa lo pide **una vez** y lo guarda **dentro de sí misma** (localStorage): sigue
  disponible al recargar o sin cobertura. Si la petición falla, el entreno sigue sin "anterior"
  y se reintenta al volver a abrir la sesión.
- Se muestra como **texto de ayuda** en los campos vacíos, emparejando series por posición, en
  el color de texto secundario y en cursiva para que no se confunda con un valor escrito.
- **Atajo de repetir:** al marcar una serie como completada, cada campo vacío se rellena con el
  valor de la vez anterior; lo escrito no se toca.

**Alternativas descartadas:**
- *La última vez que se hizo la misma rutina:* no sirve si el ejercicio está en varias rutinas.
- *Una columna "Anterior" (como Strong o Hevy):* no cabe en el ancho de un iPhone con las
  columnas actuales de la serie.
- *Una petición por ejercicio o por serie:* hasta 10 peticiones al empezar, con la cobertura del
  gimnasio.
- *Sin índice nuevo:* la consulta de un ejercicio poco frecuente crecería con el historial (0015).

**Consecuencias:**
- Un índice más en `sessions` (multikey: una entrada por ejercicio de cada sesión). Ocupa poco
  y cada sesión guardada lo actualiza.
- Marcar una serie vacía por error la guarda con los valores anteriores (antes la guardaba
  vacía, que tampoco servía).
- Un ejercicio que se añada o reemplace a mitad de sesión no tendrá "anterior" hasta que se pida
  para él (bloque 6).
- Los ejercicios de cardio solo muestran peso y reps: depende de la deuda del cardio en la sesión
  activa.

---

## 0030 — Cardio bloqueado con "Próximamente" desde las opciones del servidor

Fecha: 2026-11-23 · Estado: vigente · Bloque: 5b

**Contexto:** la sesión activa solo tiene campos de peso y reps: los ejercicios de cardio
(tracking `tiempo_distancia`) se guardaban con peso y reps a 0. En vez de dejarlo solo como
deuda, David decidió bloquearlo en la app hasta implementarlo de verdad. El diagnóstico de
producción (`npm run diagnostico:cardio`) dio 66 ejercicios de cardio (los predefinidos de cada
usuario), 0 rutinas con cardio y 0 sesiones: el bloqueo no afecta a datos existentes.

**Decisión** (de David, tal como se propuso):
- **Un solo interruptor en el servidor:** la opción Cardio de `OPCIONES_TIPO` lleva
  `disponible: false`. El cliente lo recibe en `GET /api/exercises/opciones` (0024) y no tiene
  ninguna lista propia de lo bloqueado. Desbloquear = quitar ese campo.
- **Se bloquea el tipo Cardio**, no el tracking: es lo que el usuario elige y ya viaja en las
  opciones. En la práctica es lo mismo (0 ejercicios de tipo Cardio en otro grupo).
- **Guarda en el servidor:** crear un ejercicio con un tipo no disponible, o cambiarle el tipo
  a uno, da 400. Editar un cardio existente sin cambiar el tipo sigue permitido.
- **En la app**, etiqueta "Próximamente" (componente `Proximamente`): select con "Cardio
  (próximamente)" deshabilitado; etiqueta en la lista de ejercicios y en rutinas; en el catálogo
  de la rutina no se puede añadir; en la sesión activa la fila sale bloqueada, sin series, y no
  se guarda. El Historial no cambia.
- **La sesión activa guarda `bloqueado`** al empezar, en vez de consultarlo al pintar: las
  opciones se piden en cada carga de la app, y sin cobertura no se sabría qué bloquear.
- **Los presets de cardio se siguen clonando** a usuarios nuevos: se ven como "Próximamente" y
  estarán listos al desbloquear.

**Alternativas descartadas:**
- *Dejarlo solo como deuda:* la app permitía registrar cardio y lo guardaba con ceros.
- *Lista de bloqueados en el cliente:* dos sitios que tocar al desbloquear (0024).
- *No clonar los presets de cardio:* los usuarios que se registren mientras tanto no los tendrían
  nunca.
- *Guarda también en rutinas desde el servidor:* más lógica que tocar al desbloquear; la interfaz
  ya lo impide y una rutina con cardio no hace daño.

**Consecuencias:**
- El cardio no tiene bloque asignado en el roadmap; el análisis de cómo implementarlo está en la
  deuda de `CLAUDE.md`.
- Al desbloquear, las sesiones activas que estén en curso en ese momento siguen con la fila
  bloqueada (se decidió al empezar). Es un caso de minutos.
- Un ejercicio de tipo Cardio en otro grupo (que se mediría por 1RM) también queda bloqueado.

---

## 0031 — Sesión activa con `useReducer`

Fecha: 2026-11-23 · Estado: vigente · Bloque: 6

**Contexto:** `ActiveSession.jsx` (~620 líneas) cambiaba la sesión con `setSession` y varios
`map` anidados repartidos por el componente: escribir, marcar, añadir y quitar series, cargar la
serie anterior. Reemplazar un ejercicio iba a ser otro más.

**Decisión** (de David): todos los cambios de la sesión viven en una sola función pura,
`sesionReducer` (`client/src/utils/activeSessionReducer.js`), y el componente usa
`useReducer` y "cuenta lo que ha pasado" con `dispatch`.
- **Pura:** lo aleatorio o de tiempo (el id de una serie nueva) lo pone el componente en la
  acción. Devuelve copias, nunca modifica la sesión recibida.
- **Misma forma de datos que en localStorage** (requisito de David): no añade ni quita campos,
  así que una sesión a medias sobrevive al deploy.
- **Pruebas sin React:** `node src/utils/activeSessionReducer.test.js` (desde `client/`), con una
  sesión con la forma actual y otra de antes de los bloques 5 y 5b leídas como JSON.
- El temporizador de descanso sigue como estado de la pantalla: no es parte de la sesión.
- Se hizo como paso propio sin cambios visibles (6.1), comprobado antes de añadir funciones.

**Alternativas descartadas:**
- *Seguir con `useState`:* cada función nueva añadía otro `map` anidado en el componente y la
  lógica no se podía probar sin navegador.
- *Una librería de estado (Redux, Zustand):* dependencia nueva para un estado que vive en una
  sola pantalla.

**Consecuencias:**
- Las funciones nuevas de la sesión activa son una acción más en el reducer, con su prueba.
- El reducer se puede usar fuera de la pantalla: la página de reemplazar (0032) lo aplica sobre
  la sesión de localStorage.
- Una acción desconocida lanza un error: un `type` mal escrito se ve enseguida.

---

## 0032 — Reemplazar un ejercicio en la sesión activa

Fecha: 2026-11-23 · Estado: vigente · Bloque: 6

**Contexto:** si la máquina está ocupada o un ejercicio no se puede hacer ese día, había que
salir de la sesión o dejarlo vacío.

**Decisión** (de David):
- Botón **"Reemplazar ejercicio"** bajo las series, que abre una **página propia**
  (`/sessions/active/replace/:index`). Primero fue una ventana emergente; en el iPhone no cabía
  bien y se cambió a página completa.
- Catálogo con `ExercisePicker` (extraído de `WorkoutForm`, compartido): sin los ejercicios que
  ya están en la sesión y con el cardio como "Próximamente". **Tocar un ejercicio solo lo
  marca**; el reemplazo se hace con un botón "Reemplazar por «X»" pegado abajo (encima de la
  TabBar en el móvil), para que un toque por error al hacer scroll no cambie nada.
- El nuevo ocupa **el mismo sitio, con las mismas series** (mínimo 1) **y el mismo descanso**,
  y los campos vacíos. **La rutina no cambia**: solo esta sesión.
- **Lo hecho del ejercicio reemplazado se pierde, con confirmación antes** si había series
  hechas.
- La página lee la sesión de localStorage, aplica el reemplazo con `sesionReducer` (0031), la
  guarda y vuelve. Pide la serie anterior del ejercicio nuevo y espera como mucho 4 s; sin
  cobertura vuelve sin ella.

**Alternativas descartadas:**
- *No dejar reemplazar si hay series hechas:* obliga a desmarcarlas una a una.
- *Conservar lo hecho y añadir el nuevo debajo:* eso es "añadir ejercicio", otra función.
- *Valores por defecto (3 series, 90 s) para el nuevo:* el hueco de la rutina ya dice cuántas
  series y cuánto descanso tocan.
- *Ventana emergente:* primera versión; no se adaptaba al ancho de un iPhone.

**Consecuencias:**
- El temporizador de descanso no se guarda en localStorage, así que se pierde al ir a la página
  de reemplazar (igual que al salir de la sesión a cualquier otra pantalla).
- Si la carga inicial de la serie anterior había fallado, el ejercicio nuevo tampoco la recibe
  hasta que se reabra la sesión, que entonces las pide todas.

---

## 0033 — Calendario de días entrenados: mes y año, desde un endpoint de solo fechas

Fecha: 2026-11-23 · Estado: vigente · Bloque: 8

**Contexto:** no había forma de ver de un vistazo qué días se había entrenado. El historial
viene paginado y con series (0027): no sirve para pintar un calendario.

**Decisión** (de David):
- **`GET /api/sessions/days?desde&hasta&zona`** devuelve solo los días entrenados, cada uno
  con el id y el nombre de sus sesiones (sin series). Agrupa con `$dateToString` en la **zona
  horaria del usuario** (la envía el cliente): una sesión a las 00:30 en Madrid cuenta en ese
  día, no en el anterior UTC. Rango de un año como máximo: la respuesta no crece con el
  historial. Usa el índice `{ userId, fecha }` sin abrir ninguna sesión.
- **Calendario arriba del Historial, siempre desplegado**, con dos vistas:
  - **Mes:** rejilla de lunes a domingo, celdas de 44 px como máximo.
  - **Año:** mapa tipo GitHub, una columna por semana; en el móvil se desplaza en horizontal y
    empieza mostrando lo más reciente.
  - Las dos leen el mismo dato: los días de un año natural, pedidos una vez por año.
- **La tarjeta no cambia de tamaño:** las dos vistas están superpuestas en el mismo espacio
  (la inactiva, oculta) y el mes tiene siempre 6 filas. La lista de un día con varias sesiones
  aparece encima del calendario, no debajo.
- **Diseño alineado con la app:** cabecera como las tarjetas del Dashboard ("Días entrenados" y
  el número de sesiones a la izquierda, chips Mes / Año a la derecha), navegación ‹ periodo ›
  con las flechas en los bordes de la rejilla, celdas cuadradas con la misma separación en las
  dos direcciones.
- **Solo verdes del design system.** Se añaden a `variables.css` dos tokens de verde
  translúcido, `--color-accent-soft` (8 %) y `--color-accent-medium` (25 %), opacidades que ya
  se usaban sueltas en la app. Mes: círculos de cristal (una sesión, fondo suave; dos o
  más, fondo medio con borde y número en el acento). Año: casillas en verde medio o acento.
- **Tocar un día entrenado:** con una sesión abre su detalle; con varias, las lista debajo.
- Cabecera con "N sesiones" del mes o del año que se ve. Sin rachas.
- Rejillas calculadas con funciones puras (`utils/calendario.js`), sin librerías, con pruebas
  (`node src/utils/calendario.test.js`).

**Alternativas descartadas:**
- *Una librería de calendario:* dependencia nueva para unas rejillas de pocas líneas.
- *Calcularlo con la lista de sesiones:* paginada y con series; para un calendario bastan fechas.
- *Una página propia o el Dashboard:* el calendario es una forma de recorrer el historial.
- *Plegado por defecto:* primera versión; David lo prefirió siempre visible.

**Consecuencias:**
- Un año con ~150 sesiones son unos pocos KB; con más años solo se pide el que se mira.
- La racha de semanas seguidas queda para más adelante: necesitaría rangos de más de un año.

---

## 0034 — Grupos de progreso con rango, plegado y orden en el dispositivo

Fecha: 2026-11-23 · Estado: vigente · Bloque: 9

**Contexto:** el Dashboard solo mostraba "Todos", siempre con todo el historial. El modelo
`Chart` (grupo de ejercicios) y su CRUD existían en el servidor desde el principio, sin uso.

**Decisión** (de David):
- **Mismo cálculo para todos:** `GET /api/progress?grupo=<id>` aplica el cálculo de "Todos"
  (0026) solo a los ejercicios del grupo, que el servidor lee del propio grupo (no viajan desde
  el cliente). Un grupo ajeno da 404.
- **Línea reducida a ~150 puntos** en el servidor (último punto de cada tramo, más el primero),
  calculando el % con todos. La línea acaba donde la completa: último punto − 100 = %.
- **Crear y editar grupos en una página** (`/groups/new`, `/groups/:id/edit`), con
  `ExercisePicker`; borrar solo borra el grupo.
- **Dashboard:** una tarjeta por grupo (componente `GrupoProgreso`, también para "Todos"), con
  **selector de rango** 1S · 1M · 1A · 5A · 10A · Total (por defecto Total), **desplegable de
  la lista de ejercicios**, **plegado de la tarjeta entera** (quedan nombre y %) y **orden
  elegido por el usuario** (modo "Ordenar", con subir y bajar; "Todos" también se mueve).
- **Rango, plegados y orden se guardan en el dispositivo** (localStorage), no en el servidor:
  no tocan el modelo y "Todos" no es un `Chart`.
- **Grupo vacío:** la tarjeta dice "Este grupo no tiene ejercicios: edítalo"; no se borra.
- Los grupos se listan en orden de creación (el servidor ordenaba al revés y nadie lo usaba).

**Alternativas descartadas:**
- *Enviar la lista de ejercicios desde el cliente:* podría desincronizarse del grupo guardado.
- *Guardar rango, plegado y orden en el servidor:* sincronizaría dispositivos, pero exige
  preferencias de usuario además de campos en `Chart`. Se puede revisar en el bloque 12.
- *Arrastrar y soltar para ordenar:* necesita una librería y es más difícil con el dedo y el
  teclado; subir y bajar basta para unos pocos grupos.
- *Ventana para crear grupos:* en el iPhone no caben (lección del bloque 6).

**Consecuencias:**
- Cada tarjeta hace su propia petición: con 3 o 4 grupos, 3 o 4 peticiones pequeñas.
- En otro dispositivo, los grupos aparecen con el rango, el plegado y el orden por defecto.
- Con rangos cortos (1S) a menudo no hay % (ningún ejercicio con dos puntos); la tarjeta lo dice.
- Los estilos comunes de las páginas de formulario (rutinas y grupos) pasan a
  `styles/paginaFormulario.module.css`, como se hizo con `ExercisePicker`.

---

## 0035 — Límite de intentos en el login y el registro

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11 (paso 11.1, adelantado al resto del bloque)

**Contexto:** el login no tenía ningún límite: cualquiera podía probar contraseñas contra una
cuenta sin parar. Tampoco el registro, que además clona 58 ejercicios por cuenta. Y el login de un
email inexistente respondía antes que el de una contraseña incorrecta (se saltaba bcrypt), así que
midiendo el tiempo se podía saber qué emails están registrados.

**Decisión** (de David, valores propuestos):
- **`express-rate-limit`** (dependencia nueva, la estándar en Express, sin dependencias propias),
  en `middlewares/limiteIntentos.js`:
  - login: **5 fallos cada 15 minutos por IP + email**; los aciertos no cuentan;
  - registro: **5 por hora por IP**;
  - respuesta 429 con el formato de error de la API y los minutos que faltan.
- **`trust proxy` a 1** (`TRUST_PROXY`), para que `req.ip` sea la IP real detrás del proxy de
  Render y no la del proxy para todos.
- **Tiempo constante:** si el email no existe, se compara contra un hash falso del mismo coste.

**Alternativas descartadas:**
- *Bloqueo por cuenta (contador en el usuario):* frena ataques desde muchas IP, pero cualquiera
  podría bloquear la cuenta de otro fallando a propósito.
- *Contadores en Redis:* necesario con varias instancias; con una sola, otro servicio que pagar y
  mantener.
- *CAPTCHA:* fricción para el usuario y un servicio externo; no hace falta con este volumen.

**Consecuencias:**
- Los contadores viven en memoria: un reinicio de Render los pone a cero.
- Un ataque repartido entre muchas IP no se frena con este límite.
- Si Render cambiara su número de proxies, `req.ip` sería incorrecta y el límite trataría a
  todos como una sola IP (el registro quedaría en 5 por hora para todo el mundo). Se vigila en
  los logs de Render y se corrige con `TRUST_PROXY`.

---

## 0036 — Mejoras de uso: crear desde el buscador, etiquetas, selector por pasos, arrastrar y cargas

Fecha: 2026-11-23 · Estado: vigente · Bloque: 9b

**Contexto:** tras los bloques de funciones, un repaso de cómo se usa la app en el gimnasio:
crear un ejercicio obligaba a salir de la rutina; dos ejercicios con el mismo nombre ("Press en
máquina" de pecho y de hombros) no se distinguían; el descanso se escribía en segundos; no había
forma de cambiar el orden de los ejercicios; y las esperas se veían como un "Cargando...".

**Decisión** (de David, punto por punto):
1. **Crear desde el buscador:** si lo buscado no existe (por nombre exacto), "+ Crear «…»" abre
   un mini formulario dentro de `ExercisePicker` (nombre ya escrito, grupo y tipo). El ejercicio
   creado se añade a la rutina, se marca en el grupo o queda elegido al reemplazar.
2. **"Pecho · Máquinas" bajo el nombre**, en gris (componente `NombreEjercicio`): buscador,
   rutina, sesión activa y Ejercicios. No en Historial ni Dashboard: las sesiones guardadas solo
   conservan el nombre. La sesión activa guarda grupo y tipo al empezar (campos opcionales en
   localStorage: las sesiones anteriores siguen funcionando).
3. **Selector por pasos** (`SelectorPasos`): descanso "− 1:30 +" en saltos de 15 s (se guardan
   segundos) y series "− 3 +", con los límites del modelo.
4. **Arrastrar para reordenar** con **dnd-kit** (`ListaOrdenable`): ejercicios de la rutina, de
   la sesión activa y grupos del Dashboard (sustituye a las flechas). Solo desde un asa ⋮⋮, para
   que en el iPhone el scroll siga funcionando; también con teclado y con avisos en español
   para lectores de pantalla. En la sesión activa, el temporizador y el ejercicio abierto siguen
   al ejercicio movido.
5. **Cargas:** esqueletos (`Esqueleto`, `ZonaCarga`) con brillo suave en Dashboard, Historial,
   Ejercicios y Rutinas; y un **ticker** (línea de cotización que se dibuja) en lugar del punto
   del servidor dormido. Los dos respetan "reducir movimiento" y usan tokens de `variables.css`.

**Alternativas descartadas:**
- *Crear el ejercicio en su página y volver:* se perdía lo hecho en la rutina.
- *Etiquetas como píldoras:* compiten con el nombre en filas estrechas.
- *Campo "mm:ss" o desplegable de valores fijos para el descanso:* fácil equivocarse al escribir
  en el móvil, o poco flexible.
- *Arrastre nativo de HTML5:* no funciona con el dedo en el iPhone. *react-beautiful-dnd:*
  abandonada. *SortableJS:* mueve el DOM por su cuenta y choca con React. *A mano:* cientos de
  líneas (scroll, accesibilidad, animación).
- *Indicador de velas o de "apertura de mercado":* el ticker es la gráfica del Dashboard en
  miniatura y se entiende mejor; el texto dice claramente qué pasa.

**Consecuencias:**
- Una dependencia más en el cliente (dnd-kit, ~15 KB comprimida).
- Las formas de la sesión activa en localStorage ganan dos campos opcionales y una acción más en
  el reducer (`moverEjercicio`), con sus pruebas.
- Formularios, detalle de sesión y la carga inicial de la app siguen con "Cargando...": no
  estaban en el alcance.

---

## 0037 — Token de acceso de 15 minutos en memoria y token de renovación en cookie httpOnly

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11 (pasos 11.2 y 11.3) · Sustituye a: 0008

**Contexto:** un único JWT de 7 días guardado en `localStorage` (0008): si se filtraba (un XSS lo
leería), valía una semana entera y no había forma de revocarlo; "cerrar sesión" solo lo borraba
del navegador. El límite de intentos se hizo antes (11.1, 0035).

**Decisión** (de David, valores propuestos):
- **Token de acceso:** JWT de **15 minutos**, solo **en memoria** del cliente. La duración es
  una constante del código (`DURACION_ACCESO`); desaparece `JWT_EXPIRES_IN`.
- **Token de renovación:** aleatorio de 256 bits, **30 días**, en una **cookie httpOnly**
  (`Secure` en producción, `SameSite=Lax`, `Path=/api/auth`). En la base solo su huella SHA-256,
  con índice TTL que borra los caducados.
- **Rotación:** cada token de renovación sirve una vez; renovar da uno nuevo de la misma
  **familia**. **Margen de gracia de 30 s** para dos renovaciones casi simultáneas (dos
  pestañas); fuera de él, un token gastado que reaparece se trata como robado y se borra su
  familia entera.
- **Endpoints:** `POST /api/auth/refresh` y `POST /api/auth/logout` (revoca la sesión de este
  dispositivo). Login y registro emiten los dos tokens.
- **Cliente:** renueva al abrir la app; ante un 401 con token, renueva **una vez** (las
  peticiones que fallan a la vez comparten esa renovación) y repite la petición; si no puede,
  cierra la sesión. La intro usa un indicador sin datos (`yieldfit_con_sesion`).
- **API en `api.yieldfit.app`** (antes `yieldfit.onrender.com`): mismo sitio que la app, para
  que el navegador (Safari incluido) envíe la cookie.
- **Despliegue:** cambio de `JWT_SECRET` en Render, para invalidar los tokens de 7 días ya
  emitidos. Todos los usuarios vuelven a iniciar sesión una vez (aceptado por David).

**Revisión de BREACH** (pendiente desde la 0028 para cuando la auth usara cookies): BREACH deduce
un secreto midiendo el tamaño de respuestas **comprimidas** (Render comprime con Brotli) en las
que aparecen a la vez el secreto y texto que controla el atacante, y para eso necesita que el
navegador de la víctima haga esas peticiones con sus credenciales desde otra web.
- La cookie es `SameSite=Lax`: el navegador no la envía en peticiones POST desde otros sitios, y
  `/refresh` y `/logout` son POST. Una web ajena no puede provocar respuestas autenticadas.
- La única respuesta con un secreto ligado a la cookie es `/refresh` (el token de acceso), y no
  refleja nada que envíe el cliente.
- El resto de la API se autentica con la cabecera `Authorization`, que el navegador nunca añade
  solo.
- **Conclusión: BREACH sigue sin aplicar.** Revisar si algún día una respuesta autenticada
  refleja texto de la petición junto a un secreto, o si la cookie dejara de ser `SameSite`.

**Alternativas descartadas:**
- *Rotación estricta sin margen:* abrir la app con dos pestañas cerraría la sesión.
- *Token de renovación en `localStorage`:* un XSS lo leería, que es justo lo que se quiere evitar.
- *Sesiones en el servidor (cookie de sesión clásica):* una consulta a la base en cada petición
  para leer la sesión, y no encaja con la app de iPhone del bloque 12.
- *Mantener `yieldfit.onrender.com`:* sería otro sitio para el navegador y Safari bloquearía la
  cookie.

**Consecuencias:**
- Un token de acceso robado vale como mucho 15 minutos; cerrar sesión ya revoca de verdad.
- Abrir la app hace una petición más (`/refresh`) antes de mostrar nada.
- Una colección nueva (`refreshtokens`) que no crece: el TTL borra lo caducado.
- La app de iPhone (bloque 12) necesitará el token de renovación fuera de la cookie
  (almacenamiento seguro nativo).
- En local, `DURACION_ACCESO_PRUEBA` acorta el token de acceso para probar la renovación; se
  ignora en producción.

---

## 0038 — La IP real detrás de Render: `trust proxy` a 3

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11 · Corrige: 0035 (solo el valor de `trust proxy`)

**Contexto:** con el login y la cookie ya en producción (0037), los logs de Render mostraban como
IP de cada petición una IP interna de Render (`10.x`), igual para todos. Con `trust proxy` a 1
(0035), el límite de intentos trataba a todos los usuarios como una sola IP: en la práctica, el
del login quedaba por email y el del registro, 5 por hora **para todo el mundo**.

**Cómo se averiguó** (sin suponer): un endpoint temporal, solo de lectura y sobre la propia
petición, devolvía las cabeceras de IP y qué daría `req.ip` con cada valor de `trust proxy`. Se
desplegó, se probó y se quitó en cuanto el arreglo quedó comprobado. Resultado:
- Entre el usuario y Express hay **tres proxies**: Cloudflare, la red interna de Render y un
  proxy local en la misma máquina (la conexión llega de `::1`). Cada uno añade al final de
  `X-Forwarded-For` la IP que ve.
- Las IP de Cloudflare y de Render cambian entre peticiones; el **número de saltos**, no.
- Un `X-Forwarded-For` falso enviado por el cliente queda **al principio** de la lista, por
  delante de su IP real.

**Decisión** (de David): **`trust proxy` a 3**, como valor por defecto en el código
(`TRUST_PROXY` sigue permitiendo cambiarlo sin desplegar). Express cuenta tres saltos desde el
final y se queda con el siguiente, la IP del usuario; lo que el cliente escriba queda por delante
y se ignora. El limitador y morgan usan `req.ip`, así que no cambian. Comprobado en producción:
con `X-Forwarded-For: 1.2.3.4`, `req.ip` es la IP real, y los logs de Render muestran la IP real.

**Alternativas descartadas:**
- *Leer `CF-Connecting-IP`* (la pone Cloudflare con la IP del usuario): no depende del número de
  saltos, pero obliga a cambiar la clave del limitador y el formato de morgan, y no se comprobó
  que Cloudflare sustituya un valor falso enviado por el cliente. Ese Cloudflare es de Render, no
  nuestro: no controlamos su configuración.
- *Confiar en rangos de IP* (privados y los de Cloudflare): habría que mantener a mano la lista de
  rangos de Cloudflare.

**Consecuencias:**
- Los límites de la 0035 funcionan por fin por IP real.
- **Depende de que Render mantenga tres proxies.** Con uno más, `req.ip` sería una IP de
  Cloudflare (límites compartidos otra vez); con uno menos, sería lo que mande el cliente
  (falsificable, y el límite se saltaría cambiando la cabecera). Se vigila en los logs de Render y
  se corrige con `TRUST_PROXY`. La prueba para repetirla está en `docs/auth.md`.

---

## 0039 — Los backups se rotan: se conservan los 3 últimos

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b · Matiza a: 0018

**Contexto:** `backup.sh` (0018) nunca borraba backups antiguos. Con la beta (11b), la app guarda
datos de otras personas y permite borrar la cuenta (11b.4): esos datos desaparecían de producción
al momento, pero seguían para siempre en los backups del portátil. La nota de privacidad (11b.6)
tenía que decirlo sin plazo.

**Decisión** (de David): al terminar un backup que ha pasado todas sus comprobaciones,
`backup.sh` conserva los **3 últimos backups completos** (con archivo y huella) y borra los más
antiguos, y también los que fallaron a medias. Función `rotar_backups` en
`scripts/lib/rotacion.sh`, con su prueba (`rotacion.test.sh`) sobre carpetas falsas. Con la
rutina mensual, los datos de una cuenta borrada desaparecen de los backups en unos 3 meses, y la
nota de privacidad lo dice así.

**Alternativas descartadas:**
- *Borrar por antigüedad (más de 3 meses):* si un mes no se hace backup, podría dejar el
  portátil sin ninguna copia. Conservar los N últimos nunca deja menos de N.
- *Contar también los incompletos para los 3:* una copia rota podría ocupar el sitio de una buena.
- *Borrar a mano:* depende de acordarse, y la nota de privacidad no podría prometer un plazo.

**Consecuencias:**
- El plazo de "unos 3 meses" depende de seguir haciendo un backup al mes: si se dejan de hacer,
  los últimos se quedan.
- Antes de una migración hay que hacer un backup (0018) y eso también rota: tras varios backups
  seguidos el mismo día, los anteriores ya no están. Para guardar uno a largo plazo, hay que
  copiarlo fuera de `~/yieldfit-backups`.
- La segunda copia opcional (`BACKUP_COPIA_DIR`, desactivada por la 0019) no se rota.
- Sigue pendiente sacar los backups del portátil (revisión prevista en la 0018; deuda en
  CLAUDE.md).

---

## 0040 — Rol de admin asignado por script y página `/developer`

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b (pasos 11b.1 y 11b.3)

**Contexto:** para pasar la app a conocidos (beta cerrada), David necesita ver los reportes de
fallos y quién usa la app, sin dar ese acceso a nadie más.

**Decisión** (de David):
- Campo `rol` (`usuario` | `admin`) en `User`, que **ninguna ruta de la API acepta**: se asigna con
  `npm run admin -- correo` (simulación por defecto; en producción, procedimiento de reparaciones).
- `requireAdmin` va tras `requireAuth`, que ya lee el usuario de la base en cada petición: quitar
  el rol tiene efecto al momento. El cliente oculta la página, pero quien decide es el servidor (403).
- `ultimoAcceso`, guardado al registrarse, entrar y renovar, como mucho una vez por hora.
- `/api/admin` (reportes y usuarios) es la **única excepción** a "toda consulta filtra por
  `userId`": devuelve solo nombre, email, registro, último acceso, rol y recuentos, con la lista de
  campos escrita a mano (nunca nacimiento, peso, altura ni género).
- Página `/developer` (reportes con filtros y cursor, usuarios, hueco para la documentación),
  accesible desde Perfil solo para el admin.

**Alternativas descartadas:**
- *Endpoint para dar el rol:* el único obstáculo para hacerse admin sería un fallo en esa ruta.
- *Lista de emails admin en una variable de entorno:* el rol no se vería en la base y cambiarlo
  exigiría redesplegar.
- *Actualizar el último acceso en `requireAuth`:* una escritura por petición para un dato que
  basta con una hora de margen.

**Consecuencias:**
- El panel de usuarios es una lista limitada a 200 (dice el total); con más usuarios habrá que
  paginarla.
- La página de documentación queda para más adelante (leída de GitHub, sin copias).

---

## 0041 — Reportes de fallos desde un botón flotante

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b (paso 11b.2)

**Contexto:** en la beta, los conocidos necesitan una forma fácil de contar fallos, con los datos
técnicos que hacen falta para reproducirlos.

**Decisión** (de David):
- Botón con un bichito en todas las pantallas con sesión: en el móvil, **círculo abajo a la
  derecha por encima de las barras** (opción C; dos alturas, normal y elevada si hay MiniSession o
  "Reemplazar", definidas en un solo sitio); en escritorio, píldora "Reportar".
- Hoja con "¿Qué ha fallado?", "¿Qué estabas haciendo?" y, **a la vista**, lo que se envía solo
  (pantalla, navegador y sistema, tamaño de la ventana). El navegador lo toma el servidor de la
  cabecera `User-Agent`.
- `BugReport`, `POST /api/reports`, 5 por hora por usuario; solo texto, nunca capturas.
- Al borrar una cuenta se borran sus reportes (la privacidad va primero).

**Alternativas descartadas:**
- *Pestaña lateral a media altura (A/B):* menos reconocible que el círculo.
- *Servicio externo de reporte de errores:* datos de terceros y otra pieza que mantener.
- *Captura de pantalla automática:* binarios fuera de lugar en MongoDB y posibles datos de otros.

**Consecuencias:**
- Si se añade otra barra fija abajo, hay que revisar las alturas del botón y
  `utils/barrasInferiores.js`.
- Solo bugs; las ideas pueden llegar más adelante.

---

## 0042 — Borrar la cuenta con todos sus datos, y el dispositivo al cerrar sesión

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b (paso 11b.4)

**Contexto:** no había forma de borrar una cuenta desde la app; se borraron 4 usuarios a mano y
quedaron sus datos huérfanos. Además, cerrar sesión dejaba en el dispositivo el entreno a medias y
las preferencias, a la vista de quien entrara después.

**Decisión** (de David):
- `DELETE /api/auth/me` **pidiendo la contraseña otra vez** (403 si no es correcta, no 401: un 401
  haría que el cliente renovara y cerrara la sesión), con límite de 5 fallos cada 15 minutos.
- En una **transacción** se borran el usuario y todos los documentos con su `userId`
  (`MODELOS_DEL_USUARIO`); `borrarCuenta.test.js` falla si un modelo con `userId` no está en la lista.
- En el dispositivo se borran todas las claves `yieldfit_` de localStorage, por prefijo.
- **Cerrar sesión también borra el dispositivo**, avisando antes si hay un entreno sin terminar.
  Cuando la sesión caduca sola no se borra nada.

**Alternativas descartadas:**
- *Borrado "blando" (marcar la cuenta como borrada):* los datos seguirían ahí.
- *Borrar clave a clave en el dispositivo:* una clave nueva se quedaría sin borrar.

**Consecuencias:**
- Los datos pueden seguir en los backups como mucho unos 3 meses (0039).
- Los huérfanos antiguos siguen pendientes en la deuda.

---

## 0043 — Contraseña: cambiarla, restablecerla por script y recuperarla por email con Resend

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b (pasos 11b.5 y 11b.5b)

**Contexto:** no se podía cambiar la contraseña, y quien la olvidaba no tenía salida. El plan
inicial era un script ahora y el email "cuando la app saliera de la beta"; David decidió adelantar
el email a la beta.

**Decisión** (de David):
- **Cambiarla en Perfil** pidiendo la actual (límite compartido con borrar la cuenta). Cierra las
  sesiones de los demás dispositivos.
- **`npm run restablecer -- correo`** como plan B: contraseña temporal aleatoria, mostrada una vez.
- **"¿Olvidaste tu contraseña?" por email**, enviado con **Resend** desde
  `no-responder@mail.yieldfit.app` (subdominio, región Irlanda, SPF, DKIM y DMARC comprobados):
  - enlace de un solo uso, 30 minutos, guardado como huella SHA-256, con el token detrás de `#`;
  - misma respuesta exista o no la cuenta, enviada **antes** de buscarla;
  - 3 por hora por email y 5 por IP; al restablecerla se cierran todas las sesiones y se va al login;
  - aviso "Tu contraseña ha cambiado" al restablecerla y al cambiarla en Perfil.
- Envío con `fetch` (sin la librería de Resend); sin clave, en local, modo consola.

**Alternativas descartadas:**
- *Brevo, Postmark o Amazon SES:* Resend es la configuración más sencilla y su plan gratuito
  (100 al día) sobra para la beta.
- *Iniciar sesión directamente tras restablecer:* ir al login confirma que la nueva funciona.

**Consecuencias:**
- La cuenta de Resend está en EE. UU. (lo dice la nota de privacidad).
- El registro sigue revelando si un email existe (409); ocultarlo exigiría confirmar el email.
- En producción, el servidor no arranca sin `RESEND_API_KEY`, `EMAIL_REMITENTE` y `APP_URL`.

---

## 0044 — Nota de privacidad informativa, pública y sin email de contacto

Fecha: 2026-11-23 · Estado: vigente · Bloque: 11b (paso 11b.6)

**Contexto:** antes de pasar la app a conocidos, tienen que poder saber qué se guarda de ellos.

**Decisión** (de David): página pública `/privacidad`, enlazada desde el registro y Perfil, en
lenguaje llano y sin email de contacto: qué se guarda y para qué, quién lo ve (incluido el panel de
admin y el acceso a la base), dónde (Render en Frankfurt, Atlas en París, Vercel, Resend, backups
en el portátil) y qué puede hacer el usuario. El texto está solo en la página;
`docs/privacidad.md` dice cuándo hay que actualizarla.

**Alternativas descartadas:**
- *Un texto legal completo:* desproporcionado para una beta entre conocidos.
- *El texto también en `/docs`:* dos versiones que acabarían contradiciéndose.

**Consecuencias:**
- Si la app se abre al público, hay que revisarla con alguien que sepa de RGPD.
- Cualquier dato, servicio o cambio de quién ve qué obliga a actualizar la página y su fecha.

---

## 0045 — Data router y aviso de cambios sin guardar

Fecha: 2026-11-24 · Estado: vigente · Bloque: 11b (paso 11b.7)

**Contexto:** al pulsar volver en un formulario a medias, se perdía todo sin avisar. Con
`<BrowserRouter>`, React Router no permite frenar una navegación.

**Decisión** (de David):
- El router pasa a **`createBrowserRouter`** (mismas rutas, en su propio commit sin cambios
  visibles), que permite `useBlocker`.
- `useAvisoSalir`: `useBlocker` para la navegación dentro de la app, el atrás del navegador y el
  gesto de deslizar; `beforeunload` para cerrar o recargar. Solo si `hayCambios` (foto inicial
  contra estado actual, con pruebas). Formularios de rutina, ejercicio y grupo, y el registro.
- **Sin borrador automático** por ahora.

**Alternativas descartadas:**
- *Avisar solo con la flecha de la app:* dejaba fuera el menú, el atrás y el gesto.
- *Borrador automático:* más código y conflictos al editar; los formularios son cortos.

**Consecuencias:**
- Cerrar Safari en el iPhone sigue perdiendo los cambios (Safari no muestra ese aviso).
- En Safari del iPhone, el gesto de deslizar anima la vuelta antes de que aparezca el aviso.

---

## 0046 — Filas de botones que se apilan (`GrupoBotones`) y responsive obligatorio

Fecha: 2026-11-24 · Estado: vigente · Bloque: 11b

**Contexto:** a 375 y 390 px, el `ConfirmDialog` sacaba de su recuadro botones como "Salir sin
guardar", y en el registro la fila de peso y altura se salía de la pantalla. Cada página montaba
su propia fila de botones, y Perfil tenía un apaño por ancho de pantalla.

**Decisión** (de David): arreglarlo en los componentes comunes:
- **`GrupoBotones`**: si los botones no caben en una línea, se apilan a ancho completo, con la
  acción principal arriba (`flex-wrap: wrap-reverse`), sin depender de un ancho fijo.
- `Button` sin `nowrap`; `Input` y `Select` con ancho completo y `min-width: 0`.
- **Regla:** todo cambio de interfaz se comprueba a 375 y 390 px (y en escritorio), medido en el
  navegador; los fallos se arreglan en el componente común.

**Alternativas descartadas:**
- *Media queries por página:* cada formulario nuevo repetiría el problema.

**Consecuencias:**
- Dos o más botones juntos van siempre en `GrupoBotones`.

---

## 0047 — Design system Premium como tema único y fuente de verdad del diseño

Fecha: 2026-11-24 · Estado: vigente · Bloque: 9c

**Contexto:** el diseño vivía en `variables.css` y en un archivo de Figma que ya no se mantenía.
David preparó un design system de Yield Fit en un artefacto de claude.ai, sacado del código real,
con dos temas: "Oscuro" (los valores de la app) y "Premium" (una propuesta de refinado: mismo
concepto, menos volumen).

**Decisión** (de David):
- **Fuente de verdad del diseño:** el design system del artefacto (`project/README.md`,
  `tokens.json`, los README de cada componente y `bundle.css`). Figma queda como referencia
  histórica.
- **Tema único Premium**, con sus valores directamente en `:root`, sin conmutador de tema.
- Lo que más cambia: el botón principal pasa a `color-action` (blanco roto) y el verde queda para
  datos, estados, selección y foco; el rojo pasa de `#FF3000` a `#dc6b67`, siempre tonal; las
  superficies van por niveles y las cifras usan Geist Mono.
- Componente nuevo `Metrica`, usado en una fila de resumen del Dashboard ("Progreso" y "Sesiones"
  del grupo "Todos", con datos que el servidor ya devuelve).
- Los rgba sueltos y los colores de las gráficas de Recharts pasan a tokens cuando coinciden en
  valor y en uso.

**Alternativas descartadas:**
- *Dos temas con conmutador:* la app nunca ha tenido otro tema; duplicaría cada valor sin que
  nadie lo pida.
- *Seguir con Figma como fuente:* estaba desactualizado y no tenía los tokens nuevos.
- *Monoespaciada del sistema en lugar de Geist Mono:* se ve distinta en cada dispositivo.
- *`Metrica` en la cabecera de cada grupo:* una tarjeta dentro de otra, con una gráfica repetida.

**Consecuencias:**
- Un cambio visual grande en toda la app (botón principal blanco, rojo apagado).
- Una dependencia más en el cliente (`@fontsource-variable/geist-mono`).
- El Dashboard hace una petición más al endpoint de progreso para la fila de resumen.
- Si el artefacto cambia, `variables.css` se actualiza a mano desde él: no hay sincronización
  automática.

---

## 0048 — Ajustes al tema Premium: botón verde, rojo más vivo, botones de icono y portada en negro puro

Fecha: 2026-11-24 · Estado: vigente · Bloque: 9c · Matiza a: 0047

**Contexto:** al ver el tema Premium aplicado (0047), David pidió cambiar cuatro cosas. El design
system del artefacto es la fuente de verdad, así que se actualizó también, para que diga lo mismo
que el código.

**Decisión** (de David):
- **Botón principal verde** en toda la app: `color-action`, `color-action-hover` y
  `color-on-action` apuntan a `color-accent`, `color-accent-hover` y `color-accent-text`. El
  Premium original lo ponía en blanco roto.
- **Rojo más vivo, `#ec5850`** (80 % de saturación, 5,5:1 sobre `surface-1`) en lugar de
  `#dc6b67`: `color-error`, `chart-loss` y los rojos translúcidos del botón de peligro (8, 14 y 24 %).
- **`BotonIcono`**: los botones de volver, avanzar, abrir y cerrar dejan de ser cuadrados con
  borde. Círculo de 40 px para navegar (volver en las cabeceras, flechas del calendario); sin fondo
  dentro de las tarjetas (plegar un grupo, cerrar el panel del día). Zona táctil de 48 px en los
  dos. Iconos SVG de trazo 1.5, también el "×".
- **Negro puro en la portada sin sesión y en la intro**: no usan el negro del tema (`#08090a`).

**Alternativas descartadas:**
- *Botón principal en blanco roto (Premium original):* a David no le encaja con la marca.
- *Rojos más vivos (`#f04b43`) o el antiguo `#FF3000`:* demasiado chillones junto al verde.
- *Todos los botones de icono circulares, o todos sin fondo:* más volumen dentro de las tarjetas,
  o un botón de volver que se ve menos.
- *Verde solo en las pantallas de entrada:* dos criterios para el mismo botón.

**Consecuencias:**
- El tema de la app ya no es el Premium tal cual: es el Premium con estos ajustes, y el artefacto
  lo refleja.
- La portada mantiene sus colores originales; sus `rgba` sueltos quedan fuera de la limpieza.

---

## 0049 — Calendario en dos columnas en escritorio, con panel del día

Fecha: 2026-11-24 · Estado: vigente · Bloque: 8b · Matiza a: 0033

**Contexto:** en escritorio el calendario del Historial (0033) era la misma rejilla pequeña que en
el móvil, con mucho espacio vacío. David propuso una referencia de concepto (no de estilo): mes a
la izquierda y un panel lateral con el día seleccionado.

**Decisión** (de David):
- **Dos columnas cuando el propio calendario mide 860 px o más** (desde unos 1220 px de pantalla,
  por la barra lateral). Lo mide el componente con `ResizeObserver` (caja exterior), no el ancho
  de la pantalla. Por debajo, como antes.
- **Mes:** cabecera con el mes en grande, "Semana N · X sesiones en <mes>" y ‹ Hoy ›; celdas
  altas con el número y hasta 2 píldoras con el nombre de la sesión ("+N" si hay más); hoy, número
  en círculo verde; seleccionado, la celda entera (`surface-3` y borde verde). Fines de semana como
  el resto.
- **Panel:** el día en grande; sus sesiones con hora, nombre, duración y número de ejercicios
  (abren el detalle); y el mes comparado con el anterior: sesiones, días entrenados y tiempo
  total, con flecha y signo.
- **Sin mapa de actividad** (ya está la vista Año) **ni barras de progreso** (la app no tiene
  objetivos; una barra sin meta no mide nada).
- **Datos:** `GET /api/sessions/days` añade a cada sesión `fecha`, `duracionSegundos` y
  `numEjercicios` (`$size`), sin series. Mismo índice, mismo límite de 366 días; unos 120 bytes por
  sesión. El resumen del mes y la semana ISO se calculan en el cliente (`utils/calendario.js`).
- **Móvil:** la lista del día añade hora y duración. Historial puede medir 1120 px en escritorio,
  pero solo el calendario usa ese ancho; lo demás sigue en 800.

**Alternativas descartadas:**
- *Endpoint por día al seleccionarlo:* una petición por clic, con el año ya pedido.
- *Traer las sesiones enteras:* las series multiplican el tamaño y crece con el historial.
- *Decidir por el ancho de la pantalla (media query):* a 1024 px, con la barra lateral, no quedan
  ni 700 px; las celdas no cabrían.

**Consecuencias:**
- La forma de escritorio solo aparece en pantallas de unos 1220 px o más.
- Comparar enero pide también el año anterior (se guarda como los demás).

---

## 0050 — Datos huérfanos: diagnóstico y limpieza por script, y seed que vacía todo lo del usuario

Fecha: 2026-11-24 · Estado: vigente · Bloque: 1c

**Contexto:** en producción había ejercicios de 11 usuarios distintos pero solo 7 usuarios: se
habían borrado 4 a mano sin sus datos. En desarrollo, el seed borraba los usuarios pero solo
5 colecciones, así que también dejaba huérfanos (reportes, tokens, enlaces de recuperación).
Además, el cliente tenía dependencias con vulnerabilidades conocidas.

**Decisión:**
- **Dos scripts con el procedimiento de reparaciones** (`docs/operaciones.md`):
  `diagnostico:huerfanos` (solo lectura, usuario de backup) agrupa por `userId` cada colección y
  cuenta los documentos de usuarios que no existen; `reparar:huerfanos` (usuario temporal) los
  borra en una transacción, simula por defecto, exige un backup de menos de 60 minutos con
  `--aplicar`, para si hay más de 10 usuarios huérfanos y comprueba que lo borrado coincide con
  lo contado. Los documentos sin `userId` solo se informan.
- **Una sola lista de colecciones del usuario** para los scripts
  (`scripts/lib/coleccionesUsuario.js`), y una prueba que la compara con `MODELOS_DEL_USUARIO`
  (el borrado de cuenta, 0042): si se añade un modelo con `userId`, falla hasta que se añade en
  los dos sitios.
- **El seed vacía el usuario y todos los `MODELOS_DEL_USUARIO`.**
- **`npm audit fix` en el cliente, sin `--force`:** 0 vulnerabilidades.
- **Limpieza ejecutada en producción por David** el 2026-11-24.

**Alternativas descartadas:**
- *Borrar a mano desde Atlas:* sin simulación, sin backup previo comprobado y sin rastro.
- *Un índice o una referencia con borrado en cascada:* MongoDB no los tiene; la cascada ya la
  hace el borrado de cuenta (0042) en una transacción.
- *Listas de colecciones distintas en los scripts y en la app:* se desincronizan en silencio.

**Consecuencias:**
- No deberían aparecer huérfanos nuevos: la app borra la cuenta entera y el seed ya no los deja.
  Si aparecen, el diagnóstico los detecta.
- Queda `nodemon` con 2 vulnerabilidades moderadas (solo desarrollo; su arreglo es incompatible).

---

## 0051 — Récords personales marcados al guardar, con la marca de cada ejercicio como copia

Fecha: 2026-11-24 · Estado: vigente · Bloque: 4b

**Contexto:** David quiere ver los récords personales (PR) en el Historial, el detalle de la
sesión, el calendario y al terminar el entreno, y más adelante en un widget del Dashboard (9d). El
cálculo tiene que hacerse en el servidor y no puede crecer con el historial (0015).

**Decisión** (de David):
- **Criterio:** el mejor 1RM estimado (`mejor1RM`, 0026) del ejercicio en la sesión supera
  estrictamente el mejor de todas sus sesiones anteriores. La primera vez no cuenta, igualar
  tampoco y el cardio nunca. Si el ejercicio sale dos veces en la sesión, solo cuenta la mejor.
- **Se marca al guardar:** `esPR` y `prAnterior` (la marca batida, para "100 → 105 kg") en el
  ejercicio de la sesión, solo cuando hay récord.
- **`Exercise.record1RM`:** la marca actual de cada ejercicio, como **copia reconstruible** de lo
  que dicen las sesiones. Al guardar se compara con ella y sube con `$max`, en la misma
  transacción que la sesión. Es un dato duplicado a propósito: es la única forma de no recorrer el
  historial en cada entreno. Se reconstruye con `npm run migrar:pr`.
- **Al borrar una sesión se recalculan las posteriores** de sus ejercicios (opción b): el caso
  típico de borrar es corregir un error (500 kg en vez de 50), y sin recalcular los récords reales
  posteriores quedarían sin marcar para siempre. Cuesta leer el historial de esos ejercicios (sin
  series), pero borrar es raro.
- **Sesión con fecha atrasada** (hoy no ocurre; podría con el iPhone sin conexión): ese ejercicio
  se recalcula entero.
- **Borrar un ejercicio** no cambia nada: las sesiones conservan sus marcas, como su nombre (0020).
- **Marca:** píldora "PR" en Geist Mono, verde sobre verde suave (opción A), añadida al design
  system. **Aviso** al terminar en el Historial, con animación de entrada que respeta "reducir
  movimiento".

**Alternativas descartadas:**
- *Calcular al consultar* (recorrer el historial al pedir el Historial o el calendario): crece
  con el historial en cada petición.
- *Calcular al guardar leyendo el máximo de las sesiones anteriores* (sin `record1RM`): sin
  duplicar datos, pero cada entreno lee todo el historial de sus ejercicios.
- *No recalcular al borrar* (opción a, "fue récord el día que lo hiciste"): más simple, pero un
  error borrado dejaría sin marca los récords reales que vinieron después.
- *Trofeo* o *"ATH"* como marca: el trofeo se lee mal a 12 px; "ATH" encaja con la metáfora de
  inversión pero no todo el que va al gimnasio lo entiende.

**Consecuencias:**
- Si `record1RM` y las sesiones dejaran de cuadrar (dos sesiones del mismo ejercicio guardadas a
  la vez, un cambio de criterio), `npm run migrar:pr` lo corrige: solo escribe lo que cambia.
- El widget "Nuevos récords" del 9d leerá `esPR`; su índice se decide allí.

---

## 0052 — Dashboard personalizable en el servidor, con "Todos" como grupo normal

Fecha: 2026-11-24 · Estado: vigente · Bloque: 9d · Matiza a: 0034

**Contexto:** el Dashboard era una lista fija: la fila de resumen y los grupos de progreso, con
el orden, el rango y el plegado guardados en cada dispositivo (`localStorage`), y "Todos" como
grupo especial que no se podía tocar. David quiere un dashboard tipo bento, con widgets y grupos
al mismo nivel, que se edite (mover, añadir, quitar, cambiar de tamaño) y se vea igual en el
ordenador y en el iPhone.

**Decisión** (de David):
- **En el servidor:** colección `Dashboard`, un documento por usuario con la lista de widgets
  (`tipo`, `tamano`, la referencia que necesite y el `rango`). Como mucho 24. Se guarda el orden,
  no coordenadas.
- **Catálogo en el servidor** (`data/catalogoWidgets.js`), única fuente de los tipos, sus tamaños
  permitidos y los rangos; el cliente lo pide a `GET /api/dashboard/catalogo` (como en la 0024).
  Cada tipo se marca `disponible` cuando el cliente sabe pintarlo.
- **Retícula estricta** de 4 columnas (si el dashboard mide 880 px o más) o 2, con tamaños fijos:
  P = 1×1, M = 2×1, G = 2×2. Sin redimensionar libre.
- **Sin `grid-auto-flow: dense`**, ni en edición ni fuera: el orden visual es siempre el del DOM
  y el guardado (lectores de pantalla y teclado), y nada salta al mover un widget. Si un M no cabe
  al final de una fila queda un hueco, visible en el modo edición para que el usuario lo resuelva.
- **"Todos" es un grupo normal** (`Chart.todos: true`, sin lista: cuenta todos los ejercicios que
  existen hoy). Se puede renombrar, borrar y volver a crear desde el catálogo; nunca tiene una
  lista elegida a mano. Un índice único parcial impide dos por usuario.
- **Sin migración en producción:** `asegurarDashboard` crea "Todos" y el dashboard por defecto la
  primera vez que se pide `GET /api/dashboard`. Aguanta peticiones a la vez gracias a los índices
  únicos. El orden que cada dispositivo guardaba se pierde una vez.
- **Los tamaños sustituyen al plegado** y **el rango pasa al servidor** (antes, en cada dispositivo).
- **Al borrar** un grupo, un ejercicio o una rutina se quita su widget en la misma transacción.
- **Primera tanda:** grupos, Progreso total (sin gráfica), Sesiones totales, Última sesión, Nuevos
  récords, Frecuencia semanal, Racha, Récord de un ejercicio y Empezar rutina.

**Alternativas descartadas:**
- *Seguir en `localStorage`:* el dashboard sería distinto en cada dispositivo.
- *Dentro del documento del usuario:* `/api/auth/me` lo enviaría en cada carga, y ese documento ya
  se escribe con `ultimoAcceso`.
- *Coordenadas x/y por widget:* una maqueta por ancho de pantalla que mantener.
- *`dense` solo fuera del modo edición:* lo que se ordena no sería lo que se ve al pulsar "Hecho",
  y el orden cambiaría según el ancho.
- *"Todos" como grupo con la lista de todos los ejercicios:* los ejercicios nuevos no entrarían solos.
- *Script de migración:* hace falta el procedimiento de reparaciones para algo que se puede crear
  al pedirlo.
- *Mapa de actividad como widget:* ya está la vista Año del calendario.

**Consecuencias:**
- `Dashboard` entra en el borrado de cuenta y en las colecciones de los scripts.
- Hasta que el cliente use el dashboard (paso 2), nadie lo pide y no se crea ningún "Todos": el
  Dashboard de ahora no ve un grupo repetido.

---

## 0053 — Campos de fecha sin aspecto nativo en iOS y con pista propia

Fecha: 2026-11-24 · Estado: vigente · Bloque: 11c

**Contexto:** con la beta ya abierta, en el iPhone (Chrome y Safari usan WebKit) el campo "Fecha
de nacimiento" del registro se salía por la derecha: WebKit da a los campos de fecha nativos un
ancho mínimo propio que no respeta `width: 100%`. Además, vacío no mostraba nada (los navegadores
ignoran `placeholder` en las fechas). Las medidas con Chrome de escritorio no lo detectaban.

**Decisión:**
- **En `Input`, para todos los campos de fecha de la app** (también los filtros de `/developer`,
  que pasan a usar `Input`).
- **Solo en iOS** (`@supports (-webkit-touch-callout: none)`), el campo de fecha pierde el aspecto
  nativo (`appearance: none`) y alinea la fecha a la izquierda. Tocarlo sigue abriendo la rueda del
  sistema. En escritorio no cambia.
- **Pista propia "dd/mm/aaaa"** encima del campo vacío y sin foco, con el texto del navegador
  transparente: la misma pista en el iPhone, Chrome y Firefox. Con el foco desaparece.
- **Registro:** placeholders "Ej. 75" y "Ej. 178"; teclado decimal en el peso y numérico en la
  altura (como en la sesión activa); `autoComplete="bday"`; email sin mayúsculas ni autocorrección.

**Alternativas descartadas:**
- *Cambiar a `type="text"` hasta que se toca:* en iOS el cambio de tipo con el foco es frágil y
  se perdería la rueda de fechas.
- *Tres selects (día, mes, año):* más toques para lo mismo y otra validación que mantener.

**Consecuencias:**
- Las medidas con Chrome de escritorio no sustituyen a la prueba en un iPhone: no hay simulador de
  iOS en el portátil (no está Xcode). David lo probó en su iPhone, con Chrome y Safari.

---

## 0054 — Widgets con anatomía común aprobada en el design system, y edición del dashboard con borrador

Fecha: 2026-11-25 · Estado: vigente · Bloque: 9d · Matiza a: 0052

**Contexto:** al construir el dashboard de la 0052, las revisiones de David cambiaron varios
criterios: los widgets se veían desiguales y "muy apelotonados", la Racha pasó a ser un widget
propio, y el modo edición necesitaba reglas que la 0052 no fijaba.

**Decisión** (de David, aprobada en el design system del artefacto, versiones 19 a 29):
- **Anatomía común de widget** (tarjeta Widget del design system): cabecera de 20 px arriba con la
  etiqueta y un dato secundario, contenido alineado arriba, separaciones fijas y nada que se
  estire. **Cada widget nuevo se diseña con esa anatomía en todos sus tamaños y se aprueba en el
  artefacto antes de implementarlo** (regla en CLAUDE.md).
- **Más aire:** filas de 168 px (antes 132); en escritorio, 24 px de hueco y de relleno; en el
  móvil, 16 y 20; cifra principal de 32 px; tokens `--widget-*` y `--dashboard-hueco`.
- **Etiqueta en una pastilla**, a 12 px y sin mayúsculas: en mayúsculas "Sesiones totales" no
  cabía en un P a 375 px.
- **Racha:** en M, "3 semanas seguidas" y la fila de semanas sola debajo, repartida a todo el ancho;
  el aviso de en riesgo o rota va en la cabecera. En P, "semanas" va al pie (junto a la cifra no
  cabía a 375 px).
- **% grande** como unidad pequeña y sin decimales desde ±10 %, para que quepa en un P.
- **Récord de un ejercicio y Empezar rutina** en P, M y G. El récord se lee con un índice parcial
  por ejercicio (`records_por_ejercicio`, nombrado con `hint`), que crece con los récords y no con
  el historial. La rutina, con `GET /api/workouts/resumen` (nombres de los ejercicios y última
  sesión con el índice del 11d).
- **Modo edición con borrador:** "Editar" copia los widgets; mover, cambiar de tamaño, quitar y
  añadir se hacen sobre la copia, y "Hecho" la guarda de una vez (`PUT /api/dashboard`).
  "Cancelar" y salir de la página preguntan si hay cambios.
- **Al arrastrar, los demás se recolocan al soltar**, no mientras: con tamaños distintos darían
  saltos (al moverse uno, el puntero queda sobre otro). Mientras, se marcan el origen y el destino.
- **Los widgets de un solo dato van una vez** (en el catálogo, "Ya está"); los que apuntan a algo
  se pueden repetir con otra referencia; un grupo, una sola vez (como ya exigía el servidor).
- **Crear grupos pasa al catálogo** (Grupo de progreso → "Crear grupo nuevo"): sale "Nuevo grupo"
  de la cabecera.

**Alternativas descartadas:**
- *Reflujo en vivo al arrastrar:* con P, M y G mezclados, el widget de debajo del puntero cambia al
  recolocarse y el arrastre parpadea.
- *Guardar cada cambio al momento:* muchas peticiones y estados a medias; el `PUT` ya estaba
  pensado para "Hecho".
- *Etiquetas en mayúsculas acortando los nombres* ("Sesiones", "Progreso"): se pierde claridad.
- *Leer el récord con el índice por ejercicio de la 0029:* lee todas las sesiones del ejercicio
  (90 de 270 en la base de desarrollo) y crece con los años.

**Consecuencias:**
- El dashboard por defecto ocupa más alto (unos 750 px en escritorio).
- En producción, Render crea `records_por_ejercicio` al arrancar; si alguien pide un widget de
  récord en esos segundos, ve "No se ha podido cargar" una vez.
- El catálogo del servidor devuelve también `camposReferencia`, para que el cliente no copie a mano
  en qué campo va cada referencia.

---

## 0055 — Notas de la sesión con "la última vez", y añadir ejercicios a una sesión en curso

Fecha: 2026-11-25 · Estado: vigente · Bloque: 11d

**Contexto:** primeros reportes reales de la beta (página `/developer`). Además de tres fallos de
pantalla, una usuaria pidió añadir ejercicios a una sesión ya empezada, y David quería notas al
final del entreno.

**Decisión** (de David):
- **Añadir ejercicios** con la misma página que "Reemplazar" (`ReplaceExercise`), en
  `/sessions/active/add`: se pueden elegir varios, entran al final con 3 series y 90 s (los mismos
  valores que una rutina nueva, `utils/porDefecto.js`) y solo en esta sesión: la rutina no cambia.
- **Notas** en un campo encima de "Terminar sesión", y no en el diálogo de terminar: se pueden
  escribir durante el entreno, se guardan con la sesión en el dispositivo mientras se escribe, y en
  el iPhone el teclado no tapa un diálogo. Hasta 500 caracteres; una vacía no se guarda. No se
  editan después (como el resto de la sesión).
- **"La última vez":** al empezar una rutina, la nota de la sesión **anterior de esa misma rutina**,
  si la tiene. Si esa no tiene nota, no se busca más atrás. Se pide una vez y se guarda en la
  sesión, como la serie anterior. Índice `{ userId, workoutId, fecha }`.

**Alternativas descartadas:**
- *Una página aparte para añadir:* casi igual que la de reemplazar; dos que mantener.
- *Preguntar al terminar si se añade a la rutina:* mezcla dos cosas; queda para más adelante.
- *Notas en el diálogo de terminar:* solo se podrían escribir al final, y el teclado lo tapaba.
- *La última nota que exista de la rutina:* una de hace meses ya no describe cómo vas.

**Consecuencias:**
- Las notas de la beta empiezan vacías: "la última vez" aparece desde la segunda sesión con nota.
- Pendientes, si se piden: editar la nota, notas por ejercicio o por serie, y añadir a la rutina lo
  añadido en la sesión.

---

## 0056 — Esfuerzo por serie: se guarda solo el RPE, de 1 a 10, y se ve como RPE o RIR según el perfil

Fecha: 2026-11-26 · Estado: vigente · Bloque: 5c

**Contexto:** David quiere anotar el esfuerzo de cada serie, pensado para powerlifting, sin que
estorbe a quien no lo usa. El campo `rpe` ya existía en las series (de 0 a 10), pero la app nunca
lo había enviado.

**Decisión** (de David):
- **Se guarda solo el RPE**, opcional en cada serie. El RIR es `10 − RPE` y solo se muestra: no hay
  dos datos que puedan contradecirse.
- **Escala completa, de 1 a 10 en pasos de 0,5** (RIR de 9 a 0). Al principio era de 6 a 10; David
  la amplió antes de cerrar el bloque. Rango, validación y opciones viven en
  `server/utils/esfuerzo.js`, la única fuente: el modelo valida con él y el cliente recibe el
  rango y las opciones con `GET /api/exercises/opciones`.
- **Preferencia en Perfil:** "Esfuerzo por serie: no mostrar / RPE / RIR"
  (`User.preferencias.esfuerzo`, por defecto "no mostrar"), con su propia ruta
  (`PUT /api/auth/me/preferencias`), que solo acepta ese campo. Con "no mostrar" no aparece en
  ningún sitio, aunque haya datos.
- **Sesión activa:** una pastilla en una segunda línea bajo cada serie (a 375 px no cabía otra
  columna). Al tocarla se abren los valores en filas de 5, de 52 × 44 px, sin teclado. Elegir uno
  lo guarda y cierra; tocar fuera, Escape o la pastilla de otra serie cierran sin cambiar nada;
  nunca hay dos abiertas. El de la vez anterior se ve en gris solo como referencia: el atajo de
  repetir no lo copia.
- **Dónde más se ve:** la serie anterior y el detalle de la sesión (una columna solo si alguna serie
  del ejercicio lo tiene). No en la lista del Historial.
- **Fase 1:** no cambia el cálculo del 1RM ni de los récords. **Fase 2**, solo si David lo decide:
  ajustar el 1RM estimado con el RPE. Queda preparada: el 1RM se calcula en un solo sitio
  (`utils/unaRM.js`) y se puede recalcular con `npm run migrar:1rm`.

**Alternativas descartadas:**
- *Guardar el RPE y el RIR:* dos datos que se pueden contradecir.
- *Otra columna en la fila de la serie:* a 375 px, peso y reps bajarían de 53 a 29 px.
- *Los 9 (después 19) valores en una fila:* unos 29 px por valor, por debajo de los 44 recomendados.
- *Un selector nativo:* más lento con la mano sudada entre series.
- *Cerrar los valores con `click` al tocar fuera:* en iOS, tocar algo que no es un botón no siempre
  da `click`; se usa `pointerdown`, salvo sobre otra pastilla.

**Consecuencias:**
- La validación nueva solo se aplica a las sesiones que se guardan desde ahora. Ninguna escritura
  sobre sesiones antiguas pasa por el modelo (los récords y las migraciones usan el driver), y una
  consulta de solo lectura en desarrollo no encontró ningún `rpe` fuera del rango.
- **La importación de Strong (7b)** tiene que validar cada serie con las mismas funciones, o
  insertar con `insertMany`, que sí valida: los datos de fuera no entran sin validar.
- La exportación CSV (bloque 7, aplazado) ya tenía prevista la columna `rpe`.
- La nota de privacidad menciona el esfuerzo y las preferencias, y también las notas del 11d, que
  faltaban.


## 0057 — Importar el historial de Strong: vista previa, emparejar y deshacer por lotes

Fecha: 2026-11-26 · Estado: vigente · Bloque: 7b

**Contexto:** David (y quien se pase a Yield Fit) tiene años de entrenos en Strong, que los exporta
como CSV. Importarlos tiene que ser fiable con años de historial, no duplicar nada si se repite y
caber en el servidor gratuito de Render (512 MB).

**Decisión** (de David):
- **El CSV lo lee el servidor** con `csv-parse` 7.0.3 (versión fija), nunca un lector propio. Se
  manda como texto dentro del JSON y **no se guarda**: se lee, se usa y se descarta.
- **Dos pasos.** `POST /api/importar/strong/vista-previa` no escribe nada: sesiones nuevas y ya
  importadas, errores por línea, avisos y una propuesta para cada ejercicio. `POST
  /api/importar/strong` **vuelve a leer el CSV** (no se fía de la vista previa): del cliente solo
  usa decisiones.
- **Sin duplicados:** cada sesión importada lleva `importacion { origen, clave, lote }`. La clave es
  la fecha de inicio tal cual sale en el CSV, sin el nombre (renombrar el entreno en Strong no
  duplica). Índice único parcial `{ userId, origen, clave }`.
- **Cada ejercicio de Strong: emparejar, crear o no importar**, solo una de las tres; se recuerda
  en `EmparejamientoImport` (un documento por nombre de Strong: `exerciseId` u `omitir: true`).
  Propuestas: recordado → mismo nombre → diccionario de equivalencias → crear (grupo y tipo
  adivinados) → sin emparejar. Solo se proponen y se aceptan ejercicios compatibles (fuerza con
  fuerza, cardio con cardio). El cardio se puede crear desde aquí aunque siga bloqueado en el alta
  normal.
- **Días con sesiones tuyas:** se listan y se saltan por defecto; cada uno se puede incluir.
- **Dos ejercicios de Strong al mismo tuyo** en una sesión se juntan, con las series seguidas; las
  notas de serie se renumeran ("Serie 3 (Triceps Pushdown): …").
- **Todo en una transacción**, con las sesiones en tandas de 250 (`insertMany`, que valida cada
  serie) y los récords recalculados. **Deshacer** borra las sesiones de un lote y recalcula los
  récords; los ejercicios creados y los emparejamientos se quedan.
- **Límites:** CSV de 5 MB (empezó en 10 y se bajó al medir la memoria); 10 vistas previas, 5
  importaciones y 10 deshacer por hora y usuario (los rechazos cuentan); **una sola importación o
  deshacer a la vez en todo el servidor** (503 si no).

**Alternativas descartadas:**
- *Leer el CSV en el cliente y mandar las sesiones:* el servidor tendría que fiarse de datos ya
  procesados.
- *La clave con el nombre del entreno:* renombrarlo en Strong duplicaría la importación.
- *Importar por tandas en varias transacciones:* no hizo falta; la transacción del peor caso tarda
  unos 14 s (umbral de David: 20 s).
- *Un solo `insertMany`:* con un CSV de 10 MB agotaba un heap de 256 MB y el proceso se caía.
- *Las omisiones en otra colección o en el usuario:* otra colección que borrar con la cuenta, o una
  lista que crece dentro del documento del usuario.

**Consecuencias:**
- Medido (portátil → Atlas): 5 años del seed (695 sesiones), transacción de 6 s y deshacer de 2 s;
  4,96 MB (681 sesiones, 25.421 series), pico de memoria del proceso de 284 MB con el heap a
  256 MB. El log de cada importación lleva tiempos y memoria.
- Las consultas de un lote filtran con `{ $eq: lote, $type: 'objectId' }`: con la igualdad sola,
  MongoDB no usa el índice parcial y recorre todas las sesiones del usuario.
- Una sesión importada puede no tener duración: la app muestra "—".
- El indicador de "una a la vez" vive en memoria: con más de una instancia habría que compartirlo.

## 0058 — La app móvil será React Native con Expo, no Capacitor

Fecha: 2026-11-26 · Estado: vigente · Bloques: 12a, 12

**Contexto:** el bloque 12 planteaba meter la web dentro de Capacitor para el iPhone. David quiere
lo que una web empaquetada hace mal: el descanso animado con el móvil bloqueado y widgets, en iOS
y en Android.

**Decisión** (de David): **React Native con Expo**, para iOS y Android, como otro cliente de la
misma API. La web sigue igual. Primera versión: iniciar sesión, empezar una rutina, sesión activa
con el descanso en la pantalla bloqueada (Live Activity en iOS, notificación fija con cuenta
atrás en Android) y un widget en cada sistema. El resto, en la web de momento. Antes, un bloque
**12a** de prueba de viabilidad, con nueve preguntas que se plantean antes de escribir código
([docs/bloques/12a-app-movil.md](docs/bloques/12a-app-movil.md)).

**Alternativas descartadas:**
- *Capacitor:* las Live Activities, la notificación con cuenta atrás y los widgets son nativos de
  todas formas; con Capacitor habría que escribirlos igual, sin la parte de React Native.
- *Apps nativas separadas (Swift y Kotlin):* dos bases de código más; David no sabe Swift.

**Consecuencias:**
- Lo que dependía de Capacitor (el criterio de escalabilidad de CLAUDE.md, la descarga del CSV del
  bloque 7) se replantea para Expo.
- La sesión activa de la app se diseña para añadir el cardio después (bloque 6b) y, mientras, lo
  muestra bloqueado como la web.

## 0059 — Botón primario de cristal oscuro con borde de luz verde

Fecha: 2026-11-26 · Estado: vigente · Bloque: 7b (cambio visual pedido durante el cierre)

**Contexto:** el botón primario era un relleno verde sólido con texto casi negro (0048). A David
se le veía basto y poco de marca.

**Decisión** (de David, opción B de cuatro en el design system): **cristal oscuro** (fondo
translúcido con lo de detrás desenfocado) con el verde en un **borde de luz en degradado**, en el
texto y en un brillo suave por dentro; al pasar, se tiñe de verde. Sin sombra exterior. Tokens
`color-action-glass`, `color-action-border`, `shadow-action`, `blur-glass` y sus `-hover`, en
`variables.css` y en el design system. Los botones con borde verde (`outline` y las píldoras de
cabecera del Historial) llevan el mismo cristal en sutil: fondo casi transparente con desenfoque,
filo claro y borde verde al 60 %, sin degradado ni brillo interior (tokens `color-outline-glass`,
`color-outline-border`, `shadow-outline`, `blur-glass-sutil`). Además, "Reportar un fallo" en
escritorio va en una pastilla de cristal del ancho de la barra lateral.

**Alternativas descartadas:** cristal verde translúcido (se perdía el verde), cristal pulido con
reflejo y halo (basto por la sombra), verde vivo con filo de luz y verde sólido con brillo
interior.

**Consecuencias:** el primario se parece al `outline`; no se ponen juntos sin necesidad. Si en
alguna pantalla no se distinguen, se cambia el secundario (decisión aparte).

## 0060 — Pictogramas de ejercicios y rutinas: SVG desde datos compartidos, en una Miniatura

Fecha: 2026-11-27 · Estado: vigente · Bloque: 10

**Contexto:** cada ejercicio y cada rutina necesitaban reconocerse de un vistazo. El roadmap decía
"imagen por ejercicio con almacenamiento externo", pero las figuras aprobadas (lienzo "Imágenes de
ejercicios") son dibujos sencillos que caben en unos pocos trazos.

**Decisión:**

- **Datos, no imágenes:** las 78 figuras (58 presets, 7 grupos, 13 iconos de rutina) viven en
  `compartido/pictogramas.js`, en la raíz del repo, y se dibujan como SVG en línea con los colores
  de los tokens. Lo usan la web, la API (para validar) y, más adelante, la app móvil. En Render,
  Build Filters con `server/**` y `compartido/**` (docs/operaciones.md).
- **`presetId` = id de la figura**, en los ejercicios clonados al registrarse; lo escribe solo el
  servidor. Renombrar no cambia la figura. Sin `presetId`, la figura del grupo muscular. Migración
  `npm run migrar:preset` por nombre y grupo exactos (2026-11-27: 582 ejercicios, 20 se quedan con
  la figura de su grupo).
- **Snapshot en las sesiones** (`presetIdSnapshot`, `grupoMuscularSnapshot`), también en las
  importadas de Strong, para que el historial no cambie. Las sesiones anteriores no se migran.
- **Icono de rutina:** campo opcional `Workout.icono`, lista cerrada validada por el servidor (las
  claves de `ICONOS_RUTINA`); se guarda la clave, no el id de la figura.
- **Vista ampliada** al tocar el pictograma (no la fila): View Transitions con FLIP de respaldo y
  sin animación con movimiento reducido; el foco va al diálogo.
- **Regla de dos familias** (revisión de diseño, paso 6): iconos de interfaz (línea 1,5,
  `currentColor`; navegan y actúan, en `components/Icono`) y pictogramas (contenido, siempre en
  una **Miniatura**). Miniatura de 32, 40, 48 o ampliada, radio `radius-sm` por la regla
  concéntrica y figura al 90 %; sin figura, el icono "Entrenar" del menú en gris. Un concepto, un
  icono: no hay otra mancuerna.

**Alternativas descartadas:**

- Imágenes (PNG/SVG) en almacenamiento externo: más peso, una petición por imagen y colores fijos.
- Elegir la figura por el nombre del ejercicio: renombrar la cambiaría o la perdería.
- Copiar la lista de iconos en el cliente: dos fuentes de verdad.
- Migrar las sesiones antiguas: su snapshot es una foto del pasado; se acepta el estado vacío.
- Recuadro discontinuo con una mancuerna propia para la rutina sin icono: parecía un error y
  duplicaba el icono del menú.

**Consecuencias:** un preset nuevo necesita su figura (lo comprueba `server/utils/presets.test.js`).
Un cambio solo en `compartido/` despliega la web y la API. Fase 2, sin hacer: animar el movimiento
con una segunda postura por figura.

## 0061 — Copia manual de los backups al NAS de David

Fecha: 2026-11-30 · Estado: vigente · Bloque: 1b · Sustituye a: 0019 (solo la segunda copia)

**Contexto:** la 0019 dejaba los backups solo en el portátil, y la 0018 preveía sacarlos fuera
cuando hubiera usuarios reales además de David. La beta empezó el 2026-11-24: si el portátil se
pierde o se estropea, hoy se pierden también los backups.

**Decisión** (de David): **después de cada backup, David copia a mano la carpeta nueva a una
carpeta privada de su NAS** y borra allí las copias que ya no están en el portátil. Así los dos
sitios guardan las mismas **3 últimas** (0039), que es lo que promete la nota de privacidad. Es
manual por ahora porque el proyecto es pequeño (una copia al mes). Procedimiento en
`docs/operaciones.md`.

**Alternativas descartadas:**
- *Seguir solo en el portátil (0019):* el riesgo de perderlo todo con el portátil ya no se acepta
  con usuarios reales.
- *Copia automática (`BACKUP_COPIA_DIR` en `backup.sh`, o un servicio en la nube):* más piezas que
  mantener y probar para una copia al mes; se deja para cuando el proyecto crezca.

**Consecuencias:** la copia depende de que David la haga; si se olvida, el NAS se queda atrás (y
con copias que el portátil ya rotó, que habría que borrar). Revisarlo (copia automática) si crece
el número de usuarios. La nota de privacidad dice que hay una copia en un dispositivo privado de
David con las mismas 3 últimas.

## 0062 — App móvil: viable con Expo en iOS; Android en un bloque aparte

Fecha: 2026-11-30 · Estado: vigente · Bloque: 12a · Desarrolla: 0058

**Contexto:** la 0058 eligió React Native con Expo para la app móvil. El 12a tenía que demostrar,
antes del 12, que las piezas difíciles funcionan en un móvil de verdad: sesión segura, pictogramas
compartidos, descanso con el móvil bloqueado y widget.

**Decisión:** la app es viable en iOS y el bloque 12 se hace **primero en iOS**. Piezas que quedan:
- `mobile/` en este repo, con *development build* (no Expo Go) y Metro leyendo `compartido/`.
- Auth en **modo móvil**: cabecera `X-Cliente: movil` sin `Origin` y en cualquier método salvo
  GET/HEAD; el token de renovación va en el cuerpo y se guarda en el Keychain
  (`expo-secure-store`). Rotación, detección de reutilización y límites, iguales que en la web;
  `/refresh` limitado a 60 por minuto por IP.
- Tokens del design system generados desde `compartido/tokens.json`, nunca a mano.
- Descanso: la app no cuenta el tiempo; le da al sistema la hora de fin (Live Activity con
  `expo-widgets` y aviso con `expo-notifications`). El permiso se pide al empezar el primer
  descanso, con una frase que explica para qué.
- Widget Racha con `expo-widgets` y *App Group*, con los textos de la web desde `compartido/`.
- **Android pasa al bloque 12b** (decisión de David): no hay Android físico y el iPhone va
  primero. Queda hecho el permiso de alarmas exactas (`SCHEDULE_EXACT_ALARM`, no
  `USE_EXACT_ALARM`); faltan el módulo de Kotlin de la cuenta atrás, el widget y las pruebas.

**Alternativas descartadas:** Expo Go (no admite Live Activities ni widgets); repo aparte para la
app (duplicaría `compartido/`); `USE_EXACT_ALARM` (Google Play lo reserva a apps de alarma o
calendario); hacer Android a la vez (sin móvil para probarlo, retrasaría iOS).

**Consecuencias:** Google Play pide 12 probadores durante 14 días antes de publicar, que empiezan
con la primera versión del 12b: Android saldrá después que iOS. Detalle e informe en
`docs/bloques/12a-app-movil.md`.


## 0063 — App iOS en TestFlight: otro cliente de la API, con lo común en `compartido/`

Fecha: 2026-12-01 · Estado: vigente · Bloque: 12 · Desarrolla: 0062

**Contexto:** el 12 tenía que convertir la prueba del 12a en una app que David use para entrenar:
empezar una rutina, registrar la sesión con el móvil en el bolsillo y guardarla aunque no haya
cobertura, con el aspecto de la web, y publicarla en TestFlight.

**Decisión:**
- **La app no tiene lógica propia:** lo que la web y la app hacen igual (sesión activa, 1RM,
  formatos, esfuerzo, récords, opciones, registro, catálogo, racha) está una vez en `compartido/`,
  con sus pruebas, y lo usan web, app y servidor.
- **Sesión en curso en un archivo** del móvil (`expo-file-system`), no en el Keychain.
- **Guardar sin duplicados y sin tocar el servidor:** sin cobertura, la sesión queda pendiente y se
  reintenta; antes de reenviar se busca entre las últimas 20 una con la misma hora de inicio y
  rutina. Un solo envío a la vez (`unaALaVez`); en la web, el botón de confirmar se bloquea mientras
  envía (salió una sesión duplicada en producción con Render lento).
- **Fiel al design system:** botones, diálogos, icono, arranque y widget, los de sus tarjetas; si la
  app necesita algo nuevo, se añade al sistema sin contradecirlo.
- **Publicar con Xcode** (no EAS), con la ayuda pública en `/soporte`.
- **La variante la decide el identificador nativo de la app**, y el prebuild la deja además en
  `ios/.xcode.env`: la compilación 1 salió de producción por fuera y de desarrollo por dentro.

**Alternativas descartadas:** clave de idempotencia en `Session` (un índice nuevo en producción
para un caso que la comprobación por hora de inicio ya cubre); EAS Build (otro servicio y otra
cuenta para algo que Xcode hace en el Mac); `Alert` nativo de iOS (se salía del design system);
decidir la variante solo por la configuración empaquetada (es lo que falló).

**Consecuencias:** la app depende de Render como la web: con el plan gratuito, el primer uso tras
15 minutos tarda 30-60 s y la app aún no avisa (12c). Cada subida necesita un `buildNumber` mayor y
`ios/` regenerado en producción. Lo que la web tiene y la app no, en el 12c. Detalle en
`docs/bloques/12-app-movil.md` y `docs/app-store.md`.

## 0064 — La app con todo lo que tiene la web, desde `compartido/` y sin librerías de gestos

Fecha: 2026-12-02 · Estado: vigente · Bloque: 12c · Desarrolla: 0063 · Matiza a: 0060

**Contexto:** tras el 12, la app solo servía para entrenar; el resto estaba en la web. David quiso
que la app tuviera todo lo de la web, lo más fiel posible, para que las mejoras nuevas se hagan
para las dos.

**Decisión:**
- **Todo lo de la web, salvo `/developer` e importar de Strong**, que la app abre en la web.
- **La lógica, una vez en `compartido/`**, con sus pruebas, y la web pasa a usarla: navegación,
  aviso "despertando", calendario, historial, retícula y edición del Dashboard, rangos, gráfica,
  pasos, marca e intro. La app solo pinta.
- **Arrastrar con `PanResponder`** (rutinas y Dashboard) y **gráficas con `react-native-svg`**:
  sin `react-native-gesture-handler` ni `react-native-reanimated` declarados.
- **Cristal en lo que flota** (`expo-blur`) con su contorno de luz, y la sesión en curso en
  **MiniSesion** sobre la barra de pestañas. El descanso guarda el id de su serie, no su posición.
- **La portada con el fondo de la web** (cambia lo decidido al aprobar el plan, "sin WebGL"):
  `expo-gl` y un shader propio con las dos pasadas del Dither, a 30 fps y solo con la portada a la
  vista.
- **Pictogramas apagados** (`PICTOGRAMAS_ACTIVOS = false`): la pesa en todas las Miniaturas, sin
  vista ampliada ni selector de icono. Los datos de 0060 se conservan; volver es poner `true`.

**Alternativas descartadas:** botones de subir y bajar en vez de arrastrar (en la web se arrastra);
three.js y postprocessing en la app (~950 KB y tres librerías para un rectángulo); Skia (varios MB
y Reanimated); un vídeo en bucle para la portada; los dibujos de Workout Guide para los
pictogramas (no convencieron a David).

**Consecuencias:** cada cambio de la web que toque `compartido/` llega a la app y a la inversa,
con sus pruebas. `expo-gl` usa OpenGL ES, obsoleto en iOS: si Apple lo quita, la portada se queda en
negro y habrá que pasar a Metal o Skia. La app aún entra por Entrenar. Detalle en
`docs/bloques/12c-app-como-la-web.md`.

## 0065 — La maquetación de la app sale de la web, medida y en un solo sitio

Fecha: 2026-12-04 · Estado: vigente · Bloque: 12e · Desarrolla: 0064

**Contexto:** tras el 12c, David vio la app más apretada que la web. Casi todo usaba tokens, pero en
muchos sitios uno más pequeño que el de la web (margen de página 16 frente a 24, 8–12 entre
tarjetas frente a 16), y el botón primario se veía casi negro en vez de verde oscuro.

**Decisión:**
- **Medir antes de cambiar:** la web a 402 px (el ancho del iPhone) frente al simulador, con la
  cuenta del seed. La referencia es el CSS de la web, no el ojo.
- **`MAQUETA` en `mobile/src/tema/index.js`:** margen de página, huecos entre secciones, entre
  tarjetas y de los formularios. Son elecciones de token, como `.main` y `.page` de la web, y no
  tokens nuevos del design system: las pantallas los usan en vez de repetir valores.
- **Los tokens no cambian:** el fallo era qué token usaba cada sitio, y cambiarlos alteraría la web.
- **Mismas capas que la web** cuando la web logra un efecto con CSS (el primario: el degradado del
  borde debajo del cristal translúcido), en lugar de una aproximación.

**Alternativas descartadas:** subir los valores de los tokens; retocar a ojo pantalla a pantalla.

**Consecuencias:** un cambio de maquetación en la web (p. ej. el margen de `.main`) se refleja a
mano en `MAQUETA`. Las barras flotantes siguen a 16 del borde, como en la web. Detalle en
`docs/bloques/12e-espaciados-app.md`.

## 0066 — Modelo del bloque 13: músculos, carga, series y peso corporal

Fecha: 2026-12-04 · Estado: vigente · Bloque: 13a

**Contexto:** el bloque 13 (recoger, mostrar y, más adelante, predecir) necesita datos que hoy no
existen: qué músculos trabaja cada ejercicio, cómo se interpreta el peso apuntado, qué series son de
calentamiento, cuándo se hizo cada una y el peso corporal a lo largo del tiempo. Las decisiones de
fondo (D1–D11) están en `docs/bloques/13-datos-y-volumen.md`; esta entrada recoge el modelo y lo
que se decidió al implementarlo.

**Decisión:**
- **Ejercicio:** `musculos` (`[{ musculo, factor }]`, 1 o 0,5; reglas en `compartido/musculos.js`),
  `cargaPorLado`, `sumaPesoCorporal`, `marca` y `perfilResistencia`, todos opcionales. Los presets
  traen músculos y carga (`DETALLES_POR_PRESET`), y `npm run migrar:musculos` se los pone a los
  ejercicios ya clonados que no tengan mapa.
- **Serie:** `tipoSerie` (hoy solo `calentamiento`, que no cuenta en el 1RM) y `completadaEn`.
- **Peso corporal:** colección `PesoCorporal` (`{ userId, fecha, kg }`, uno por día, índice único) y
  `User.peso` como copia del último registro. El día se guarda a las 00:00 UTC. El peso del alta es
  el primer registro; `npm run migrar:peso` crea el de los usuarios anteriores, fechado en su
  `createdAt` (el peso solo se podía poner al registrarse).
- **1RM de dominadas y fondos:** peso corporal + lastre, con el peso de la fecha de la sesión (el
  último registro anterior, o el primero si la sesión es anterior a todos). La sesión guarda
  `sumaPesoCorporalSnapshot`. Sin registros de peso, `mejor1RM` es null. Añadir, cambiar o borrar
  un registro recalcula, en una transacción, el 1RM de las sesiones afectadas y sus récords;
  `npm run migrar:1rm` hace lo mismo con el historial anterior.

**Alternativas descartadas:** un array de pesos dentro de `User` (crece sin límite); el día en la
zona del usuario (complica el modelo sin cambiar ningún resultado); leer `sumaPesoCorporal` del
ejercicio en cada cálculo (cambiar la opción reinterpretaría todo lo apuntado); 1RM 0 sin registros
de peso (pintaría un cero en el progreso).

**Consecuencias:** el cliente muestra la fecha de un registro de peso en UTC. Si alguien apuntaba
su peso entero en las dominadas, la migración le doblaría el 1RM: la simulación lo cuenta antes de
aplicar. Las cuatro migraciones se ejecutan en producción con David, en el orden de
`docs/bloques/13-datos-y-volumen.md`.

## 0067 — Los músculos de los presets salen de sus acciones articulares

Fecha: 2026-12-04 · Estado: vigente · Bloque: 13a-bis · Desarrolla: 0066

**Contexto:** el primer mapa de músculos de los presets (0066) se decidió ejercicio a ejercicio y
salía incoherente: el peso muerto sumaba erectores que solo sujetan, y dos ejercicios que mueven las
mismas articulaciones tenían mapas distintos. No existe un estudio con un mapa ejercicio → músculos,
así que hace falta un método escrito.

**Decisión:**
- **Base por niveles:** cómo se cuentan las series, el método fraccionado (1 primario, 0,5
  secundario; Pelland et al.); qué músculo es primario o secundario, la biomecánica; las
  excepciones, estudios de entrenamiento.
- **Tabla fija de acciones** en `compartido/acciones.js`: 15 acciones articulares, cada una con su
  motor principal y sus asistentes. La rotación del tronco (motor: abdomen) se añadió para el
  russian twist.
- **Cada preset declara sus acciones:** 1 o 2 principales y las secundarias. `derivarMusculos`
  calcula el mapa: primario = motor de las principales; secundario = asistentes de las principales
  y motores de las secundarias. Los asistentes de las secundarias no cuentan.
- **Regla de los isométricos, sin excepciones:** un músculo que solo sujeta no cuenta. El peso muerto
  no suma erectores ni espalda alta, la plancha y la plancha lateral se quedan sin mapa (cuentan en
  Core) y en la rueda solo cuenta el dorsal (el abdomen sujeta, el hombro se mueve).
- **Regla de los biarticulares:** un músculo que se acorta en una articulación mientras se alarga
  en la otra no cuenta. Se aplica a isquios y gemelos, los dos grupos casi enteros biarticulares:
  fuera los isquios de la sentadilla, la prensa, la búlgara, las zancadas y el peso muerto, como
  en Kubo et al. (2019), donde 10 semanas de sentadilla no hicieron crecer los isquios. Bíceps,
  tríceps y cuádriceps tienen cabezas de una sola articulación y no entran; que los jalones hacen
  crecer los flexores del codo lo confirma Gentil et al. (2015).
- **Excepciones, solo con estudio:** una. Bourne et al. (2017): la extensión de cadera con la
  rodilla estirada hizo crecer los isquios, así que en el peso muerto rumano son primarios.
- **Límites:** como mucho 5 músculos y al menos 1 primario. Se quita el "como mucho 2 primarios":
  cuántos hay sale de las acciones.
- **Preset nuevo, "Extensión lumbar en banco 45°"** (`extension-lumbar`), para que los erectores
  tengan su ejercicio: es la variante con flexión y extensión de la columna. Con la espalda recta,
  los erectores son isométricos y el ejercicio es de glúteo e isquios.

**Limitación aceptada: un solo motor por acción.** El papel de un músculo cambia con el ángulo de la
articulación, y la tabla no lo recoge. En los fondos en paralelas, el hombro pasa de extensión a
neutro: es flexión del hombro, cuyo motor es el deltoides anterior, así que el mapa queda en
tríceps y deltoides anterior primarios y el pecho secundario, aunque con el tronco inclinado el
pecho trabaje más. Afinarlo exigiría acciones por rango de ángulo, sin estudios que digan dónde
cortar.

**Alternativas descartadas:** decidir cada mapa a mano (lo que salió incoherente); contar los
estabilizadores (inflan el volumen de erectores y abdomen); copiar el mapa de otra app (ninguna lo
publica con respaldo).

**Consecuencias:** un preset nuevo solo declara acciones y la prueba de los presets comprueba que
su mapa sale del método y cumple los límites. El usuario puede editar el mapa de cualquier
ejercicio (13b). `migrar:musculos` aún no se ha ejecutado en producción, así que ningún usuario
tiene los mapas de 0066.

Referencias: Pelland et al., metaanálisis de dosis-respuesta del volumen (método fraccionado);
Kubo, Ikebukuro y Yata (2019), Eur J Appl Physiol 119:1933-1942; Bourne et al. (2017), Br J Sports
Med 51:469-477; Gentil, Soares y Bottaro (2015), Asian J Sports Med.

## 0068 — Descripción de los ejercicios: ficha del preset en el servidor y notas del usuario

Fecha: 2026-12-04 · Estado: vigente (se implementa en el 13b) · Bloque: 13 (D12)

**Contexto:** un mismo ejercicio se puede hacer con técnicas distintas, y la técnica cambia qué
músculos trabajan. El mapa de músculos (0067) asume una variante concreta (la extensión lumbar con
la columna en movimiento, por ejemplo), y el usuario no tiene dónde verlo ni dónde apuntar sus
propios detalles.

**Decisión:**
- **Ficha del preset:** texto nuestro, igual para todos y de solo lectura, en `server/data/` por
  `presetId`. El servidor la añade al ejercicio solo en el detalle (`GET /api/exercises/:id`), no en
  la lista, que se pide en muchas pantallas; no se copia en cada ejercicio.
  Estructura fija: `variante` (la técnica que asume el mapa de músculos), `tecnica[]` (3-4 puntos),
  `errores[]` (2-3), el perfil de resistencia (D11) cuando lo haya y `referencias[]` solo si se
  apoya en un estudio. No lleva los músculos: salen del mapa.
- **Notas del usuario:** `exercise.descripcion`, opcional, hasta 1000 caracteres. Es la única
  descripción de los ejercicios propios e importados.
- **Interfaz:** en Lite, la variante y la técnica; en Pro, la ficha entera; las notas, en los dos.
  En la ficha del ejercicio y plegada en la sesión activa.
- **Redacción:** Claude prepara las 59 fichas y David las revisa antes del commit.

**Alternativas descartadas:** copiar la ficha en cada ejercicio (una migración por cada cambio de
texto); guardarla en `compartido/` (cambiar un texto exigiría una versión nueva de la app); un
bloque de Markdown libre (la web y la app lo pintarían distinto, y no se podría reutilizar por
campos en las páginas públicas del bloque 17).

**Consecuencias:** las fichas son contenido mantenido en el repo, con su prueba (todos los presets
con ficha válida). Queda para el 13b qué hacer si el usuario cambia el tipo de un ejercicio de
preset.

## 0069 — El estado de los bloques vive en el frontmatter de su página; se deja GitHub Projects

Fecha: 2026-12-06 · Estado: vigente · Bloque: 0 · Desarrolla: 0016

**Contexto:** el estado de los bloques estaba en un tablero privado de GitHub Projects y, a la
vez, en una línea `Estado:` de texto en cada página de `docs/bloques/`. Eran dos fuentes que se
contradecían (bloques pendientes sin página, títulos viejos en el tablero), y Obsidian, donde David
lee `docs/`, no podía mostrar el estado como un tablero porque las páginas no tenían propiedades.

**Decisión** (de David):
- **El estado de cada bloque vive en el frontmatter de su página**, con siete claves siempre
  presentes, aunque estén vacías: `id` (texto), `titulo`, `estado` (`pendiente` | `en curso` |
  `cerrado` | `aplazado`), `orden` (posición en el roadmap, solo en pendientes y en curso),
  `inicio`, `cierre` (fechas) y `tags: [bloque]`.
- **Se deja GitHub Projects.** David lo archiva a mano cuando el tablero de Obsidian esté
  comprobado.
- **La página de un bloque se crea al planificarlo, no al cerrarlo.** Los bloques pendientes o
  aplazados sin plan tienen una ficha mínima que enlaza al roadmap o a la visión.
- **Los pasos del bloque van en su página como lista de tareas** (`- [ ]`) y se marcan al
  terminarlos: el estado por paso que llevaba el tablero no se pierde.
- **Las vistas de Obsidian son locales:** `docs/*.base`, los Canvas y las notas generadas están en
  `.gitignore`. Al repo solo va el contenido: las páginas y su frontmatter.

**Alternativas descartadas:**
- *Seguir con GitHub Projects:* dos fuentes de estado que hay que mantener a la vez, y no se ve
  en Obsidian.
- *Una web propia para el tablero:* otro proyecto que mantener y más gasto de uso.

**Consecuencias:** el estado cambia en el mismo commit que la página del bloque, y en GitHub se
ve como una tabla encima del título. Arrastrar una tarjeta en el kanban de Obsidian solo cambia
`estado`: `inicio`, `cierre` y `orden` se rellenan a mano (o con `/wrap-up`, bloque D). La regla
del tablero de `CLAUDE.md` pasa a referirse al frontmatter.

## 0070 — Revisión biomecánica: planos, regla de la escápula y perfiles por longitud del músculo

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: 0067

**Contexto:** antes de escribir las fichas (D12), David revisó el método de 0067 y la lista de
perfiles de resistencia. Había cuatro problemas:
- la tabla juntaba extensión y aducción del hombro, que van en planos distintos;
- la retracción de la escápula contaba cuando solo acompañaba a una acción del hombro;
- la "elevación de piernas colgado" asumía una técnica que su nombre no decía;
- los nombres de los perfiles se confundían con los de la curva de fuerza.

**Decisión:**
- **Tabla de acciones con su plano** (sagital, frontal, transversal) y un grupo escapulotorácico.
  - Extensión del hombro (sagital) y aducción (frontal) van por separado, las dos con el dorsal de
    motor. La extensión suma el deltoides posterior de asistente.
  - Nombres: aducción horizontal (sinónimo, flexión horizontal) y abducción horizontal. El tronco
    pasa a columna: flexión, extensión, rotación y flexión lateral.
  - Acciones nuevas que hoy no usa ningún preset: elevación escapular, flexión y abducción de
    cadera, y rotaciones externa e interna del hombro. Las que hace un músculo fuera de los 16
    (manguito, iliopsoas) tienen el motor vacío: describen el ejercicio pero no dan primario.
- **Regla de la escápula:** el movimiento de la escápula que acompaña a una acción del hombro no
  cuenta. Solo cuenta cuando es la acción buscada: la retracción en remos, pájaros y face pull; la
  elevación en encogimientos. Las dominadas y el jalón, con agarre ancho y en aducción, dejan de
  sumar espalda alta.
- **Variante en el nombre:** el preset `elevacion-piernas` asume la retroversión pélvica (flexión de
  la columna, abdomen primario) y pasa a llamarse **"Crunch inverso colgado"**. Sin retroversión
  solo se flexiona la cadera, y su motor, el iliopsoas, no está entre los 16.
- **Definición de los 16 músculos** (qué músculos reales incluye cada uno), en
  `compartido/musculos.js` y en D2. "Gemelos" se muestra como "Pantorrilla (gemelos y sóleo)", con
  el mismo valor interno.
- **Perfiles por la longitud del músculo:** `alargado`, `medio`, `acortado` y `constante`.
  - "Ascendente", "descendente" y "campana" significan curva de fuerza en la literatura, y con ese
    sentido salían al revés: la sentadilla es "ascendente".
  - El perfil (dónde hace más palanca la carga) no es la longitud a la que trabaja el músculo. Por
    eso la extensión de tríceps sobre la cabeza es "medio".

**Alternativas descartadas:**
- **Contar la retracción en todos los tirones:** infla la espalda alta en cada dominada y cada
  jalón.
- **Mantener los nombres de los perfiles y explicarlos:** chocan con el uso de la literatura.
- **Cambiar el `presetId` de la elevación:** rompe las sesiones, los pictogramas y las
  equivalencias. Basta con el nombre.

**Consecuencias:**
- Cambian 7 mapas: dominadas y jalón (sin espalda alta); los remos con mancuerna, en máquina y en
  polea baja, el pullover y la rueda (más el deltoides posterior).
- `migrar:musculos` actualiza en producción los ejercicios cuyo mapa es exactamente el anterior de
  su preset. Hoy son todos, porque aún no hay interfaz para editarlos.
- `migrar:nombres-preset` renombra solo los que conservan el nombre anterior exacto.
- No hace falta migrar los perfiles: en producción nadie tenía el campo (comprobado en solo
  lectura).
- La regla de los biarticulares quita la pantorrilla y los isquios enteros, aunque el sóleo y la
  cabeza corta del bíceps femoral sean monoarticulares. Hoy no cambia ningún mapa.

## 0071 — El perfil de resistencia de los presets se aplica al clonar, no en camposDePreset

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: 0070

**Contexto:** la lista de perfiles de los presets (D11, `PERFIL_POR_PRESET`) tenía que llegar a las
cuentas nuevas y a las existentes. `camposDePreset` ya reunía lo que sale de un preset (músculos y
carga), pero también es lo que escribe `migrar:musculos` en producción.

**Decisión:** el perfil se añade en `documentoDePreset` (el clonado) y en su propia migración,
`migrar:perfiles`, y no dentro de `camposDePreset`. Así `migrar:musculos` nunca toca el perfil, y
cada migración escribe un solo campo con su propio filtro de "pendiente".

**Alternativas descartadas:** *meterlo en `camposDePreset`*: al relanzar `migrar:musculos`, en los
ejercicios sin músculos escribiría también el perfil y pisaría el que hubiera elegido el usuario
(p. ej., quien quitó los músculos pero eligió un perfil).

**Consecuencias:** quien añada un campo derivado del preset decide en cuál de los dos sitios va: en
`camposDePreset` si debe migrarse junto con los músculos, o aparte con su propia migración.

## 0072 — Campo ausente = nunca se rellenó; null o [] = sin clasificar a propósito

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: 0071

**Contexto:** `migrar:musculos` y `migrar:perfiles` rellenan los ejercicios de preset cuyo campo no
existe. Pero la API, al quitar el perfil o vaciar los músculos, también borraba el campo
(`|| undefined`), así que "lo quitó el usuario" y "nunca se rellenó" quedaban iguales en la base.
Relanzar una migración con la interfaz del 13b ya publicada pisaría la decisión del usuario, y la
sesión de producción dependía de hacerse antes de esa interfaz.

**Decisión** (de David):
- **Campo ausente:** nunca se rellenó. Es lo único que rellenan las migraciones.
- **`perfilResistencia: null` o `musculos: []`:** sin clasificar o sin detallar a propósito. La API
  guarda eso al quitar el valor, y ninguna migración lo toca.
- Se hace en el paso de interfaz del 13b, que es el que añade la acción de quitar.
- `musculos` conserva `default: undefined` (sin eso, Mongoose crea `[]` y cada ejercicio nuevo
  nacería "vaciado a propósito"); lo vigila `models/Exercise.test.js`.

**Alternativas descartadas:**
- *Un aviso en el frontmatter del bloque y un check antes del merge:* depende de que alguien lo lea,
  no protege los relanzamientos futuros (un preset nuevo, un mapa cambiado) y rompe las 7 claves
  fijas del frontmatter (0069).
- *Un valor `'sin-clasificar'` en el enum:* más visible, pero mezcla "sin valor" con los perfiles:
  habría que quitarlo del selector, de `/api/exercises/opciones` y de los gráficos del 13d, y no
  sirve para los músculos.

**Consecuencias:**
- **Riesgo:** la diferencia entre ausente y `null`/`[]` es sutil. Si vuelve un `|| undefined` (o un
  `$unset`) al quitar un valor, la protección se rompe sin avisar. Lo vigilan las pruebas del
  controlador y del modelo.
- La web y la app tratan `null` y `[]` igual que la ausencia: "sin clasificar" y "sin detallar".
- **Lo anterior no se distingue:** desde el 13a (2026-12-04), la API de producción acepta quitar el
  perfil y vaciar los músculos borrando el campo. Ninguna interfaz los envía (ni la web ni la app),
  así que solo pudo pasar con una llamada directa a la API. Si ocurrió, esos ejercicios cuentan como
  "nunca se rellenó". No se corrige.
- La sesión de producción del 13b deja de depender del orden frente a la interfaz.

## 0073 — El modo Lite/Pro se ve siempre: control segmentado en el Perfil y pastilla junto al logo

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: D7 del bloque 13

**Contexto:** el modo (D7) cambia qué se ve en el ejercicio, el Perfil y la sesión. El primer diseño
lo elegía con dos píldoras dentro del Perfil, y fuera de él no había forma de saber en qué modo
estabas.

**Decisión** (de David):
- En el Perfil, un **control segmentado** bajo el nombre, con una línea que explica el elegido. Se
  guarda al tocar, sin botón.
- Una **pastilla del modo junto al logo**, en la cabecera móvil de la web (`CabeceraMovil`, nueva) y
  en la de iOS (`CabeceraApp`), y en la barra lateral en escritorio. Lleva al Perfil, que es donde se
  cambia. Pro en verde y Lite en gris: el verde es "todo activado", no "mejor".
- `Segmentado` es un componente común (web y app): también lo usan las pestañas del ejercicio y el
  día del registro de peso.

**Alternativas descartadas:**
- *Las dos píldoras dentro de una tarjeta:* ocupaban una tarjeta entera para una sola elección.
- *Un interruptor "Modo Pro":* esconde que Lite es una opción con nombre propio.

**Consecuencias:**
- La cabecera móvil de la web es una versión ligera de la de iOS: los botones de cada página siguen
  junto a su título y "Reportar" sigue flotando. Llevarlos a la cabecera, como en iOS, es otro paso.

## 0074 — El ejercicio en pestañas y "Qué trabaja" en la Ficha; los diseños, con las medidas reales

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: 0067, 0068

**Contexto:** con la ficha, los músculos, la carga, el perfil y las notas, el formulario del
ejercicio en una sola columna era muy largo. Además, la v2 del diseño se hizo en marcos de 16 px de
margen sin la cabecera ni la TabBar: en la web real salió apelotonada, con elementos repetidos y
colores fuera de la marca (David).

**Decisión** (de David, design system, tarjeta Ejercicio, v3.1):
- **Editar en Pro: tres pestañas** (Ficha, Músculos y Ajustes) que son **un solo formulario**:
  cambiar de pestaña no pierde nada, y Guardar va en una barra de cristal abajo que solo sale con
  cambios ("2 cambios", Descartar y Guardar). Lite y crear, en una sola columna.
- **"Qué trabaja"** (los músculos del preset por acciones articulares, 0067) va en la **Ficha**, tras
  "Cómo se hace", solo en Pro y con preset. La pestaña Músculos queda para ver y editar el mapa.
- El perfil de resistencia, como una lista de opciones de 72 px con su curva y un círculo de radio.
- **Los diseños se hacen en marcos con las medidas reales** de la web (24 px de margen en el móvil,
  la cabecera y la TabBar; 48 y 700 en escritorio), con tarjetas de cristal con el relleno de los
  widgets, 24 px entre bloques y 16 dentro. Cifras en Geist con tabular-nums, verde solo para datos
  y selección, flechas diagonales ↗/↘ en gris para variaciones neutras.

**Alternativas descartadas:**
- *Una columna con secciones plegables:* se pierde de vista lo cambiado y Guardar queda lejos.
- *"Qué trabaja" en la pestaña Músculos (v3):* repetía los músculos dos veces seguidas; en la Ficha
  explica el movimiento junto a cómo se hace.

**Consecuencias:**
- La app (`app/ejercicio.jsx` y `mobile/src/ejercicio/`) tiene las mismas secciones; la lógica sigue
  en `compartido/`.
- Al editar solo se envía lo cambiado (`camposCambiados`), necesario para 0072.

## 0075 — "Suma tu peso corporal" se puede activar sin ningún peso registrado

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b · Desarrolla: D4 del bloque 13

**Contexto:** el 1RM de un ejercicio con `sumaPesoCorporal` usa el peso del día de la sesión. Si el
usuario no ha registrado nunca su peso, no hay con qué calcularlo.

**Decisión** (de David): se permite activarlo. Hasta que haya un registro, el 1RM de esas sesiones
queda vacío (`null`, no 0), y la tarjeta "Cómo se apunta el peso" lo avisa con un enlace a
"Registrar mi peso" en el Perfil. Al registrar el primer peso, el servidor recalcula esas sesiones.

**Alternativas descartadas:**
- *Bloquear el interruptor hasta registrar un peso:* obliga a salir del formulario a mitad.
- *Pedir el peso en ese momento:* mete un segundo formulario dentro del primero.

**Consecuencias:** un ejercicio puede tener sesiones sin 1RM hasta que se registre un peso; el
progreso y los récords ya ignoran los `null`.

## 0076 — El lugar del entrenamiento es un bloque propio, el 19, justo después del 13

Fecha: 2026-12-07 · Estado: vigente · Bloque: 13b

**Contexto:** apuntar dónde se hizo cada sesión (gimnasio, casa, viaje…) se aplazó el 2026-12-04 sin
sitio en el roadmap. Sirve para filtrar el volumen y la fuerza por lugar, que son el 13d y el 13e.

**Decisión** (de David): un bloque propio, el **19**
([página](docs/bloques/19-lugar-del-entrenamiento.md)), justo después del 13: lo que filtra ya
existirá, y no se mezcla con el 13, que ya es el bloque más grande.

**Alternativas descartadas:**
- *Meterlo en el 13:* toca el modelo de la sesión y la sesión activa, y alarga un bloque ya largo.
- *Dejarlo al final del roadmap:* el filtro llegaría mucho después que las gráficas que filtra.

**Consecuencias:** los bloques que iban detrás del 13 se corren un puesto en el orden.

## 0077 — El calentamiento es un grupo al principio del ejercicio y se marca tocando el número

Fecha: 2026-12-08 · Estado: sustituida en parte por la [0079](#0079--los-calentamientos-los-define-la-rutina-y-al-terminar-se-ofrece-actualizarla) (cómo se marca, la herencia y Lite) · Bloque: 13c

**Contexto:** el 13a añadió `tipoSerie` (hoy solo `calentamiento`) y `completadaEn` a las series;
faltaba recogerlos en la sesión activa de la web y de la app. El calentamiento no cuenta para el 1RM,
los récords ni el volumen.

**Decisión** (de David, diseño SesionActiva aprobado en el artefacto):
- **Cómo se marca:** un toque en el número de la serie la pasa entre las normales y el calentamiento;
  con VoiceOver, una acción de la fila.
- **Cómo se ve:** el calentamiento va siempre **delante, en su propio grupo**, con los rótulos
  "Calentamiento" y "Series" y cada grupo numerado por su cuenta. Sin calentamiento, la tarjeta queda
  como antes. El detalle de la sesión muestra los mismos grupos.
- **La vez anterior** empareja calentamiento con calentamiento y normal con normal, cada uno por su
  orden (`previous-sets` devuelve el tipo).
- **Al empezar** se añaden delante tantos calentamientos como hubo la vez anterior; las series de la
  rutina no cambian. Solo en un ejercicio sin tocar: si la respuesta llega con algo hecho, nada.
- **En Lite** no se marca (`tipoSerie` en `FIJAS_EN_LITE`); lo ya marcado se ve igual.
- **El resumen** cuenta todas las series hechas, también los calentamientos.
- **`completadaEn`** se apunta al marcar y se quita al desmarcar; la hora la pone la pantalla, no el
  reducer, para que siga siendo puro.

**Alternativas descartadas:**
- *Una "C" en el lugar del número (C, 1, 2, 3):* fue el primer diseño; solo con una letra no se
  entendía qué era.
- *Escribir "Cal." en la columna del número:* había que ensanchar la columna y estrechar peso y reps a
  375 px.
- *Heredar por posición* (la 1.ª serie de la rutina pasa a calentamiento): con los grupos, quitaba
  series de trabajo.

**Consecuencias:** una serie cambia de sitio al pasar de grupo, así que la pantalla sigue las series
por su id (el descanso de la web, que iba por posición, ahora también). La Live Activity dice
"calentamiento 1" o "serie 2".

## 0078 — Cristal "sobre negro" en la app: el de iOS solo en la navegación, el resto como la web

Fecha: 2026-12-08 · Estado: vigente · Bloque: 13c (a petición de David, fuera del plan)

**Contexto:** el cristal de la app (opción B del 12c) pintaba dos halos de color detrás de cada
pantalla para que se notara. A David no le convencía el fondo verde; quería el efecto de las barras de
iOS sobre negro.

**Decisión** (de David, tarjeta Cristal aprobada en el artefacto):
- Fondo negro liso, sin halos (`FondoLuz` y los tokens `color-glow-*` fuera).
- **Cristal de iOS** (`color-glass-nav`, contorno de luz vertical `color-glass-border`) solo en la
  barra de pestañas, `BotonIcono` círculo y el selector de modo Lite/Pro. En la barra, la pestaña
  elegida es un hueco oscuro (`color-glass-nav-selected`); en el selector, Pro elegido va como el
  botón primario y Lite como una lente con el contorno de luz.
- **El resto como `.glassCard` de la web:** tarjetas, widgets, crono, MiniSesion y descanso con
  `color-glass` y borde liso `color-border`; lo que está en marcha o completo (también el ejercicio
  4/4), con el verde tenue de la web (`color-border-accent-soft`, 35 %).

**Alternativas descartadas:**
- *El cristal nativo de iOS 26 (Liquid Glass):* dependencia nueva y compilación nativa, solo iOS 26, y
  Apple lo reserva para la navegación, no para tarjetas de una lista. Se puede probar más adelante en
  la barra de pestañas.
- *El cristal de iOS en todo:* las tarjetas se veían pesadas; David prefirió las de la web.

**Consecuencias:** quitados `color-glass-border-active`, `color-glass-active` y `color-glow-*`. La web
sigue escribiendo a mano el verde de ActiveSession y MiniSession (pendiente de pasar al token).

## 0079 — Los calentamientos los define la rutina y, al terminar, se ofrece actualizarla

Fecha: 2026-12-08 · Estado: vigente · Bloque: 13c-bis

**Contexto:** al usar el 13c, a David no le convenció marcar el calentamiento tocando el número
([0077](#0077--el-calentamiento-es-un-grupo-al-principio-del-ejercicio-y-se-marca-tocando-el-número)):
el calentamiento es parte del plan, no algo que se decide serie a serie.

**Decisión** (de David, diseño SesionActiva y Rutina aprobado en el artefacto):
- **La rutina define los calentamientos:** por ejercicio, `numCalentamientos` (0–10) y
  `descansoCalentamientoSegundos` (60 s por defecto), con valores por defecto para no migrar.
- **En la sesión** se añaden de los dos tipos ("+ Serie", "+ Calentamiento"), vacías, al final de su
  grupo; cada tipo usa su descanso. Se quitan tocar el número y la herencia de la vez anterior.
- **Al terminar (D9, adelantada del 13f):** tras guardar, si la sesión difiere de la copia del plan
  guardada al empezar (`sesion.plan`, `indicePlan` en cada ejercicio), un diálogo lista los cambios
  (añadidos, quitados, reemplazados, orden y número de series y calentamientos presentes) y pregunta
  "Actualizar la rutina" o "Mantener la original"; cerrarlo es mantenerla. El descanso no cuenta.
  Lógica pura en `compartido/cambiosRutina.js`.
- **En Lite** los calentamientos no se ven en ningún sitio, pero se conservan: si una petición no
  los manda, el servidor guarda los que tenía la rutina (`utils/calentamientosRutina.js`; también
  protege de versiones viejas de la app).

**Alternativas descartadas:**
- *Tocar el número* (0077) y *heredar de la vez anterior:* lo primero no convenció y lo segundo
  sobra si la rutina ya lo dice.
- *Comparar con la rutina de hoy:* pudo editarse durante el entreno; lo que importa es lo planeado.
- *"Guardar como rutina nueva" y "Solo esta vez" (D9 original):* David quiso solo dos opciones.
- *Copiar peso y reps en la serie añadida:* chocaba con el atajo de repetir (0029).

**Consecuencias:** `ConfirmDialog` no cambia; la web tiene `CambiosRutina` con sus estilos y el
`Dialogo` de la app admite una lista. Una sesión empezada antes del 13c-bis no trae `plan` y no
ofrece cambios.

## 0080 — Editar una sesión del historial: la sesión activa en modo edición

Fecha: 2026-12-08 · Estado: vigente · Bloque: 13-4c

**Contexto:** el historial era de solo lectura. Para corregir errores y marcar como calentamiento
las series antiguas (que el volumen del 13d no debe contar), hacía falta editarlo en la web y en la
app sin perder snapshots, récords ni importaciones (D8 de la página del bloque 13).

**Decisión** (de David; diseño EditarSesion aprobado en el artefacto):
- **Servidor:** `PUT /api/sessions/:id` con el `updatedAt` leído; si ya no coincide, 409 (dentro de
  la transacción). Los ejercicios que vuelven con su `_id` y el mismo `exerciseId` conservan sus
  snapshots; los nuevos o reemplazados los toman de hoy. El servidor rehace `mejor1RM` (con el peso
  corporal de la nueva fecha) y los récords de los ejercicios de antes y de después; `importacion`
  se conserva. `POST` y `PUT` comparten `construirEjercicios`.
- **Pantalla:** la de la sesión activa en "modo edición", con el mismo reducer y lo propio en
  `compartido/edicionSesion.js`. Sin crono, check ni descanso; fecha, hora y duración (horas y
  minutos) se escriben; una columna **Tipo** (solo Pro) pasa una serie a calentamiento o al revés.
  Una serie sin reps no se envía. No se ofrece "¿Actualizar la rutina?".
- **Sin cobertura (app)** no se guarda: se avisa y lo editado sigue en pantalla.
- **Borrador:** en la web, en `localStorage` (reemplazar y añadir son otra página); en la app, en un
  archivo, que se recupera al volver a pulsar el lápiz de esa sesión si la app se cerró a medias.
- El diálogo de terminar dice "Se guardará en el historial".

**Alternativas descartadas:**
- *Un `PATCH` por serie:* muchas peticiones y recalcular récords en cada una.
- *Que gane el último en escribir:* con web y app a la vez se perderían cambios.
- *Tocar el número para cambiar el tipo* (como en el 13c): no convenció (0079); la columna cabe
  porque al editar no están el check ni el descanso.
- *Un selector nativo de fecha en la app:* una dependencia nativa más para dos campos.
- *Abrir la app directamente en la edición tras un cierre* (como la sesión en curso): más intrusivo y
  con casos raros si a la vez hay una sesión en curso.

**Consecuencias:** `ReplaceExercise` (web) y `elegir` (app) sirven también para la edición; el
detalle y la lista de la app se recargan tras guardar (`src/sesion/edicion.js`). `useAvisoSalir` de
la app admite `alDescartar`. La cola sin cobertura sigue siendo el bloque 14.

## 0081 — Volumen en Inicio: una sección fija con un periodo común y la media semanal

Fecha: 2026-12-08 · Estado: vigente · Bloque: 13d

**Contexto:** con los músculos de cada ejercicio (13a/13b) y los calentamientos marcados (13c),
faltaba enseñar el volumen: cuántas series efectivas recibe cada músculo, qué ejercicios las suman,
el tonelaje y el reparto por perfil de resistencia, en la web y en la app.

**Decisión** (de David; tarjeta Volumen aprobada en el artefacto y revisada el mismo día):
- **Dónde:** en Inicio, con pastillas **Resumen · Volumen** (Fuerza llegará en el 13e). Solo en Pro;
  en Lite, Inicio sigue como antes. Volumen tiene un **orden fijo** (no son widgets) y Editar solo
  existe en Resumen. La pastilla elegida va en la URL en la web y se recuerda mientras la app está
  abierta.
- **Qué cuenta:** las series de fuerza que no son calentamiento y tienen reps; el primario suma 1 y
  el secundario 0,5. Músculos y perfil, del ejercicio de hoy (no de un snapshot). Un ejercicio sin
  mapa va a "Sin detallar", por su grupo; uno borrado no cuenta (0020).
- **Referencia orientativa 10–20 series a la semana:** gris por debajo, verde dentro, blanco por
  encima; nunca rojo. Los 16 músculos siempre. Escala 0 · 10 · 20 · 25+, guías en 10 y 20 que cruzan
  las filas y, junto a la cifra, lo que falta o sobra (−4, +1).
- **Un periodo para toda la sección:** Semana (con flechas, de lunes a domingo en la zona del
  usuario) o 4S · 3M · 6M · 1A, que son las N semanas **completas** anteriores. Con un rango, las
  series son la **media semanal** (lo único comparable con la referencia), el perfil su reparto y el
  tonelaje el total. Como mucho un año.
- **Servidor:** `GET /api/estadisticas/volumen?zona&semanas&semana`, calculado al leer
  (`server/utils/volumen.js`) con el índice `{ userId, fecha }`; trae también el tonelaje del periodo
  (con la convención de carga, D3). Los textos y estados, en `compartido/volumen.js`.

**Alternativas descartadas:**
- *Volumen como widgets del Dashboard:* la sección se lee de arriba abajo y los widgets de tamaño
  fijo no caben a los 16 músculos con su detalle.
- *Guardar el volumen agregado:* músculos y perfil se editan, y cada cambio obligaría a rehacerlo.
- *Total del rango en vez de la media:* no se puede comparar con una referencia semanal.
- *Contar la semana en curso en los rangos:* a medias, bajaría la media.
- *Un selector de rango por tarjeta, o fechas exactas:* más controles para lo mismo; en el móvil, un
  calendario pesa demasiado.
- *Un endpoint aparte para el tonelaje* (la primera versión, no llegó a producción): dos peticiones
  por cada cambio de periodo, con el mismo periodo.

**Consecuencias:** el seed de desarrollo pasa a torso/pierna 4 días, con calentamientos, el perfil
activado y un ejercicio sin músculos, para ver todos los estados. En la app, las guías discontinuas
van en SVG (en iOS un borde discontinuo solo sale con los cuatro lados). El 13e añadirá la pastilla
Fuerza.

## 0082 — Fuerza en Inicio y el widget Peso corporal

Fecha: 2026-12-08 · Estado: vigente · Bloque: 13e

**Contexto:** con el 1RM de cada sesión (`mejor1RM`), los récords y el peso corporal (13a/13b),
faltaba enseñar cómo evoluciona la fuerza de cada ejercicio y el peso, en la web y en la app.

**Decisión** (de David; tarjetas Fuerza y Widget aprobadas en el artefacto):
- **Sección Fuerza** en Inicio, tercera pastilla (Resumen · Volumen · Fuerza), **solo en Pro**. Una
  lista de ejercicios y el detalle del elegido; en escritorio, la gráfica principal (8 de 12
  columnas) con la lista a la derecha. En el móvil, la lista y luego el ejercicio, con una hoja para
  cambiarlo.
- **Un periodo para toda la sección: 1M · 3M (por defecto) · 6M · 1A · Total.**
- **Qué se calcula** (`server/utils/fuerza.js`, al leer): el 1RM actual, el mejor de las 3 últimas
  sesiones (una descarga no parece una caída); la tendencia por mínimos cuadrados, en kg/mes y en %;
  la distancia al **récord** (`Exercise.record1RM`, no "máximo"); los récords reales de 1, 3, 5, 8 y
  10 reps; la intensidad en % del mejor 1RM de ese día; el RPE medio por sesión y la fuerza
  relativa. Comparar series en **base 100**.
- **El 1RM no cambia con el RPE:** el esfuerzo va en su propia gráfica y junto al 1RM en base 100.
- **Widget Peso corporal** en el catálogo (P, M y G; por defecto M), en Lite y en Pro, en gris y
  blanco: el último registro, la tendencia de 12 semanas y la media móvil de 7 registros. Pide solo
  esas 12 semanas y lleva a la tarjeta de Perfil.
- **Modo por defecto: sigue Pro.** Se vuelve a mirar en el lanzamiento (15).

**Alternativas descartadas:**
- *Los rangos de los grupos (1S … 10A):* con una semana no hay tendencia y entre 1M y 1A faltaba lo
  que dura un bloque de entrenamiento.
- *El 1RM con reps + RIR:* el esfuerzo se enseña aparte, para ver si sube la fuerza con el mismo
  esfuerzo.
- *Un gráfico de dos ejes* para comparar: engaña según la escala; la base 100 no.
- *El último 1RM como "actual":* una sesión de descarga parecería una caída de fuerza.
- *Peso en verde o rojo:* subir o bajar de peso no es ganar ni perder.
- *Lite por defecto:* el valor se aplica al leer y cambiaría de modo a quien nunca lo eligió.

**Consecuencias:** `GET /api/estadisticas/fuerza` y `/fuerza/:exerciseId` con los índices
`{ userId, fecha }` y `{ userId, ejercicios.exerciseId, fecha }`. Las gráficas de la app usan el
mismo eje de tiempo que la web (`compartido/grafica.js`). `GET /api/peso-corporal` acepta `desde`
(ya lo hacía) y el cliente lo usa para el widget.

## 0083 — Contorno de cristal en el icono de la intro, con el fondo negro

Fecha: 2026-12-08 · Estado: vigente · Bloque: 9e

**Contexto:** David pidió un fondo algo más claro en la app y en la pantalla del icono al abrir, porque
el icono de la intro (baldosa #0d0d0d) se perdía sobre el negro.

**Decisión** (de David, tarjeta Fondo del artefacto, variante A): el fondo de la app, de la intro y
de la pantalla de arranque de iOS **siguen negros**, y la baldosa del icono, igual que antes, lleva el
**contorno de luz de la navegación** (`color-glass-border`: 1 px, luz arriba, tenue a los lados y un
reflejo abajo), por dentro del borde. Solo en la intro (web y app) y el arranque; el icono de la App
Store no cambia.

**Alternativas descartadas** (cuatro revisiones en el artefacto):
- *Un fondo de app más claro* (+6, +10, +14 sobre `surface-0`): a David le gusta el negro.
- *Contenedores más claros* (+4, +8): prefiere los de ahora.
- *Un halo o degradado detrás del icono:* no convence.
- *La intro más clara y la baldosa más oscura* (fondos `surface-1..3`, baldosas #000 y #050505): no.
- *La baldosa con el relleno de la navegación* (`color-glass-nav`) *o negra:* A cambia lo mínimo.

**Consecuencias:** `ICONO_MARCA.contorno` en `compartido/marca.js` nombra el token y el grosor, sin
copiar sus colores. La web lo pinta con un `::after` y una máscara (un borde de CSS no admite
degradados); la app, con un trazo en el SVG y el token leído con `tema/degradado.js`.
`mobile/assets/arranque.png` se regenera si cambian el icono o el token, y el arranque nuevo se ve con
la próxima compilación de TestFlight. La línea de CLAUDE.md sobre el negro de la intro sigue vigente.

## 0084 — Calendario: planificar entrenamientos y el widget Próximo entrenamiento

Fecha: 2026-12-09 · Estado: vigente · Bloque: 8c

**Contexto:** el Historial solo enseñaba lo hecho. David pidió planificar los próximos entrenamientos
en la misma pestaña y que el widget Empezar rutina dejara de apuntar a una rutina fija.

**Decisión:**
- **Modelo:** `EntrenoPlanificado { userId, fecha, workoutId, nota? }`, un documento por día. La
  fecha es el día a las 00:00 UTC. "Repetir cada semana durante N semanas" (de 2 a 12) crea copias
  normales, que se mueven o se quitan una a una. Como mucho 200 planes futuros.
- **Hecho se deduce:** un plan está hecho si ese día hay una sesión de esa rutina. No se guarda ni en
  el plan ni en la sesión (`compartido/planificador.js`). Lo que no se hizo queda en gris, nunca en
  rojo.
- **Pestaña Calendario** (web y app): Próximos, el mes con tres estados (hecho, planificado y no
  hecho) y Hechos. El día tocado se abre en una hoja. En escritorio, dos columnas de tarjetas: el mes
  y Hechos a la izquierda, el día y Próximos a la derecha (propuesta C).
- **Widget Próximo entrenamiento:** el siguiente plan del Calendario, sin elegir nada. Si no es de
  hoy, Empezar lo mueve a hoy, pero solo cuando la sesión empieza de verdad (tras la pregunta de
  sesión en curso). Sin planes, Planificar abre el Calendario en hoy. El `tipo` sigue siendo
  `empezarRutina`; los dashboards antiguos se normalizan solos (un widget y sin `workoutId`).

**Alternativas descartadas:**
- *Una regla de repetición* (tipo calendario, con excepciones): más difícil de editar y de explicar.
- *Guardar el plan en la sesión:* sobra, porque empezar desde el plan ya crea esa sesión.
- *El primer escritorio* (celdas altas con píldoras y un panel distinto): se alejaba del móvil.
- *Subir el estado de los planes a la página:* el panel del escritorio usa un portal y el contenido
  se queda en el calendario.
- *Un tipo de widget nuevo:* obligaba a migrar los dashboards; renombrar es gratis.

**Consecuencias:** borrar una rutina ya no toca el dashboard. `cargarProximos` (web y app) es lo
único que sabe qué es "lo próximo", y lo comparten Próximos y el widget. Fuera de este bloque:
recordatorios, programas de varias semanas y planes en el widget de iOS.

## 0085 — Datos en la sesión en curso: el panel de cada ejercicio

Fecha: 2026-12-09 · Estado: vigente · Bloque: 13f

**Contexto:** D10 del bloque 13: mientras se entrena, ver el récord, qué peso lo bate, la tendencia y
el volumen de la semana sin salir de la sesión. David pidió además abrir varios ejercicios a la vez.

**Decisión:**
- **Una petición por sesión:** `GET /api/sessions/contexto` (la vez anterior, los datos de cada
  ejercicio de fuerza, el volumen de esta semana y el último peso corporal) al empezar, guardada en
  la sesión. Entre series no se pide nada; al reemplazar o añadir, solo lo de los que entran.
- **El cálculo, en `compartido/panelDatos.js`**, igual en la web y la app:
  - repeticiones de hoy: las de la siguiente serie sin hacer según la vez anterior; si no hay, las
    de la última apuntada hoy; si tampoco, las de la primera serie normal de la vez anterior;
  - "para batirlo": Epley al revés, redondeado hacia arriba a 2,5 kg (1 kg con carga por lado) y
    como lastre si el ejercicio suma el peso corporal;
  - "récord hoy" es provisional: el récord oficial lo marca el servidor al guardar (0051).
- **Las mismas reglas que Inicio:** el volumen, con `cuentaParaVolumen` (`compartido/volumen.js`);
  la tendencia, con la recta de Fuerza (`compartido/fuerza.js`).
- **El panel** empieza plegado y recuerda si se dejó abierto (localStorage en la web, secure-store
  en la app), y se olvida al cerrar sesión. En Lite, solo Récord y Para batirlo.
- **Varios ejercicios abiertos** (`abiertos`, por posición, que siguen a los ejercicios al
  reordenar; `compartido/orden.js`).
- `previous-sets` se queda en el servidor para las versiones de la app en TestFlight.

**Alternativas descartadas:**
- *Pedir los datos al abrir cada ejercicio:* peticiones entre series y nada sin cobertura.
- *"Para batirlo" calculado en el servidor:* no seguiría lo que se apunta hoy.
- *Quitar `previous-sets` ya:* rompería la app instalada desde TestFlight.
- *Un solo ejercicio abierto (acordeón):* David quiere saltar entre ejercicios sin cerrarlos.

**Consecuencias:** la sesión lleva consigo todo lo que necesita, lo que deja preparado el uso sin
conexión (14). `previous-sets` se quita cuando ninguna versión instalada lo use. Con esto se cierra
el bloque 13.

## 0086 — Lugar del entrenamiento: dónde se hizo cada sesión y filtrar por él

Fecha: 2026-12-09 · Estado: vigente · Bloque: 19

**Contexto:** David entrena en sitios distintos (gimnasio, casa, de viaje) con material distinto, y
mezclarlos desfigura el volumen y la fuerza del 13. Quiere apuntar dónde se hizo cada sesión, sin
GPS, y poder mirar Volumen y Fuerza de un solo sitio.

**Decisión:**
- **Modelo:** colección `Lugar { userId, nombre }` (como mucho 20 por usuario; nombre único sin
  distinguir mayúsculas ni tildes, con un índice con collation `es`, fuerza 1) y `Session.lugarId`
  opcional, con índice parcial. El servidor comprueba que el lugar es del usuario, como con los
  ejercicios.
- **Por id y sin snapshot del nombre:** renombrar cambia el nombre en todo el historial. Quitar un
  lugar deja sus sesiones sin lugar, en la misma transacción, y no borra nada más.
- **Preferencia `lugar`**, apagada por defecto y solo en Pro (fija en Lite). Apagada no se ve nada y
  no se envía el lugar; lo guardado se conserva.
- **En la sesión:** un chip bajo la fecha que propone el lugar de la última sesión
  (`ultimoLugarId`, en `GET /sessions/contexto`: sin peticiones nuevas). En la sesión, `undefined` es
  "aún sin decidir" y `null`, "sin lugar" elegido a propósito; la propuesta no pisa lo elegido. El
  mismo chip al editar, y el lugar en el detalle.
- **Filtro** `?lugar=<id>` en Volumen y Fuerza. No se filtran los récords (`record1RM`, la marca PR,
  los récords por repeticiones ni la referencia de la intensidad): un récord es tuyo en cualquier
  sitio. Las sesiones sin lugar solo cuentan en "Todos".
- **Web y app** comparten los límites y la validación (`compartido/lugares.js`) y el reducer.

**Alternativas descartadas:**
- *`tipo` del lugar (gimnasio, casa…):* solo serviría para un icono; se puede añadir sin migrar.
- *Snapshot del nombre en la sesión, como el del ejercicio:* el lugar no cambia lo que se hizo, y
  renombrar debe verse en todo el historial.
- *GPS o lugar automático:* permisos y batería para algo que se elige con un toque.
- *Filtrar también los récords:* un récord en casa sigue siendo tu récord.
- *Aceptar en el servidor un lugar ya borrado al guardar la sesión:* el cliente lo cambia a "sin
  lugar" antes de enviar; es raro (quitarlo en otro dispositivo a mitad de sesión).

**Consecuencias:** las máquinas de cada sitio (para proponer ejercicios equivalentes al cambiar de
gimnasio) van aparte, fuera de este bloque. El uso sin conexión (14) hereda un `lugarId` que puede
crearse sin red: al hacerlo, el lugar nuevo tendrá que ir en la cola antes que la sesión.

## 0087 — Carpetas de rutinas y rutinas plantilla

Fecha: 2026-12-09 · Estado: vigente · Bloque: 16

**Contexto:** con varias rutinas por sitio (gimnasio, casa, viaje) y variantes de una misma rutina
(corta, larga, sin material), la lista de Entrenar se hace larga, y sacar una variante obligaba a
crearla desde cero. El 17 necesita además poder copiar una rutina de ejemplo.

**Decisión:**
- **Carpetas de un nivel:** colección `Carpeta { userId, nombre, orden }`, **sin límite** (decisión
  de David, como las rutinas), con el nombre único sin distinguir mayúsculas ni tildes (índice con
  collation `es`, fuerza 1, como Lugar en 0086). `Workout.carpetaId` opcional; el servidor
  comprueba que es del usuario y `null` la quita.
- **Orden de las carpetas** elegido por el usuario: `PUT /api/carpetas/orden` recibe todas las ids
  o responde 409 (otro dispositivo cambió la lista). Las rutinas de dentro, en el orden de siempre.
- **Quitar una carpeta** deja sus rutinas en "Sin carpeta", en la misma transacción.
- **Plantillas:** `POST /api/workouts/:id/copia` hace la copia en el servidor ("Torso (copia)",
  misma carpeta) y le guarda `plantillaId`, siempre la original (duplicar una copia no encadena).
  La copia es independiente: editar la plantilla no la cambia. Borrar la plantilla quita
  `plantillaId` de sus copias.
- **La lista** (`agruparPorCarpeta`, en `compartido/`): una sección por carpeta, plegable, y "Sin
  carpeta" al final solo si tiene rutinas. Sin carpetas, la de siempre. Qué secciones están
  plegadas es de cada dispositivo (`localStorage` en la web, `expo-secure-store` en la app).
- **Web y app** iguales; Lite y Pro, las dos cosas. Las sesiones, las estadísticas y el
  planificador no cambian.

**Alternativas descartadas:**
- *Subcarpetas:* más pantallas en el móvil para pocas rutinas.
- *Etiquetas (una rutina en varias):* complica la lista y "Mover a…".
- *Chips de filtro por carpeta:* esconden las demás rutinas.
- *Marca `esPlantilla`:* cualquier rutina sirve de base.
- *Duplicar en el cliente:* el servidor copia todo (también los calentamientos que Lite no ve) y
  valida.
- *Guardar las plegadas en el servidor:* en el móvil y en el ordenador se quieren distintas.

**Consecuencias:** el 17 podrá ofrecer rutinas de ejemplo para copiar con el mismo `copia`. El uso
sin conexión (14) hereda que mover y duplicar necesitan red: la cola tendrá que crear la carpeta
antes de mover la rutina a ella.


## 0088 — Volumen de un vistazo: colores, radar y grupos grandes

Fecha: 2026-12-09 · Estado: vigente · Bloque: 13g

**Contexto:** la sección Volumen de Inicio (13d) se leía músculo a músculo. El gris "por debajo" se
confundía con "sin datos", no había un resumen por grupo muscular y el reparto por perfil de
resistencia era una sola barra que no decía de qué grupo era cada parte.

**Decisión:**
- **Colores (opción A):** todo verde según cuánto se llega. Por debajo de 10, verde oscuro
  (`green-700`); dentro de 10–20, verde pleno (`chart-gain`); por encima, verde pleno hasta 20 y lo
  que sobra en blanco. Sin series, la pista vacía. Nunca rojo: no es una pérdida.
- **Los 6 grupos grandes** (Pecho, Espalda, Hombros, Brazos, Piernas y Core) son las zonas de
  `OPCIONES_MUSCULO`: agrupan la tabla, el radar y los chips del formulario de ejercicio. Solo cambia
  la etiqueta de la zona, que no se guarda en ningún documento: sin migración.
- **Radar al principio de la sección**, con la **media por músculo** de cada grupo en la escala de
  las barras (0–25) y la franja 10–20 como anillo. Tocar un grupo da su total.
- **Tabla** con una cabecera por grupo: su total (la suma de sus músculos, en unidades fraccionadas)
  y su media.
- **Reparto por perfil:** una barra al 100 % de "Todos" y otra por grupo, en el orden de la longitud
  del músculo (alargado → medio → acortado, verdes de más a menos), con constante en gris y sin
  clasificar al final.
- **Geometría en `compartido/volumen.js`** (`geometriaRadar`, `repartoPorGrupo`, total y media en
  `musculosPorZona`), con pruebas. La web y la app la pintan con **SVG propio**, no con el
  `RadarChart` de Recharts que decía el plan: la app no puede usar Recharts y así las dos se ven
  igual. En la app, los nombres de los ejes son `Pressable` encima del SVG (VoiceOver, 48 px, Geist).
- **Orden:** en el móvil, radar, tabla, perfil y tonelaje; en escritorio, radar y perfil arriba,
  luego la lista con el detalle y el tonelaje.

**Alternativas descartadas:**
- *Ámbar por debajo (opción B):* se ve antes, pero el ámbar pasaría a significar "falta" fuera de las
  gráficas.
- *Radar con el total del grupo:* Piernas (5 músculos) aplastaría a Pecho (1).
- *Matriz grupo × perfil:* no cabe bien a 375 px.
- *Un anillo por perfil:* no dice más que la barra al 100 %.

**Consecuencias:** el total de un grupo no son las series hechas: un ejercicio con dos músculos del
mismo grupo suma a los dos (la sentadilla suma 1,5 a Piernas por serie). Por eso el radar usa la
media y el total queda como dato. El 20 (intervalos) cambiará el selector del periodo de esta
sección, no lo que se pinta.

## 0089 — Intervalos de tiempo: una lista y Personalizado

Fecha: 2026-12-09 · Estado: vigente · Bloque: 20

**Contexto:** cada sitio de Inicio tenía su lista de intervalos (los grupos, Fuerza y Volumen) y los
widgets de Peso corporal y Frecuencia semanal, una ventana fija de 12 semanas. No había forma de
mirar un tramo del pasado.

**Decisión:**
- **Una lista en `compartido/periodos.js`:** 1M, 3M, 6M, 1A y Total, con la misma etiqueta y el
  mismo cálculo de fechas en la web, la app y el servidor, y **Personalizado** (`desde` y `hasta`,
  días `AAAA-MM-DD`) al final de cada selector. Volumen: Semana, 1M, 3M, 6M y 1A, sin Total.
  Frecuencia: 3M, 6M y 1A (13, 26 y 53 semanas). Peso corporal: toda la lista, 3M por defecto.
- **Widgets antiguos** con 1S, 5A o 10A se corrigen al leerlos (1S → 1M; 5A y 10A → Total): sin
  migración.
- **La hoja de fechas** (`HojaPeriodo`, hoja en la app y diálogo de 400 px en escritorio) con alto
  fijo: el mes siempre en 6 filas, la vista de año del mismo alto y el resumen en dos líneas.
  **Mandan las cajas Desde y Hasta:** el día tocado va a la activa, y tras elegir Desde la activa
  pasa a Hasta (probado por David en el iPhone). Si una fecha cruza la otra, la otra se mueve al
  mismo día. Ni días futuros ni anteriores a la primera sesión (`GET /api/estadisticas/primera`, una
  sola sesión por el índice `{ userId, fecha }`).
- **Volumen elige semanas enteras** (de lunes a domingo, sin la de hoy y como mucho 52), y la hoja lo
  avisa en su subtítulo. David prefirió mantener las semanas a calcular días sueltos.
- **Tarjeta que se toca y tiene menú** (Peso corporal, Grupo): la tarjeta es un contenedor con un
  botón que la cubre y el menú encima, en la web y en la app.
- **`Hoja` de la app solo se desplaza si su contenido no cabe:** si no, el `ScrollView` se quedaba
  los toques que se movían un poco y los días no respondían.
- Sin librerías nuevas: el mes es el de `ElegirDia`.

**Alternativas descartadas:**
- *Listas distintas por sección:* es lo que se quería quitar.
- *"Últimos N días":* lo cubren los atajos y no deja mirar un tramo del pasado.
- *Campos de fecha nativos:* en iOS, una dependencia, y no enseñan el rango.
- *Dos toques seguidos en el mes (inicio y fin):* con las cajas se ve qué fecha cambia.
- *Volumen sin límite o con días sueltos:* se calcula al leer y crece con el historial; los días
  sueltos romperían la media semanal.

**Consecuencias:** la app nueva necesita el servidor del 20 desplegado (rangos nuevos y
`/estadisticas/primera`). El peso corporal se carga desde el primer día que pida algún widget
(`todo` con Total) y solo hay un widget de cada tipo por Dashboard.

## 0090 — Tonelaje por ejercicio: el total y el cambio frente al periodo anterior

Fecha: 2026-12-10 · Estado: vigente · Bloque: 13h

**Contexto:** la tarjeta "Tonelaje por ejercicio" de Volumen solo ordenaba kg: no decía si eran
muchos o pocos ni si subían, y su dato ("La semana", "Total · …") no explicaba qué se mide.

**Decisión:**
- **El total del periodo** ("86.650 kg movidos") y su cambio frente al **periodo anterior del mismo
  largo**, con los kg de entonces. La cabecera dice las fechas.
- **Cada fila con su cambio en %**: "nuevo" si no se hizo en el anterior. Los que solo se hicieron en
  el anterior suman al total anterior, pero no tienen fila.
- **Color (David):** verde si sube y rojo tonal si baja, como el cambio de Fuerza; "nuevo" y "0 %", en
  gris.
- **Al tocar un ejercicio**, una hoja (diálogo en escritorio) con sus kg por semana del periodo y del
  anterior (2N semanas, entre 12 y 104: se ve de dónde sale el %), la media y la mejor semana.
- **Servidor:** lee el doble de semanas, como mucho 104 (dos años con 1A): sigue siendo un tope fijo
  y solo los campos que cuentan. La misma respuesta de `/api/estadisticas/volumen` trae todo:
  `tonelaje` sigue siendo la lista de filas (con `anterior` y `semanas`) para no romper las apps de
  antes, y lo nuevo va en `tonelajeTotal`. La app nueva, con un servidor de antes, oculta el cambio.
- **Textos y % en `compartido/volumen.js`**, con pruebas; los kg, con el punto de los miles también
  con 4 cifras.

**Alternativas descartadas:**
- *Pedir cada ejercicio al tocarlo:* espera y código de más, cuando las sesiones ya se leen.
- *Guardar el tonelaje calculado:* los ejercicios son editables (carga por lado, peso corporal); se
  calcula al leer, como el resto del 13.
- *Comparar con el mismo periodo del año anterior:* con poco historial no hay dato.
- *Cambio neutro (blanco o gris):* el 13g decidió "nunca rojo" para las series por debajo de 10, pero
  aquí el dato sube o baja como un activo.

**Consecuencias:** con 1A, Volumen lee dos años de sesiones en vez de uno. Una semana de descarga se
ve en rojo, a propósito: la gráfica de la hoja enseña por qué.
