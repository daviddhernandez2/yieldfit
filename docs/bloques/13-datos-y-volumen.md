---
id: "13"
titulo: "Datos de entrenamiento y volumen"
estado: cerrado
orden:
inicio: 2026-12-02
cierre: 2026-12-09
tags: [bloque]
---
# Bloque 13 — Datos de entrenamiento y volumen

[← Índice](../README.md)

**Estado:** plan cerrado el 2026-12-04, sin preguntas abiertas.

- Absorbe el **4c — Editar sesiones**, que pasa a ser un paso de este bloque.
- El contexto de producto (usuario objetivo, principios, bloques siguientes) está en
  [vision.md](../vision.md).

## Qué se quiere (David, 2026-12-02 a 2026-12-04)

La visión de la app se divide en tres funciones: **recoger** los datos, **mostrarlos** y
**predecirlos**. Ahora toca **recoger y mostrar**. La predicción queda para más adelante, pero lo
que se recoja ahora tiene que servirle.

Peticiones concretas:

- Una sección de **volumen de entrenamiento**.
- Aprovechar mejor el **1RM**.
- **Editar el historial.**
- **Marca de la máquina** en el ejercicio, editable.
- **Músculos editables** en el ejercicio.
- **Perfil de resistencia** en el ejercicio (alargado, medio, acortado o constante; D11). En
  volumen se ve cuánto se usa cada perfil.
- En el **perfil**, elegir **qué datos registrar**.
- **Registro de peso corporal** en el perfil. Se ve en gráficas del Dashboard y se compara con el 1RM
  o con cualquier otra serie, para calcular la relación entre ambos.
- En la **sesión activa**, un panel de **stats** por ejercicio: PR, tendencia y volumen semanal.
- Si la sesión cambia respecto a la rutina, que la app **ofrezca aplicar los cambios a la rutina**.

**Quitado del plan por decisión de David (2026-12-04):**

- **Drop sets:** les falta consistencia, no hay una forma clara de contarlos.
- **Leer los calentamientos al importar de Strong:** la importación del 7b se queda como está.
- **Pedir el peso corporal al empezar la sesión:** es poco práctico. Lo sustituye el registro de
  peso (D4).

## De dónde partimos (revisión del repo, commit `ae4cb3f`)

| Dato | Dónde está hoy | Lo que falta |
|---|---|---|
| Peso × reps por serie | `Session.ejercicios[].sets[]` | — |
| RPE por serie | `set.rpe` (5c, 0056), opcional | No entra en el cálculo del 1RM (correcto por ahora) |
| 1RM estimado | `mejor1RM` se precalcula al guardar (Epley, `compartido/unaRM.js`); el récord va en `record1RM`, en el ejercicio | Con `peso: 0` (dominadas, fondos) da 0: **esos ejercicios no tienen 1RM** |
| Grupo muscular | `Exercise.grupoMuscular`, un valor de 7 | "Brazos" mezcla bíceps y tríceps, y "Piernas" mezcla cuádriceps e isquios; no hay secundarios |
| Tipo de serie | No existe | Los calentamientos inflan el volumen |
| Convención de carga | No existe | Una mancuerna de 30 kg cuenta como 30 kg en el tonelaje, no como 60 |
| Peso corporal | `User.peso`, un único valor actual | No hay histórico |
| Momento de cada serie | Solo `duracionSegundos` de la sesión | No hay descanso real ni densidad |
| Marca de máquina | No existe | — |
| Perfil de resistencia | No existe | — |
| Editar una sesión | No hay `PUT`: "las series no se editan nunca" | Todo el 4c |
| Cambios de la sesión frente a la rutina | Lo añadido en la sesión "solo vale para esta sesión"; la rutina no cambia y nada lo avisa | Ofrecer aplicarlos |

## Decisiones

Cada una irá a `DECISIONS.md` en el paso que la implemente.

### D1 — Tipo de serie: `set.tipoSerie`

- **Valor único de momento:** `'calentamiento'`. Una serie sin el campo es una serie normal.
- **Por qué sin campo = normal:**
  - No hay que migrar las sesiones antiguas.
  - El documento no crece en la mayoría de las series.
  - Es el mismo patrón que `esPR`.
- **Se guarda como enum, no como booleano:** si vuelve el drop u otro tipo, basta con añadir un
  valor, sin migrar nada.
- **Efecto en los cálculos:** el calentamiento no cuenta ni en el volumen, ni en las series
  efectivas, ni en el 1RM.
- **Descartado:**
  - **"Fallo":** ya es RPE 10, sería el mismo dato dos veces.
  - **Drop (de momento):** le falta consistencia.

### D2 — Músculos editables: `exercise.musculos: [{ musculo, factor }]`

Revisada el 2026-12-04 porque el mapa de los presets salía incoherente: cada ejercicio se decidía
caso a caso.

**En qué se basa, por niveles:**

| Nivel | Qué decide | Base |
|---|---|---|
| 1. Cómo se cuentan las series | Primario 1, secundario 0,5 | **Ciencia:** el método fraccionado, con el que mejor ajustó el metaanálisis de dosis-respuesta de Pelland et al. (comparó contar todo 1, contar solo lo directo y fraccionado) |
| 2. Qué músculo es primario o secundario en cada ejercicio | El mapa | **Biomecánica:** qué músculos mueven las articulaciones del ejercicio. No existe un estudio con un mapa ejercicio → músculos; ninguna app lo tiene publicado con respaldo |
| 3. Excepciones | Casos concretos | **Estudios de entrenamiento**, cuando existen. Por ejemplo, Kubo et al. (2019): con la sentadilla crecieron glúteo, aductores y cuádriceps, pero no los isquios |

**La consistencia sale de un método escrito, no de decidir cada ejercicio.**

1. **Tabla fija de acciones articulares** en `compartido/acciones.js` (revisada el 2026-12-07,
   [0070](../../DECISIONS.md)). Para cada acción, su plano, su motor principal y sus asistentes.
   Motor "—": el músculo que la hace no está entre los 16; la acción describe el ejercicio pero no
   da primario.

   | Acción | Plano | Motor principal | Asistentes |
   |---|---|---|---|
   | Flexión del hombro | Sagital | Deltoides anterior | Pecho |
   | Extensión del hombro | Sagital | Dorsal | Deltoides posterior |
   | Aducción del hombro | Frontal | Dorsal | — |
   | Abducción del hombro | Frontal | Deltoides lateral | — |
   | Aducción horizontal (flexión horizontal) | Transversal | Pecho | Deltoides anterior |
   | Abducción horizontal | Transversal | Deltoides posterior | — |
   | Rotación externa del hombro | Transversal | — (infraespinoso, redondo menor) | Deltoides posterior |
   | Rotación interna del hombro | Transversal | — (subescapular) | Pecho, dorsal, deltoides anterior |
   | Retracción escapular | Escapulotorácica | Espalda alta | — |
   | Elevación escapular | Escapulotorácica | Espalda alta | — |
   | Flexión del codo | Sagital | Bíceps | Antebrazo |
   | Extensión del codo | Sagital | Tríceps | — |
   | Flexión de cadera | Sagital | — (iliopsoas) | Cuádriceps (recto femoral) |
   | Extensión de cadera | Sagital | Glúteo | Isquios, aductores |
   | Abducción de cadera | Frontal | Glúteo (medio y menor) | — |
   | Extensión de rodilla | Sagital | Cuádriceps | — |
   | Flexión de rodilla | Sagital | Isquios | Pantorrilla |
   | Flexión plantar | Sagital | Pantorrilla | — |
   | Flexión de la columna | Sagital | Abdomen | — |
   | Extensión de la columna | Sagital | Erectores | — |
   | Rotación de la columna | Transversal | Abdomen | — |
   | Flexión lateral de la columna | Frontal | Abdomen | Erectores (cuadrado lumbar) |

   **Qué preset usa cada acción del dorsal:** aducción, las dominadas y el jalón (asumen agarre
   ancho); extensión, el pullover, los remos y la rueda.

2. **Cada preset declara sus acciones:**
   - 1 o 2 **principales**: las que el ejercicio busca cargar.
   - Las **secundarias**: las demás acciones dinámicas del movimiento.
3. **El mapa se deriva por código:**
   - Primario = motor principal de las acciones principales.
   - Secundario = asistentes de las acciones principales y motores de las secundarias.
4. **Regla de los isométricos, sin excepciones:** un músculo que solo sujeta no cuenta. Por eso el
   peso muerto no suma erectores ni espalda alta.
   - Los erectores se trabajan con extensión de la columna: se añade el preset **Extensión lumbar
     en banco 45°** (su pictograma queda pendiente).
5. **Regla de los biarticulares:** si un músculo se acorta en una articulación mientras se alarga
   en la otra, su longitud apenas cambia y no cuenta. Es el caso de los isquios en la sentadilla,
   y coincide con Kubo et al. (2019).
6. **Excepciones por estudio:** cada una va en un comentario con su referencia. Sin estudio no hay
   excepción.
7. **Regla de la escápula** ([0070](../../DECISIONS.md)): el movimiento de la escápula que
   acompaña a una acción del hombro no cuenta. Solo cuenta cuando es la acción buscada: la
   retracción en remos, pájaros y face pull; la elevación en encogimientos. Por eso las dominadas y
   el jalón no suman espalda alta.
8. **Variante que asume el mapa:** cuando la técnica cambia los músculos, el preset asume una
   variante y su nombre o su ficha (D12) lo dicen. La extensión lumbar asume la columna en
   movimiento; el **Crunch inverso colgado** (antes "Elevación de piernas colgado", mismo
   `presetId`), la retroversión pélvica: sin ella, solo se flexiona la cadera y el motor es el
   iliopsoas, que no está entre los 16.

**Límites:**

- **Tamaño del mapa:** como máximo 5 músculos. El número de primarios sale del método, no se fija
  aparte.
- **Validación en el servidor:** al menos 1 primario.

**Lista de músculos (16):**

- Sigue el patrón `value/label` de `OPCIONES_GRUPO_MUSCULAR` (0024).
- Es el nivel al que existen las referencias de volumen.
- **Qué incluye cada uno** (`DEFINICION_MUSCULO` en `compartido/musculos.js`; una prueba comprueba
  que coincide con la lista del servidor):

  | Músculo | Músculos reales |
  |---|---|
  | Pecho | Pectoral mayor (porciones clavicular y esternocostal) |
  | Dorsal | Dorsal ancho y redondo mayor |
  | Espalda alta | Trapecio (superior, medio e inferior) y romboides |
  | Erectores (lumbar) | Erector de la columna (iliocostal, longísimo y espinoso), multífidos y cuadrado lumbar |
  | Deltoides anterior, lateral y posterior | Cada porción del deltoides |
  | Bíceps | Bíceps braquial y braquial |
  | Tríceps | Tríceps braquial (tres cabezas) y ancóneo |
  | Antebrazo | Braquiorradial y los flexores y extensores de la muñeca y los dedos |
  | Cuádriceps | Recto femoral y vastos lateral, medial e intermedio |
  | Isquiotibiales | Bíceps femoral (cabezas larga y corta), semitendinoso y semimembranoso |
  | Glúteo | Glúteo mayor, medio y menor |
  | Aductores | Aductor mayor, largo y corto, pectíneo y grácil |
  | Pantorrilla (gemelos y sóleo) | Gastrocnemio y sóleo. El valor interno sigue siendo `gemelos` |
  | Abdomen | Recto abdominal y oblicuos externo e interno |

- **Fuera de los 16:** manguito rotador, iliopsoas, serrato anterior, pectoral menor y tibial
  anterior.
- **Simplificación aceptada:** la regla de los biarticulares quita la pantorrilla y los isquios
  enteros, aunque el sóleo y la cabeza corta del bíceps femoral cruzan una sola articulación. Hoy no
  cambia ningún mapa: ningún preset declara a la vez flexión plantar y extensión de rodilla, y en la
  sentadilla Kubo et al. (2019) respaldan quitar los isquios.

**Qué cambia en lo ya hecho (13a):**

- `DETALLES_POR_PRESET` pasa a declarar **acciones** en lugar de músculos. Los músculos se derivan
  con una función pura, y una prueba comprueba que todos los presets salen del método.
- **Hay que hacerlo antes de ejecutar `migrar:musculos` en producción**, que todavía no se ha
  ejecutado.

**Lo que no cambia:**

- **El usuario puede editar el mapa** de cualquier ejercicio a mano (13b). El método solo rellena
  los presets.
- **No sustituye a `grupoMuscular`.**
- **Ejercicios sin mapa:** cuentan como "sin detallar" en su grupo.
- **Sin snapshot en la sesión.**

### D3 — Convención de carga: dos booleanos en el ejercicio

- **`cargaPorLado`:** el peso que se apunta es el de una mancuerna o el de un lado.
  - El tonelaje se multiplica por 2.
  - El 1RM sigue siendo por lado, que es como lo compara quien entrena.
- **`sumaPesoCorporal`** (dominadas, fondos):
  - `peso` pasa a significar el lastre.
  - La carga real es peso corporal + lastre, con el peso corporal que dicta D4.
  - Así **se arregla el 1RM de estos ejercicios**.
- **Valores por defecto:** `false` en los dos. Los presets traen el suyo.
- **Descartado:** un `factorCarga` numérico libre. Es más flexible, pero también más fácil de
  equivocarse.

### D4 — Peso corporal: registro en el perfil

**Modelo:**

- **Colección nueva `PesoCorporal`:** `{ userId, fecha, kg }`.
  - Índice único `userId` + `fecha` (día): un registro por día. Si se registra otra vez el mismo
    día, sustituye al anterior.
- **`User.peso` pasa a ser una copia del último registro.**
  - Solo la escribe el servidor, igual que `record1RM`.
  - Guardar el peso desde el perfil crea el registro de hoy.
- **Migración:** el `User.peso` actual se convierte en el primer registro, fechado en el
  `updatedAt` del usuario.
- **Descartado:**
  - **Un array dentro de `User`:** crece sin límite, en contra del principio de historial escalable.
  - **Pedir el peso al empezar la sesión:** es poco práctico.

**Qué peso corresponde a una sesión:**

- **Regla:** el último registro **en la fecha de la sesión o antes**, en escalón.
- **Sesiones anteriores al primer registro:** usan el primero y se marcan como aproximadas.
- **Sin ningún registro:** los ejercicios con `sumaPesoCorporal` no tienen 1RM, como hoy.
- **Descartado:** interpolar entre registros, porque inventa un dato que no se ha medido.

**Efecto en el 1RM guardado:**

- El `mejor1RM` de los ejercicios con `sumaPesoCorporal` depende del peso corporal.
- Al añadir, editar o borrar un registro, el servidor recalcula `mejor1RM` y los récords de esos
  ejercicios, desde la fecha del registro hasta el siguiente. Lo hace con `recalcularRecords`.
- El coste está acotado: solo afecta a dominadas, fondos y ejercicios similares.

**También hay que tocar:**

- **Borrar cuenta:** añadir la colección a `scripts/lib/coleccionesUsuario.js`.
- **Privacidad:** el peso es un dato de salud.
  - Actualizar `docs/privacidad.md`.
  - Tenerlo en cuenta en la etiqueta de privacidad de App Store.

### D5 — Momento de cada serie: `set.completadaEn: Date`

- La sesión activa ya tiene el evento "completada"; solo hay que guardar la hora.
- **Siempre, en silencio:** no cuesta nada al usuario.
- **Para qué sirve:** es la base del descanso real, la densidad y el temporizador de la app.
- **Cuándo no existe:** en las series importadas y en las añadidas al editar el historial.

### D6 — Marca de máquina: `exercise.marca`

- **Formato:** texto libre, opcional, hasta 40 caracteres.
- **Dónde se edita y se ve:** en el formulario del ejercicio; se muestra bajo el nombre.
- **Cuándo se ofrece el campo:** solo con los tipos Máquinas, Máquinas de discos y Poleas. Si el
  tipo cambia, el valor se conserva.
- **Va en el ejercicio, no en la sesión:** el 1RM de un press en Hammer y en Technogym no son
  comparables. Si entrenas en dos gimnasios con máquinas distintas, son dos ejercicios.
- **Autocompletado:** con las marcas que el usuario ya ha escrito.
- **Sin snapshot:** corregir una errata debe verse en todo el historial.
- **Descartado:**
  - **Marca por sesión:** mezclaría máquinas en la misma curva.
  - **Lista cerrada de marcas:** hay demasiadas.

### D7 — Qué datos registrar: preferencias en el perfil

**Cómo funciona:**

- Amplía `User.preferencias`, que hoy solo tiene `esfuerzo`, con el mismo patrón.
- Se cambian con `PUT /api/auth/me/preferencias`.
- Los valores por defecto se aplican al leer, sin migración.

| Preferencia | Valores | Qué cambia |
|---|---|---|
| `esfuerzo` (ya existe) | no / RPE / RIR | El campo de esfuerzo por serie |
| `tipoSerie` | sí / no (por defecto **sí**) | Poder marcar una serie como calentamiento en la sesión activa |
| `perfilResistencia` | sí / no (por defecto **no**) | El campo del formulario del ejercicio y la gráfica de perfiles en Volumen |

**Reglas:**

- **Una preferencia oculta campos, nunca borra datos.** Lo registrado antes se conserva y se sigue
  mostrando.
- **Las estadísticas se adaptan.** Sin tipo de serie, todas las series cuentan como normales, y
  Volumen lo avisa en una línea.

**El modo, Lite o Pro** ([vision.md](../vision.md#dos-modos-lite-y-pro), 2026-12-04):

- **`preferencias.modo`:** `'lite'` | `'pro'`. Los usuarios actuales pasan a Pro, para no quitarles
  nada de lo que ya usan.
- **Por defecto, Pro** también en las cuentas nuevas (David, 2026-12-04). **Se revisa al cerrar el
  13e**, cuando Lite ya tenga sus estadísticas de volumen y de fuerza.
- **Dónde se cambia:** en el perfil, con dos píldoras Lite y Pro (tarjeta Perfil del design system).
- **Calentamientos en Lite:** se decide en el 13c.
- **En Lite, las demás preferencias de la tabla toman valores fijos y no se muestran.** Se guardan
  los valores de Pro para recuperarlos al volver.
- **Se implementa en el 13b** con el resto de preferencias. Qué se muestra en cada modo se decide
  pantalla a pantalla en cada paso (13b–13f), siguiendo la tabla de vision.md.

**Qué no tiene preferencia:**

- **`completadaEn`:** no cuesta nada al usuario.
- **La marca:** es del ejercicio.
- **El peso corporal:** se registra en el perfil y su widget es opcional. Quien no quiera ver su
  peso, no añade el widget.

### D8 — Editar el historial (el antiguo 4c)

- **Endpoint:** `PUT /api/sessions/:id`.
- **Qué se puede editar:**
  - Fecha, duración y notas.
  - Ejercicios: añadir, quitar y reordenar.
  - Series: peso, reps, RPE y tipo; también añadir y quitar.
- **El servidor recalcula; el cliente no envía nada calculado:**
  - El `mejor1RM` de cada ejercicio.
  - `recalcularRecords` sobre la unión de los ejercicios de antes y de después. Ya se usa al borrar
    y al guardar con fecha atrasada.
- **Una sola validación:** la de crear sesión pasa a una función compartida por `POST` y `PUT`.
- **Sesiones importadas:**
  - Se pueden editar.
  - Conservan `importacion` (clave y lote), así que no se vuelven a importar ni se rompe "deshacer
    importación".
- **Conflictos web/app:**
  - El `PUT` envía el `updatedAt` que leyó.
  - Si ya no coincide, responde 409 y el cliente avisa en vez de pisar el cambio.
- **UI:** la de la sesión activa en "modo edición", reutilizando el reducer de
  `compartido/sesionActiva.js`, en la web y en la app.
- **Descartado:**
  - **Un `PATCH` por serie:** son muchas peticiones y habría que recalcular los récords en cada una.
  - **Que gane el último en escribir:** con la web y la app a la vez se perderían cambios.

### D9 — Aplicar a la rutina los cambios de la sesión

> Hecha en el 13c-bis ([0079](../../DECISIONS.md)), con dos opciones: "Actualizar la rutina" y
> "Mantener la original". Lo de abajo es el planteamiento inicial.

**Cuándo se ofrece:** al pulsar "Terminar", si la sesión difiere de su rutina se abre una hoja (no
una notificación push) que lista las diferencias:

- Ejercicios añadidos, quitados o reemplazados.
- Cambios en el orden.
- Cambios en el número de series.

**Opciones de la hoja:**

- **Actualizar la rutina.**
- **Solo esta vez** (opción por defecto): no cambia nada.
- **Guardar como rutina nueva.**

**Detalles:**

- **No se comparan pesos ni reps:** no forman parte de la rutina, y la "serie anterior" (bloque 5)
  ya los recuerda.
- **La lógica es una función pura** `diferenciasConRutina(rutina, sesion)`, en `compartido/` y con
  pruebas.
- **No se ofrece al editar el historial (D8):** corregir el pasado no es cambiar el plan.

**Descartado:**

- **Actualizar la rutina sin preguntar:** un cambio puntual, como una máquina ocupada, estropearía
  el plan.
- **Preguntar en cada cambio durante la sesión:** interrumpe el entreno.

### D10 — Stats en la sesión activa

Un panel plegable por ejercicio, debajo de la serie anterior (bloque 5):

| Dato | Para qué sirve al encarar la serie |
|---|---|
| **PR:** récord de 1RM y mejor marca real en el rango de reps de hoy | Saber qué hay que batir |
| **Para batir el PR:** el peso que lo bate a las reps previstas (Epley a la inversa) | Un objetivo concreto |
| **Tendencia del 1RM:** últimas 6–8 sesiones, mini gráfica y % | Saber si toca apretar o mantener |
| **Volumen semanal del músculo:** series efectivas de esta semana frente a la banda de referencia | Saber si falta o sobra volumen |

**Cómo se carga:**

- **Una sola petición al empezar la sesión** para todos los ejercicios. Se guarda en el estado de la
  sesión, así que no hay llamadas entre series, y deja el panel listo para el modo sin conexión
  (bloque 14).
- **Mientras entrenas**, el panel se actualiza en el cliente con `compartido/unaRM.js`. El récord
  oficial lo decide el servidor al guardar.
- **Depende de los cálculos de 13d y 13e.**

### D11 — Perfil de resistencia: `exercise.perfilResistencia`

- **Valores:** `'alargado' | 'medio' | 'acortado' | 'constante'` (renombrados el 2026-12-07; antes
  `ascendente`, `descendente`, `campana` y `plano`, sin datos guardados que migrar).
  - Es opcional; sin el campo, el ejercicio queda sin clasificar.
  - Sigue el patrón `value/label`, servido desde `/api/exercises/opciones`.
- **Por qué se renombraron:** "ascendente", "descendente" y "campana" ya significan **curva de
  fuerza** en la literatura, y con ese sentido salían al revés: la sentadilla es "ascendente" como
  curva de fuerza (eres más fuerte arriba) y aquí era "descendente". Nombrar el perfil por la
  longitud del músculo no se presta a confusión.

| Perfil | Etiqueta | Ejemplos (orientativos, editables) |
|---|---|---|
| Alargado | Más duro con el músculo estirado | Aperturas, sentadilla, curl predicador |
| Medio | Más duro a mitad del recorrido | Curl de pie, extensión de tríceps sobre la cabeza |
| Acortado | Más duro con el músculo contraído | Hip thrust, elevaciones laterales |
| Constante | Parecido en todo el recorrido | Poleas; máquinas con leva |

**Perfil de resistencia no es longitud a la que trabaja el músculo:**

- El **perfil** dice en qué punto del recorrido la carga hace más palanca sobre el primario.
- La **longitud a la que trabaja** es el tramo de longitudes que recorre el músculo, y depende
  también de las otras articulaciones.
- Ejemplo: la extensión de tríceps sobre la cabeza tiene perfil **medio** (abajo el antebrazo
  cuelga vertical y no hay palanca; el pico llega con el antebrazo horizontal), pero la cabeza larga
  trabaja estirada en todo el recorrido porque el hombro está flexionado.
- La app guarda el perfil. La longitud no se guarda.

**Por qué va en el ejercicio:**

- El perfil depende del implemento, y en YieldFit cada implemento ya es un ejercicio distinto.
- No lleva snapshot, igual que los músculos.

**Simplificación aceptada:** el perfil describe al **músculo primario**. En un ejercicio
multiarticular cada músculo puede tener un perfil distinto, pero modelarlo así multiplica el
trabajo de clasificar sin un uso claro.

**Presets:** la lista, aprobada por David el 2026-12-07, está en `PERFIL_POR_PRESET`
(`server/data/exercisePresets.js`): se aplica al clonar y, a los ejercicios existentes, con
`npm run migrar:perfiles`. ⚠ marca los que dependen de la máquina o de cómo se coloca la polea: el valor es el más común.

| Perfil | Presets |
|---|---|
| Alargado (22) | Press banca e inclinado (barra y mancuernas), aperturas, fondos en paralelas, flexiones, peso muerto, curl predicador ⚠, extensión de tríceps en polea, press francés, fondos en banco, sentadilla, sentadilla frontal, búlgara, prensa, curl femoral tumbado ⚠ y sentado ⚠, rumano, zancadas, crunch abdominal, rueda abdominal |
| Medio (10) | Dominadas, jalón al pecho, pullover en polea ⚠, extensión lumbar en banco 45°, press militar con barra y con mancuernas ⚠, curl con barra, con mancuernas y martillo, extensión de tríceps con mancuerna |
| Acortado (8) | Remo con barra y con mancuerna, elevaciones laterales con mancuernas, frontales, pájaros, extensión de cuádriceps ⚠, hip thrust, crunch inverso colgado |
| Constante (10) | Cruces en polea ⚠, press en máquina de pecho ⚠ y de hombros ⚠, remo en máquina ⚠, remo en polea baja, elevaciones laterales en polea ⚠, face pull, curl en polea ⚠, elevación de talones, crunch en polea |
| Sin perfil (9) | Los 6 de cardio, plancha frontal y lateral (isométricas) y russian twist (la gravedad apenas se opone al giro) |

El perfil es la palanca sobre el primario, no dónde te atascas: en el press banca cuesta más un poco
por encima del pecho, pero la palanca sobre el hombro es máxima abajo.

**Press militar, de alargado a medio** (David, 2026-12-07, al revisar su ficha): el pico de palanca
llega cuando la barra pasa por delante de la cara, que es cuando más lejos queda del hombro. Que el
deltoides esté más estirado abajo es longitud de trabajo, no perfil, igual que en la extensión de
tríceps sobre la cabeza. Con mancuernas lleva ⚠: con los codos muy abiertos se acerca a alargado.

**Qué se muestra (13d):**

- El reparto de las series efectivas por perfil, en total y por músculo, con los factores
  fraccionados. Por ejemplo: "pecho: 70 % alargado, 30 % constante".
- Los ejercicios sin perfil cuentan como "sin clasificar".
- Se muestra la distribución, pero no se recomienda ningún reparto.

**Descartado:**

- Un perfil por serie.
- Un perfil por músculo dentro del ejercicio.

### D12 — Descripción de los ejercicios: ficha del preset y notas del usuario

Decidida por David el 2026-12-04. **Motivo:** un mismo ejercicio se puede hacer con técnicas
distintas, y la técnica cambia qué músculos trabajan y cómo. La extensión lumbar lo demuestra: con la
espalda recta, los erectores no se mueven y el ejercicio es de glúteo e isquios.

**Dos capas:**

1. **Ficha del preset:**
   - **Qué es:** un texto escrito por nosotros, el mismo para todos los usuarios y de solo lectura.
   - **Dónde vive:** en el servidor, en `server/data/`, por `presetId`. El servidor la añade al
     ejercicio **solo en el detalle** (`GET /api/exercises/:id`), no en la lista: la lista se pide en
     muchas pantallas y 59 fichas la harían varias veces más pesada.
   - **No se copia** en el documento de cada usuario: corregir o mejorar una ficha llega a todos sin
     migrar nada y sin una compilación nueva de la app.
   - **Descartado:** copiarla en cada ejercicio (habría que migrar cada vez que cambia el texto) y
     meterla en `compartido/` (cambiar el texto obligaría a subir una versión nueva de la app).
2. **Notas del usuario:**
   - **Campo `exercise.descripcion`:** opcional, editable, hasta 1000 caracteres.
   - **Ejemplos:** "agarre en V", "asiento en el agujero 4", "en este gimnasio el pin se atasca".
   - **Es la única descripción** de los ejercicios creados por el usuario o importados.

**Contenido de cada ficha**, corto y siempre con la misma estructura:

- **Variante que asume:** la técnica sobre la que está hecho el mapa de músculos. Por ejemplo: "con
  flexión y extensión de columna; si lo haces con la espalda recta, trabaja glúteo e isquios y
  puedes editar los músculos".
- **Técnica clave:** 3 o 4 puntos.
- **Errores comunes:** 2 o 3 puntos.
- **Perfil de resistencia y por qué** (D11), cuando esté asignado.
- **Referencias,** solo cuando la ficha se apoye en un estudio. Por ejemplo, el rumano con Bourne
  et al. (2017).

**Lo que no lleva:** los músculos. Se muestran a partir del mapa (D2), para que no haya dos fuentes
que puedan contradecirse.

**Formato y redacción:**

- **Datos estructurados:** campos `variante`, `tecnica[]`, `errores[]` y `referencias[]`, no un
  bloque de Markdown libre. Así la web y la app los pintan igual.
- **Reutilización:** las mismas fichas servirán para las páginas públicas de ejercicios del bloque 17
  (SEO).
- **Redacción:** Claude prepara las 59 fichas y David las revisa antes del commit, igual que la lista
  de perfiles de resistencia. En español, de momento.

**En la interfaz (13b):**

- **Lite:** variante y técnica clave. **Pro:** la ficha completa. **En los dos:** las notas del
  usuario.
- **Dónde se ve:** en la ficha del ejercicio, y plegada en la sesión activa, junto al panel de
  stats (D10).

**Cuándo no se muestra la ficha** (David, 2026-12-04):

- **Sola:** si el tipo del ejercicio ya no es el del preset, con una línea que lo explica y "Mostrar".
- **A mano:** "Ocultar ficha", con un campo booleano en el ejercicio (`fichaOculta`). Hace falta
  además de lo anterior porque un cambio de técnica (barra a mancuernas en un ejercicio propio, otro
  agarre) no siempre cambia el tipo.

**Pasos:** el 13a-bis no toca nada; todo va en el 13b.

## Qué se mostrará

### Volumen (13d)

- **Series efectivas por músculo y semana**, en unidades fraccionadas y con una banda de referencia
  orientativa de 10–20 series. Indica si estás por debajo, en rango o por encima.
- **Tendencia semanal** de series por músculo en las últimas 8–12 semanas.
- **Tonelaje por ejercicio**, con el selector de rango de los grupos (9).
- **Frecuencia por músculo:** días por semana.
- **Reparto por perfil de resistencia (D11)**, si la preferencia está activa.
- **Fase 2:** mapa corporal de la semana.

### Fuerza y peso corporal (13e)

- **Tendencia del 1RM**, en kg/mes y en %.
- **Drawdown:** el % por debajo del máximo histórico.
- **Récords por rango de reps:** 1, 3, 5, 8 y 10RM reales.
- **Distribución de intensidad**, en % del 1RM vigente.
- **Widget "Peso corporal"** en el catálogo del Dashboard (9d): el peso y su media móvil de 7
  registros.
- **Comparar series en base 100:** cada serie empieza en 100 al inicio del rango, como al comparar
  activos en bolsa.
  - Se construye sobre una forma común de serie temporal `{ id, etiqueta, unidad, puntos }` que
    vale para el 1RM, los grupos, el volumen y el peso.
  - **Descartado:** el gráfico de dos ejes, que engaña según la escala.
- **Fuerza relativa** (1RM / peso corporal) como serie derivada.
- **Decidido en el 13e (David, 2026-12-08):** el 1RM **no** usa reps + RIR. El esfuerzo se enseña
  aparte, en su propia gráfica y junto al 1RM en base 100, para ver si sube la fuerza con el mismo
  esfuerzo.

### Cómo se calcula

- **Solo se guardan datos base.** Lo derivado lo calcula el servidor.
- **Los agregados semanales se calculan al leer**, apoyados en el índice por usuario y fecha. Como
  los músculos, la carga y el perfil son editables, un agregado guardado habría que invalidarlo en
  cada edición.
- **Si al medir con `explain` resulta lento** con años de historial, se precalcula con
  invalidación, como en el bloque 4.

## Pasos (en este orden)

Cada paso tiene su commit, pasa las pruebas de todo el repo y David lo confirma antes del
siguiente.

- [x] **13a-bis — Antes de migrar en producción:** el mapa de los presets por acciones articulares (D2) y el preset Hiperextensiones.
- [x] **13a — Modelo (solo servidor)** (en `app-movil`)
   - Esquemas de D1–D6 y D11, y opciones de músculos y perfiles en `/api/exercises/opciones`.
   - Validación de los límites de músculos.
   - Mapa de músculos y carga de los 59 presets, y script `npm run migrar:musculos`.
   - Modelo `PesoCorporal`, copia en `User.peso` y migración del peso actual.
   - 1RM con peso corporal en `compartido/unaRM.js`, recálculo al cambiar un registro de peso, y
     recálculo general con `migrar-1rm` y `migrar:pr`.
   - Borrar cuenta.
   - Pruebas, `DECISIONS.md` y `docs/modelo-datos.md`.
- [x] **13b — Ejercicio y perfil (web y app)** (2026-12-07; decisiones 0072–0076)
   - Formulario del ejercicio: músculos (primarios y secundarios), carga, marca con autocompletado
     y perfil de resistencia (si la preferencia está activa).
   - Perfil: preferencias de D7, y registro e historial de peso.
   - Lista de perfiles de los presets, revisada por David.
   - Descripción de los ejercicios (D12): campo `descripcion` y su validación; archivo de fichas y
     su prueba (todos los presets con ficha y estructura válida); ficha y notas en la web y en la
     app. David revisa el contenido de las fichas antes del commit.
   - El modo Lite/Pro (D7).
   - Activar o desactivar `sumaPesoCorporal` en un ejercicio con historial: actualizar
     `sumaPesoCorporalSnapshot` en sus sesiones y recalcular su 1RM y sus récords, con el mismo
     mecanismo que al cambiar un registro de peso (`utils/pesoCorporal.js`).
   - `docs/privacidad.md`.
- [x] **13c — Recoger en la sesión activa (web y app)** (plan aprobado y cerrado el 2026-12-08;
  [0077](../../DECISIONS.md) y [0078](../../DECISIONS.md))
   - Marcar una serie como calentamiento.
   - `completadaEn`.
   - Decisiones de David:
     - **Cómo se marca:** tocar el número de la serie la pasa entre las normales y el
       calentamiento; con VoiceOver, una acción de la fila. El calentamiento va en su propio grupo,
       siempre al principio, con los rótulos "Calentamiento" y "Series" y cada grupo numerado por su
       cuenta (una "C" sola no se entendía; diseño aprobado el 2026-12-08).
     - **En Lite** no se marca (`tipoSerie` fijo en Lite); lo ya marcado se conserva.
     - **La vez anterior** empareja calentamientos con calentamientos y normales con normales.
     - **Al empezar** se añaden delante tantas series de calentamiento como hubo la vez anterior;
       las series de la rutina no cambian.
     - **El resumen** ("12 series") cuenta todas las hechas; el volumen del 13d no cuenta los
       calentamientos.
   - Pasos:
     - [x] Diseño en el artefacto (SesionActiva, web e iOS), aprobado por David.
     - [x] Fuera del plan, a petición de David: el cristal de la app "sobre negro" (tarjeta
       Cristal), sin el fondo de halos; el de iOS solo en la barra de pestañas y los botones
       redondos, y el resto como la tarjeta de la web.
     - [x] `compartido/`: alternar el tipo, `completadaEn` al completar, el envío, la numeración,
       la vez anterior por tipo y la herencia al empezar, con pruebas.
     - [x] Servidor: `previous-sets` devuelve `tipoSerie`.
     - [x] Web: sesión activa y detalle de la sesión.
     - [x] App: sesión activa y detalle de la sesión.
     - [x] Cierre: DECISIONS, esta página y NOW.md.
- [x] **13c-bis — Calentamientos desde la rutina y cambios a la rutina (D9)** (plan aprobado y
  cerrado el 2026-12-08, [0079](../../DECISIONS.md); sustituye en parte al 13c, que no convenció a
  David al usarlo)
   - Decisiones de David:
     - **La rutina define los calentamientos:** por ejercicio, cuántos y su propio descanso (60 s por
       defecto), junto a las series y su descanso.
     - **En la sesión** se añaden series de los dos tipos ("+ Serie" y "+ Calentamiento"). Se quitan
       tocar el número para cambiar el tipo y la herencia de la vez anterior.
     - **D9 se adelanta del 13f:** al terminar, si la sesión difiere de la rutina, una hoja lista los
       cambios y pregunta "Actualizar la rutina" o "Mantener la original". Se compara con una copia
       del plan guardada al empezar, cuentan las series presentes (hechas o no) y el descanso
       ajustado con −15/+15 no es un cambio.
     - **En Lite** los calentamientos no se ven en ningún sitio (rutina, sesión, detalle y cambios),
       pero se conservan: actualizar la rutina mantiene los que tenía.
   - Pasos:
     - [x] Diseño en el artefacto (SesionActiva y Rutina), aprobado por David el 2026-12-08: el pie
       "+ Serie", "+ Calentamiento" y "Reemplazar"; el diálogo solo con las dos opciones (cerrarlo es
       mantener la original); hasta 10 calentamientos por ejercicio.
     - [x] Servidor: `Workout` con `numCalentamientos` (0–10) y `descansoCalentamientoSegundos` (60 s
       por defecto), con pruebas. Si una petición no los manda (Lite o una app vieja), se conservan
       los de la rutina (`utils/calentamientosRutina.js`).
     - [x] `compartido/`: sesión desde la rutina con calentamientos, copia del plan (`plan` e
       `indicePlan`), "+ Calentamiento", descanso por tipo y `cambiosRutina.js`, con pruebas; fuera el
       alternar y la herencia. La serie añadida entra vacía, como siempre (el diseño decía copiar la
       última: chocaba con el atajo de repetir).
     - [x] Web: formulario de rutina, sesión activa ("+ Calentamiento", descanso por tipo y el
       diálogo `CambiosRutina` tras guardar) y detalle de la sesión (en Lite, sin calentamientos).
     - [x] App: rutina, sesión activa ("+ Calentamiento", descanso por tipo y "¿Actualizar la
       rutina?" con el diálogo de siempre, que ahora admite una lista) y detalle de la sesión.
       Comprobado contra `yieldfit-dev` con una cuenta temporal (borrada en el `finally`).
     - [x] Cierre: DECISIONS (0079, sustituye partes de 0077), esta página y NOW.md.
- [x] **13-4c — Editar el historial (web y app), con D8.** (cerrado el 2026-12-08; decisión 0080) Va antes de mostrar para poder marcar los
   calentamientos antiguos.
   - Decisiones de David (2026-12-08):
     - **Pasar una serie a calentamiento (o al revés):** una columna "Tipo" en cada fila, solo al
       editar y solo en Pro. Cabe porque en modo edición no están el check ni la pastilla del
       descanso.
     - **Sin check de completada ni descanso** al editar: en el historial todas están hechas.
     - **Sin cobertura (app)** no se edita: se avisa y no se guarda (la cola es el bloque 14).
     - **El diálogo de terminar** dice "Se guardará en el historial" (antes, "y no podrás editarla").
   - Pasos:
     - [x] Diseño en el artefacto (EditarSesion: el botón en el detalle y el modo edición), aprobado
       por David; la duración se escribe en horas y minutos.
     - [x] Servidor: `construirEjercicios` compartido por `POST` y `PUT` (los ejercicios que ya
       estaban, por su `_id`, conservan sus snapshots), `PUT /api/sessions/:id` con el 409 por
       `updatedAt` dentro de la transacción y el recálculo de 1RM, récords y peso corporal.
       Comprobado contra `yieldfit-dev` (cuentas temporales borradas en el `finally`).
     - [x] `compartido/`: `edicionSesion.js` (de sesión guardada a estado editable con el mismo
       reducer, lo que se envía al editar y los campos de fecha, hora y duración) y las acciones
       `cambiarTipoSerie` y `editarDatos`, con pruebas. Una serie sin reps no se envía.
     - [x] Web: el lápiz en el detalle y la página `EditSession` (`/history/:id/edit`), con el
       borrador en `localStorage` para que reemplazar y añadir (la misma `ReplaceExercise`, en
       `/history/:id/edit/replace/:index` y `/add`) no pierdan lo editado.
     - [x] App: el lápiz en el detalle y la pantalla `editar-sesion` (fecha y hora escritas, sin
       selector nativo), con `elegir` para reemplazar y añadir; sin cobertura avisa y no guarda. Al
       guardar, el detalle y la lista se piden de nuevo.
     - [x] App: si se cierra a medias, el borrador (en un archivo) se recupera al volver a pulsar el
       lápiz de esa sesión (decisión de David al probarlo).
     - [x] Cierre: DECISIONS (0080), esta página y NOW.md.
- [x] **13d — Sección Volumen.** (0081)
   - Decisiones de David (2026-12-08):
     - **Dónde:** en Inicio, con pastillas arriba: **Resumen** (el dashboard de widgets de hoy) y
       **Volumen**; Fuerza se añade en el 13e.
     - **Volumen tiene un orden fijo**, no son widgets: semana, músculos, tonelaje y perfil.
     - **Solo en Pro:** en Lite no hay pastillas e Inicio queda como hoy.
     - **Los 16 músculos siempre**, también los que no tienen series esa semana (en gris).
   - Propuesta de diseño (tarjeta Volumen del artefacto):
     - Por debajo de 10 series, gris; de 10 a 20, verde; por encima, blanco (nunca rojo).
     - El detalle del músculo (12 semanas y qué suma cada ejercicio) se abre debajo de la fila en
       el móvil y a la derecha en escritorio.
     - Semanas de lunes a domingo.
   - Revisión de David (2026-12-08, tras verlo con el seed), aprobada en el artefacto:
     - **Cerca o lejos de la referencia:** escala 0 · 10 · 20 · 25+ sobre la lista, guías en 10 y 20
       que cruzan todas las filas y, junto a la cifra, lo que falta o sobra (−4, +1). Los días pasan
       al detalle.
     - **Un periodo para toda la sección:** Semana (con flechas) · 4S · 3M · 6M · 1A. Un rango son
       las N semanas **completas** anteriores (la de hoy, a medias, bajaría la media): las series,
       su **media semanal** (lo único comparable con 10–20); el perfil, su reparto; el tonelaje, su
       total (pierde su selector propio). Como mucho un año, para que no crezca con el historial.
   - El seed de desarrollo pasa a torso/pierna 4 días con calentamientos, perfil activado y un
     ejercicio sin músculos, para ver todos los estados.
   - Pasos:
     - [x] Diseño en el artefacto (tarjeta Volumen: pastillas en Inicio y la sección), aprobado por
       David.
     - [x] El cálculo, puro y con pruebas: `server/utils/volumen.js` (series efectivas por músculo y
       semana, días, tendencia de 12 semanas, qué aporta cada ejercicio, "sin detallar", reparto por
       perfil y tonelaje con la convención de carga) y `compartido/volumen.js` (banda, estado y textos,
       lo que enseñan la web y la app). Un ejercicio borrado no cuenta, como en el progreso (0020).
     - [x] Servidor: `GET /api/estadisticas/volumen?zona&semanas&semana` (el periodo, su tendencia
       de al menos 12 semanas y el tonelaje del periodo, todo en una respuesta; lee como mucho un
       año), calculado al leer con el índice `{ userId, fecha }` (comprobado con `explain`) y probado
       contra `yieldfit-dev` con una cuenta temporal. El `GET /tonelaje` de la primera versión se
       quitó al unificar el periodo (no llegó a producción).
     - [x] Web: pastillas en Inicio (solo en Pro; la elegida en la URL, `?seccion=volumen`, y Editar
       solo en Resumen) y la sección Volumen (`pages/Dashboard/volumen/`): el detalle bajo la fila en
       el móvil y a la derecha desde 1024 px. Con la revisión: el selector de periodo, la escala, las
       guías y la diferencia. Comprobado a 375, 390, 1024, 1280 y WebKit.
     - [x] App: las pastillas en Inicio (solo en Pro; la elegida se recuerda mientras la app está
       abierta) y la sección (`mobile/src/inicio/volumen/`), con el detalle bajo la fila. Las guías
       discontinuas, en SVG (en iOS un borde discontinuo solo sale con los cuatro lados).
     - [x] Cierre: DECISIONS (0081), esta página y NOW.md.
- [x] **13e — Estadísticas de fuerza y peso corporal** (cerrado el 2026-12-08; decisión 0082)
   - Decidido por David (2026-12-08):
     - **Sección Fuerza** en Inicio, tercera pastilla (Resumen · Volumen · Fuerza), **solo en Pro**.
       Lista para elegir el ejercicio y su detalle; en escritorio manda la gráfica del ejercicio
       elegido, con la lista a la derecha.
     - **Récord, no "máximo":** la distancia se mide contra `Exercise.record1RM`, la marca de la
       píldora PR.
     - **El 1RM no cambia con el RPE** (arriba, en "Fuerza y peso corporal").
     - **Un periodo para toda la sección: 1M · 3M (por defecto) · 6M · 1A · Total.** No son los de
       los grupos (1S … 10A): con una semana no hay tendencia y entre 1M y 1A faltaba lo que dura un
       bloque de entrenamiento (`PERIODOS_FUERZA`; 3M y 6M se añaden a `desdeDeRango`).
     - **Widget Peso corporal** (P, M y G), en Lite y en Pro.
   - Pasos:
     - [x] Diseño en el artefacto (tarjeta Fuerza, revisión 1, y el widget Peso corporal en la
       tarjeta Widget), aprobado por David.
     - [x] El cálculo, puro y con pruebas:
       - `server/utils/fuerza.js` calcula la lista y el detalle:
         - el 1RM actual: el mejor de las 3 últimas sesiones, para que una descarga no parezca una caída;
         - la tendencia: la recta de mínimos cuadrados, en kg/mes y en % del periodo;
         - la distancia al récord;
         - los récords reales de 1, 3, 5, 8 y 10 reps;
         - la intensidad, en % del mejor 1RM que tenías ese día;
         - el RPE medio por sesión;
         - la fuerza relativa.
       - `compartido/fuerza.js` tiene las zonas, la base 100, la forma común
         `{ id, etiqueta, unidad, puntos }` y los textos.
     - [x] Servidor: `GET /api/estadisticas/fuerza?desde` y `GET /api/estadisticas/fuerza/:exerciseId?desde`.
       - **La lista** lee solo `mejor1RM` del periodo, con el índice `{ userId, fecha }`. Cada serie
         vuelve reducida a 60 puntos para Comparar.
       - **El detalle** lee las sesiones de ese ejercicio con `{ userId, ejercicios.exerciseId, fecha }`,
         con `$filter` para quedarse con todas sus apariciones.
       - **Las fechas de récord** salen del índice parcial de los récords.
       - **Comprobado** con `explain` y contra `yieldfit-dev`, con una cuenta temporal para los errores.
         Con el seed, la lista tarda 130–340 ms y el detalle unos 150 ms.
       - `leerFecha` pasa a `utils/parametros.js`.
       - El seed ya traía RPE en las series desde el 5c: no hace falta tocarlo.
     - [x] Web: la pastilla Fuerza y la sección (lista y detalle; en escritorio, la lista a la derecha
       de la gráfica principal). El servidor devuelve también la recta de la tendencia.
     - [x] App: la pastilla Fuerza y la sección (versión de móvil de la web; gráficas con
       react-native-svg y el mismo eje que la web, en compartido/grafica.js).
     - [x] Widget Peso corporal (catálogo, web y app), en P, M y G. Pide solo las 12 semanas
       (`GET /api/peso-corporal?desde`, con `desdeSemanas`); la media móvil de 7 registros y los
       meses que caben, en `compartido/pesoCorporal.js`. Tocarlo lleva a la tarjeta de Perfil
       (`#peso-corporal` en la web, `?ir=peso` en la app). Por defecto, M.
     - [x] Cierre: DECISIONS (0082), esta página y NOW.md. **Modo por defecto: sigue Pro** (David,
       2026-12-08); se vuelve a mirar en el lanzamiento (15). Comprobado en el navegador a 375, 390,
       1024, 1280 y WebKit (sección Fuerza y widget).
- [x] **13f — Stats en la sesión activa (D10).** (cerrado el 2026-12-09; decisión 0085) (D9,
  aplicar cambios a la rutina, se hizo en el 13c-bis.) Plan aprobado por David el 2026-12-09: las repeticiones de hoy, las de esa serie la vez
  anterior (o la última apuntada hoy); "para batirlo", redondeado hacia arriba a 2,5 kg (1 kg en
  mancuernas); `previous-sets` se queda para las versiones de la app en TestFlight; el panel empieza
  plegado y se recuerda si se abrió.
     - [x] Diseño en el artefacto (tarjeta PanelDatos), aprobado por David el 2026-12-09.
     - [x] Varios ejercicios abiertos a la vez en la sesión en curso (pedido por David; web y app).
     - [x] Servidor: `GET /api/sessions/contexto` (lo de la serie anterior y los datos del panel).
       Devuelve `anteriores` (lo de `previous-sets`), `datos` por ejercicio de fuerza (`record1RM`,
       `mejoresPorReps` de 1 a 20 reps, `tendencia` con las 8 últimas sesiones y `musculos`),
       `volumen` de esta semana sin la sesión en curso y el último `pesoCorporal`. Lee el historial
       de esos ejercicios una vez por sesión, con el índice de la serie anterior. La regla de qué
       cuenta para el volumen pasa a `compartido/volumen.js` (`cuentaParaVolumen`, `sumarAporte`)
       para que la sesión en curso sume igual que la sección Volumen.
     - [x] `compartido/`: para batirlo, repeticiones de hoy y volumen en directo.
       `compartido/panelDatos.js` calcula todo el panel de un ejercicio (`panelDeEjercicio`) y sus
       textos; el reducer guarda el contexto (`guardarContexto`, `añadirContexto`). La recta de la
       tendencia (`tendencia`) pasa a `compartido/fuerza.js` para que el % de hoy sea el de Fuerza.
       El contexto manda también `sumaPesoCorporal` y `cargaPorLado` (el lastre y el redondeo).
     - [x] Web: el panel. `PanelDatos` dentro de cada ejercicio abierto, plegado al empezar y
       recordado entre ejercicios (`yieldfit_panel_datos_abierto`); en Lite, solo Récord y Para
       batirlo. El contexto se pide una vez al empezar y al reemplazar o añadir un ejercicio
       (`getPreviousSets` desaparece de la web; `previous-sets` sigue para la app de TestFlight).
     - [x] App: el panel. `src/sesion/PanelDatos.jsx` (la chispa con react-native-svg; dos columnas),
       el contexto al empezar y al reemplazar o añadir (`src/sesion/contexto.js`) y lo abierto,
       recordado en expo-secure-store como el descanso y olvidado al cerrar sesión.
     - [x] Cierre del 13f y del bloque 13: DECISIONS (0085), esta página, NOW.md y el roadmap.
       Comprobado en el navegador a 375, 390, 1024, 1280 y WebKit (plegado, abierto y "Récord
       hoy"). La app, con el export de iOS; en el simulador, pendiente.

## Hecho

### 13a — Modelo (2026-12-04)

Cinco commits en `app-movil`, uno por pieza: campos del ejercicio, campos de la serie, presets,
peso corporal y 1RM con peso corporal. Decisiones al implementar, en [0066](../../DECISIONS.md):

- **Presets:** 52 con mapa de músculos (los 6 de cardio, sin él). Por lado, 14; con peso corporal,
  solo dominadas y fondos en paralelas (flexiones y fondos en banco mueven una parte del peso).
  Los perfiles de resistencia siguen para el 13b.
- **El día del registro de peso en UTC**, para que "uno por día" sea un índice único simple. Una
  sesión entre las 00:00 y las 02:00 de Madrid usa el registro del día anterior: no cambia nada
  apreciable.
- **La migración del peso, fechada en `createdAt`** y no en `updatedAt`: hasta el 13 el peso solo
  se ponía al registrarse.
- **La sesión guarda `sumaPesoCorporalSnapshot`**: lo apuntado conserva su significado aunque luego
  cambie la opción del ejercicio, y el recálculo encuentra esas sesiones sin mirar los ejercicios.
- **Dominadas sin ningún registro de peso: `mejor1RM` null** (no 0).
- **La página `/privacidad`** se actualizó ya aquí (historial de peso, hora de cada serie), porque
  la regla es cambiarla con el primer código que guarda el dato.

### 13a-bis — Músculos por acciones articulares (2026-12-04)

El mapa de los presets sale de sus acciones (D2 revisada, [0067](../../DECISIONS.md)). Hay un preset
nuevo, **Extensión lumbar en banco 45°**, y son 59: 51 con mapa y 8 sin él (los 6 de cardio y las dos
planchas, que son isométricas). La tabla que aprobó David cambió 20 mapas respecto al 13a; los más
visibles: peso muerto (glúteo, sin isquios ni erectores), fondos en paralelas (tríceps y deltoides
anterior), rumano (glúteo e isquios, por Bourne et al. 2017) y la rueda (dorsal).

**En producción, con David** (procedimiento de [operaciones.md](../operaciones.md#reparaciones-puntuales-de-producción)):

1. Backup con `npm run backup`, prueba de restauración y copia al NAS. Este backup se queda en el
   NAS al menos una semana, aunque la rotación lo quite del portátil.
2. **Antes del merge:** `npm run diagnostico:lastre` (solo lectura, usuario de backup), con el código
   antiguo aún desplegado: la lista de usuarios con dominadas o fondos de 40 kg o más. No se corrige
   nada solo: David les pregunta. Va aquí y no justo antes de `migrar:1rm` para que las migraciones
   vayan seguidas: con el código nuevo desplegado y los récords sin recalcular, una sesión nueva de
   dominadas sumaría el peso corporal frente a un récord calculado solo con el lastre, y saldría un
   récord falso.
3. Merge de `app-movil` a `main` y esperar al despliegue de Render: la API crea al arrancar el
   índice único de `PesoCorporal`, que `migrar:peso` necesita.
4. Seguido, sin pausas, cada script primero en simulación y luego con `--aplicar`:
   `migrar:musculos` → `migrar:presets-nuevos` → `migrar:peso` → `migrar:1rm` → `migrar:pr`.
   Si pasan más de 60 minutos desde el backup, los scripts se niegan y hay que hacer otro; el que
   se guarda una semana sigue siendo el del paso 1.
5. Al final, repetir cada script con `--aplicar` y comprobar que no cambia nada.

### 13b, revisión biomecánica (2026-12-07)

Antes de las fichas, David revisó el método ([0070](../../DECISIONS.md)):
- tabla de acciones con planos, extensión y aducción del hombro separadas, y grupo escapulotorácico;
- regla de la escápula;
- qué incluye cada uno de los 16 músculos, y "Pantorrilla (gemelos y sóleo)" como etiqueta;
- perfiles renombrados por la longitud del músculo;
- "Crunch inverso colgado".

Cambian 7 mapas:
- dominadas y jalón pierden la espalda alta;
- los remos de codos pegados, el pullover y la rueda suman el deltoides posterior.

Comprobado antes, en solo lectura: ningún ejercicio de producción tenía `perfilResistencia`, así que
renombrar sus valores no necesita migración.

### 13b, fichas y perfiles de los presets (2026-12-07)

- **Fichas (D12):** 53 en `server/data/fichasPresets.js`, revisadas por David por grupo muscular.
  Las 6 de cardio se escriben en el [6b](6b-cardio-sesion-activa.md).
- **Perfiles (D11):** `PERFIL_POR_PRESET` en `exercisePresets.js`, con la lista aprobada (el press
  militar pasó a medio al revisar su ficha). Las cuentas nuevas lo reciben al clonar; las que ya
  existen, con `npm run migrar:perfiles`, que solo rellena los ejercicios sin perfil.

**En producción, con David:** una sola sesión con todo junto (diagnóstico de perfiles en solo
lectura → backup → merge y despliegue → `migrar:musculos` → `migrar:nombres-preset` →
`migrar:perfiles` → segunda pasada → limpieza), descrita en
[operaciones.md](../operaciones.md#sesión-de-producción-del-13b-una-sola-todo-junto). No depende de
ir antes de la interfaz del 13b: el controlador que guarda `null` o `[]` al quitar (0072) llega a
`main` con esa interfaz o antes, así que las migraciones no pisan lo quitado a propósito.

**Hecha el 2026-12-07** (merge `a8d8ab0`):
- Diagnóstico previo: ningún ejercicio con perfil, 0 fuera del enum.
- Backup `2026-12-07_1626`, restauración verificada y copia en el NAS, donde se guarda al menos hasta
  el 14 de diciembre.
- `migrar:musculos`: 77 mapas actualizados (los 7 presets × 11 cuentas); ninguno sin mapa.
- `migrar:nombres-preset`: 11 renombrados a "Crunch inverso colgado".
- `migrar:perfiles`: 552 ejercicios con perfil (244 alargado, 110 medio, 88 acortado, 110 constante).
- Segunda pasada: 0 cambios en las tres. Usuario temporal borrado de Atlas y del Llavero.

## Fuera de este bloque

- **Técnicas de serie en Pro** (idea de David, 2026-12-08; aplazada, sin bloque). Análisis hecho:
  - **Tradicionales y piramidales:** ya se pueden registrar (cada serie tiene su peso y sus reps);
    nada que añadir.
  - **Drop set y rest-pause:** una serie con `tipoSerie: 'drop'` o `'restPause'` y sus partes extra
    (`segmentos: [{ peso, reps }]`). El 1RM y los récords, solo con la primera parte; el volumen en
    kg suma todas; entre partes, sin descanso (drop) o una pastilla de 15 s (rest-pause).
    Descartado: cada bajada como serie aparte (contaría de más y lanzaría el descanso normal).
  - **Superseries, biseries, triseries y gigantes:** agrupan ejercicios, no son un tipo de serie;
    cambian el descanso (solo al final de la ronda) y la navegación. Paso aparte, más grande.
  - **Con pausas:** una variante del ejercicio ("Sentadilla con pausa"). **Isométricas:** series por
    tiempo, con el tiempo del cardio (6b).
  - **Por decidir:** cómo cuentan en las series efectivas (no hay un estudio con una cifra;
    propuesta: 1 por serie, con las partes que tenga), si las define la rutina (como los
    calentamientos) o solo la sesión, y cómo se añaden en la sesión (no tocando el número).
- **Leer los calentamientos al importar de Strong**: quitado de momento.
- **Predicción**: RPE de sesión (sRPE), carga aguda:crónica, readiness, sueño y energía.
- **Cardio (6b)**: tiene su propio bloque.
- **Lugar del entrenamiento**: aplazado (2026-12-04); bloque propio justo después de este, el
  [19](19-lugar-del-entrenamiento.md) (2026-12-07).
- **Carpetas y plantillas (16), uso sin conexión (14), web pública (17)**: en
  [vision.md](../vision.md).