# Operaciones: backups, restauración y reparaciones

[← Índice](README.md)

Atlas M0 **no tiene backups automáticos**. Las copias de producción se hacen con `mongodump`
desde el portátil ([0018](../DECISIONS.md)).

## Cuándo hacer un backup

- **Obligatorio:** justo antes de cualquier cambio que modifique documentos existentes (p. ej. la
  migración de sesiones del bloque 4).
- **Rutina:** una vez al mes.
- Después de cada backup importante, la prueba de restauración (ver abajo).

## Requisitos (una sola vez, en este orden)

1. **FileVault activado** (Ajustes del Sistema → Privacidad y seguridad → FileVault). Los backups
   contienen datos personales de los usuarios; sin cifrado de disco, perder el portátil es perder
   esos datos.
2. **Herramientas de MongoDB:**
   ```bash
   brew install mongodb-database-tools
   ```
3. **Usuario de Atlas `yieldfit-backup`** (Security → Database Access → Add New Database User,
   autenticación por contraseña autogenerada, *Specific Privileges*):
   - `read` sobre `yieldfit`: puede copiar producción, nunca modificarla.
   - `readWrite` sobre `yieldfit-restore-test`: solo para la prueba de restauración.
4. **Guardar su URI en el Llavero** (te la pide sin mostrarla y no queda en el historial):
   ```bash
   security add-generic-password -s yieldfit-backup -a "$USER" -w
   ```
   La URI es la de conexión de Atlas con ese usuario. Los scripts la leen del Llavero en cada
   ejecución; no está en ningún archivo.

> **Las credenciales nunca salen en pantalla.** `mongodump` y `mongorestore` imprimen la URI
> completa, con contraseña, cuando no pueden conectar. Por eso los scripts
> (`server/scripts/lib/credenciales.sh`) pasan la URI por `--config` y no como argumento (los
> argumentos se ven con `ps`), y filtran toda su salida, terminal y logs, sustituyendo la
> contraseña por `***`. No ejecutes `mongodump` o `mongorestore` a mano con `--uri`: usa los
> scripts.
## Hacer un backup

```bash
cd server
npm run backup
```

```mermaid
flowchart TD
    A["Llavero → URI de yieldfit-backup"] --> B["mongodump --db yieldfit<br/>→ yieldfit.archive.gz"]
    B --> C["gzip -t<br/>(descomprime en memoria y comprueba el CRC)"]
    C --> D["huella SHA-256"]
```

`gzip -t` demuestra que el archivo está **íntegro**; que se puede **restaurar** solo lo demuestra la
prueba de restauración. Si el script no puede leer los recuentos por colección del log, falla
con un mensaje explícito: nunca termina en silencio.

Resultado en `~/yieldfit-backups/AAAA-MM-DD_HHMM/` (permisos `700`, solo tu usuario):

| Archivo | Contenido |
|---|---|
| `yieldfit.archive.gz` | la base completa, comprimida |
| `yieldfit.archive.gz.sha256` | huella para comprobar que el archivo no ha cambiado |
| `mongodump.log` | documentos volcados por colección |

**Después, a mano: copiar al NAS** ([0061](../DECISIONS.md)). Copia la carpeta nueva
(`~/yieldfit-backups/AAAA-MM-DD_HHMM/`, entera) a la carpeta privada de backups del NAS y **borra
allí las copias que ya no estén en `~/yieldfit-backups`**: así el NAS tiene siempre las mismas 3
últimas que el portátil, que es lo que promete la nota de privacidad. Comprueba la huella de la
copia del NAS con su `.sha256` (`shasum -a 256 -c yieldfit.archive.gz.sha256` dentro de la
carpeta).

**Excepción: el backup previo a una migración** (como la del bloque 13) se queda en el NAS **al
menos una semana**, aunque la rotación ya lo haya quitado del portátil. Así, si en esos días aparece
un dato mal migrado, todavía hay una copia de cómo estaba antes. Pasada la semana, se borra como
los demás.

- **Bloque 13 (2026-12-04):** backup `2026-12-04_1604`. La comparación de su restauración
  (`yieldfit-restore-test`) con producción tras migrar dio, de 50 `record1RM`, **2 cambiados**, los
  dos de dominadas por sumar el peso corporal (D3): uno subió y otro no tenía marca porque sus
  series eran sin lastre. Los otros 48, iguales en valor y en tipo. **Se puede borrar del NAS a
  partir del 11 de diciembre de 2026.**

## Probar la restauración

```bash
npm run backup:restore-test                                   # el backup más reciente
npm run backup:restore-test -- ~/yieldfit-backups/AAAA-MM-DD_HHMM
```

1. Comprueba la huella SHA-256 del archivo.
2. Lo restaura en **`yieldfit-restore-test`** (nunca en `yieldfit`; además, el usuario de backup
   no tiene permiso de escritura en producción).
3. Compara colección por colección los documentos restaurados con los volcados: cada colección
   tiene que aparecer, con los mismos documentos y 0 fallos, y la línea final de `mongorestore`
   tiene que confirmar 0 documentos fallidos. Cualquier cosa que no pueda leer cuenta como fallo.

Al terminar, **borra `yieldfit-restore-test` desde Atlas** (Browse Collections → la base → Drop):
es una copia de producción y ocupa espacio de los 512 MB del M0.

## Restaurar producción de verdad

Solo en caso de pérdida de datos. Es una operación manual y deliberada, sin script: hace falta un
usuario con escritura sobre `yieldfit` (el de producción) y `mongorestore --drop` sobre esa base.
Antes, haz un backup del estado actual, aunque esté dañado.

## Reparaciones puntuales de producción

Para corregir o migrar datos de producción con un script:

| Script | Qué hace | Comprobación del paso 6 |
|---|---|---|
| `npm run reparar:borrados` | Borra las sesiones vacías y limpia las rutinas que apuntan a ejercicios inexistentes (bloque 1) | `npm run diagnostico:borrados`: apartados 1 y 2 a 0 |
| `npm run migrar:1rm` | Rellena `mejor1RM` en las sesiones guardadas antes del bloque 4 y, desde el 13, marca las de dominadas y fondos (`sumaPesoCorporalSnapshot`) y les recalcula el 1RM con peso corporal + lastre. Se puede repetir sin efecto | la propia salida: "quedan pendientes: 0" en las dos partes |
| `npm run migrar:musculos` | Pone a los ejercicios de preset sin mapa sus músculos (por acciones articulares, 0067), `cargaPorLado` y `sumaPesoCorporal`. Desde 0070, también actualiza los mapas que siguen siendo exactamente los de la versión anterior de su preset (lista `MAPAS_ANTERIORES`); uno editado por el usuario no se toca. Bloque 13 | la propia salida: "Comprobación: pendientes 0 · con el mapa anterior 0" |
| `npm run migrar:peso` | Convierte el `User.peso` de cada usuario en su primer registro de `PesoCorporal`, fechado en su `createdAt`. Bloque 13. Necesita el índice único de `PesoCorporal`, que crea la API al arrancar: después del despliegue | la propia salida: "Comprobación: pendientes 0" |
| `npm run migrar:presets-nuevos` | Añade a los usuarios que ya existen los presets creados después de su registro (lista `PRESETS_NUEVOS`; hoy, la extensión lumbar). Nunca devuelve un preset borrado | la propia salida: "Comprobación: pendientes 0" |
| `npm run migrar:nombres-preset` | Cambia el nombre de un preset renombrado en los ejercicios que conservan el nombre anterior exacto (lista `RENOMBRADOS`; hoy, "Elevación de piernas colgado" → "Crunch inverso colgado", 0070). No toca las sesiones | la propia salida: "Comprobación: pendientes 0" |
| `npm run diagnostico:perfiles` | Solo lectura (usuario de backup): cuántos ejercicios tienen perfil de resistencia, por valor, y cuántos con un valor que no está en el enum actual (el antiguo ascendente/descendente/campana/plano). Bloque 13b: **antes del merge** | "Con un valor fuera del enum actual: 0" |
| `npm run migrar:perfiles` | Pone a los ejercicios de preset sin perfil el de su preset (`PERFIL_POR_PRESET`, D11). Nunca pisa un perfil existente ni un `null` ("sin clasificar a propósito", 0072); para sin escribir si alguno tiene un valor fuera del enum. Se puede repetir en cualquier momento, siempre que el controlador que guarda `null` al quitar el perfil llegue a `main` con la interfaz que lo permite, o antes. Bloque 13b | la propia salida: "Comprobación: pendientes 0" |
| `npm run diagnostico:lastre` | Solo lectura (usuario de backup): usuarios con series de 40 kg o más en dominadas o fondos. Bloque 13: después del backup y **antes del merge**, con el código antiguo aún desplegado, para que luego las migraciones vayan seguidas ([bloque 13](bloques/13-datos-y-volumen.md)). **Imprime emails**: la salida no se copia en el repo | — |
| `npm run migrar:pr` | Marca los récords personales (`esPR`, `prAnterior`) en las sesiones y rellena `record1RM` en los ejercicios (bloque 4b). Solo escribe lo que cambia: se puede repetir, y sirve para reconstruir los récords si no cuadran | la propia salida: "Comprobación: sesiones pendientes 0 · record1RM pendientes 0". "record1RM cambiados" son los que cambiaron de verdad (`modifiedCount`), no los revisados |
| `npm run migrar:preset` | Pone `presetId` a los ejercicios clonados de los presets antes del bloque 10, por nombre y grupo exactos, para que muestren su pictograma. Los renombrados se quedan con la figura de su grupo. Solo escribe en ejercicios sin `presetId`: se puede repetir | la propia salida: "Comprobación: pendientes 0" |
| `npm run admin -- correo` | Da el rol de admin a ese usuario (`--quitar` lo devuelve a `usuario`). Bloque 11b | la propia salida: rol nuevo y "Admins en esta base: 1" |
| `npm run reparar:huerfanos` | Borra los datos de usuarios que ya no existen (los 4 borrados a mano), en todas las colecciones con `userId`. Para si encuentra más de 10 usuarios huérfanos. Bloque 1c | `npm run diagnostico:huerfanos`: "Usuarios inexistentes con datos: 0" |
| `npm run restablecer -- correo` | Pone una contraseña temporal a quien ha olvidado la suya y cierra todas sus sesiones. Bloque 11b ([auth.md](auth.md#cambiar-la-contraseña)) | la propia salida: la contraseña temporal, que no se guarda en ningún sitio |

Los pasos de abajo usan `reparar:borrados` como ejemplo; con los demás son los mismos. Ningún usuario
permanente puede escribir en producción salvo el de la app, así que cada reparación usa un
**usuario temporal** que se crea para ella y desaparece después.

1. **Usuario temporal en Atlas** (Security → Database Access → Add New Database User):
   - nombre `yieldfit-reparacion`, contraseña autogenerada;
   - *Specific Privileges*: `readWrite` sobre `yieldfit` y nada más;
   - activa **Temporary User** con duración de **6 horas**. Atlas lo borra solo al caducar,
     aunque se te olvide hacerlo a mano.
2. **Su URI en el Llavero:**
   ```bash
   security add-generic-password -s yieldfit-reparacion -a "$USER" -w
   ```
3. **Backup y prueba de restauración**, justo antes:
   ```bash
   npm run backup
   npm run backup:restore-test
   ```
4. **Simulación** (no escribe nada). Comprueba que los ids y los números coinciden con el
   diagnóstico:
   ```bash
   npm run reparar:borrados
   ```
5. **Aplicar.** El script se niega si el último backup tiene más de 60 minutos, si encuentra
   muchos más cambios de los esperados o si alguna rutina se quedaría sin ejercicios. Todo
   va en una transacción: o se aplica entero o no se aplica nada.
   ```bash
   npm run reparar:borrados -- --aplicar
   ```
6. **Comprobar**: los apartados 1 y 2 deben salir a 0.
   ```bash
   npm run diagnostico:borrados
   ```
7. **Limpiar.** Borra el usuario en Atlas (Database Access → Delete) sin esperar a que
   caduque, y su URI del Llavero:
   ```bash
   security delete-generic-password -s yieldfit-reparacion
   ```

```mermaid
flowchart TD
    A["Usuario temporal<br/>(readWrite yieldfit, 6 h)"] --> B["backup + restore-test"]
    B --> C["simulación"]
    C -->|"números correctos"| D["--aplicar<br/>(transacción)"]
    D --> E["diagnóstico = 0"]
    E --> F["borrar usuario<br/>(Atlas + Llavero)"]
```

Antes de producción, el script se prueba en desarrollo con `-- --desarrollo` (usa el `.env`).

### Sesión de producción del 13b (una sola, todo junto)

Hecha el 2026-12-07; los números, en la [página del bloque 13](bloques/13-datos-y-volumen.md). Se
deja como modelo de sesión con varias migraciones.

La revisión biomecánica (0070) y los perfiles de resistencia (D11) van a producción en una única
sesión, con David, con los mismos requisitos que arriba (usuario temporal, Llavero, backup de menos
de 60 minutos para cada `--aplicar`).

**El orden frente a la interfaz del 13b deja de importar** porque el cambio del controlador (quitar el
perfil guarda `null` y vaciar los músculos guarda `[]`, sin borrar el campo; 0072) llega a `main` en
el mismo paso que la interfaz que permite quitarlos, o antes: está en `app-movil` desde antes de esa
interfaz, así que cualquier merge que la lleve lo lleva también. Con eso, "sin clasificar a
propósito" nunca se confunde con "nunca se rellenó", y las migraciones no lo pisan. Si algún día la
interfaz llegara a `main` sin ese cambio, la condición vuelve: la sesión tendría que ir antes.

Todos los comandos, desde `server/` en la rama `app-movil` (los scripts nuevos solo están
ahí hasta el merge).

1. **Diagnóstico en solo lectura, antes del merge** (usuario de backup, código antiguo desplegado):
   ```bash
   npm run diagnostico:perfiles
   ```
   Tiene que dar "Con un valor fuera del enum actual: 0" (el 2026-12-07 nadie tenía el campo). Si
   sale otra cosa, **se para aquí**: con el enum nuevo desplegado, esos ejercicios no se podrían
   guardar. No hace falta backup para este paso porque no escribe.
2. **Backup**, prueba de restauración y copia al NAS. Este backup se queda en el NAS al menos una
   semana, aunque la rotación lo quite del portátil.
   ```bash
   npm run backup
   npm run backup:restore-test
   ```
3. **Merge de `app-movil` a `main`** (confirmado aparte) **y esperar al despliegue de Render.** Va
   antes de las migraciones para que una cuenta que se registre durante la sesión ya reciba los
   mapas, el nombre y el perfil nuevos: las migraciones solo arreglan las cuentas que existen cuando
   se lanzan.
4. **Migraciones**, seguidas y dentro de los 60 minutos del backup, cada una primero en simulación
   (comprobar que los números cuadran) y luego con `-- --aplicar`:
   1. `npm run migrar:musculos`: los mapas que siguen iguales a la versión anterior de su preset
      (dominadas, jalón, remos de codos pegados, pullover y rueda). "Se les ponen los músculos" debería
      ser 0: las cuentas creadas desde el 13a ya los reciben al registrarse.
   2. `npm run migrar:nombres-preset`: "Elevación de piernas colgado" → "Crunch inverso colgado"
      (11 ejercicios en el recuento de solo lectura del 2026-12-07).
   3. `npm run migrar:perfiles`: el perfil de su preset en los ejercicios sin él.
5. **Segunda pasada:** los tres otra vez con `-- --aplicar`. Tienen que salir 0 cambios y
   "Comprobación: pendientes 0" (en `migrar:musculos`, también "con el mapa anterior 0").
6. **Limpieza:**
   - el usuario temporal en Atlas (Database Access → Delete) y su URI del Llavero:
     ```bash
     security delete-generic-password -s yieldfit-reparacion
     ```
   - la base `yieldfit-restore-test` que deja la prueba de restauración, si David decide borrarla;
   - el backup del 2026-12-04 (16:04) se puede borrar del NAS desde el 11 de diciembre.

```mermaid
flowchart TD
    A["diagnostico:perfiles<br/>(solo lectura, código antiguo)"] -->|"fuera del enum = 0"| B["backup + restore-test<br/>(NAS, 1 semana)"]
    A -->|"> 0"| X["parar: decidir qué hacer<br/>con esos valores"]
    B --> C["merge a main<br/>+ despliegue de Render"]
    C --> D["migrar:musculos"]
    D --> E["migrar:nombres-preset"]
    E --> F["migrar:perfiles"]
    F --> G["segunda pasada<br/>(0 cambios)"]
    G --> H["limpieza<br/>(usuario temporal, Llavero)"]
```

## Dónde se guardan

En **este portátil** y, copiados a mano, en una **carpeta privada del NAS** de David
([0061](../DECISIONS.md), que sustituye a la 0019 en esto), con las mismas 3 últimas copias en los
dos sitios (salvo el backup previo a una migración, que el NAS guarda una semana como mínimo). Si el portátil se pierde o se estropea, los backups siguen en el NAS. La copia es
manual porque el proyecto es pequeño; si crece el número de usuarios, se revisa (copia
automática).

## Mantenimiento

- **Rotación automática** ([0039](../DECISIONS.md)): al terminar un backup correcto,
  `backup.sh` conserva los **3 últimos backups completos** y borra los más antiguos y los que
  fallaron a medias. Con la rutina mensual, unos 3 meses: es lo que promete la nota de
  privacidad sobre los datos de una cuenta borrada. **Si dejas de hacer backups, los últimos
  se quedan**: la promesa depende de la rutina mensual. Prueba de la rotación, desde `server/`:
  `bash scripts/lib/rotacion.test.sh` (trabaja en una carpeta temporal, no toca tus backups).
- Revisión prevista ([0061](../DECISIONS.md)): automatizar la copia fuera del portátil si crece el
  número de usuarios.

## Código compartido (`compartido/`) y despliegues

Desde el bloque 10, `compartido/` (en la raíz del repo) tiene código que usan la web y la API, como
los pictogramas y la lista cerrada de iconos de rutina. Los dos despliegues tienen que verlo:

- **Vercel** (Root Directory `client`): "Include files outside the Root Directory in the Build
  Step" **activado**. Sin eso, la compilación falla al importar `@compartido`.
- **Render** (Root Directory `server`): clona el repo entero, así que la API encuentra
  `../compartido` al arrancar. Pero por defecto solo se despliega si cambia algo dentro de su
  Root Directory. Por eso en Settings → Build → **Build Filters** → Included Paths están
  (configurado el 2026-11-27) estas dos rutas, relativas a la raíz del repo:
  - **`compartido/**`**: para que un cambio solo en `compartido/` despliegue también la API. Sin
    ella, la web se actualiza y la API no, y la web podría ofrecer un icono que la API todavía
    rechaza.
  - **`server/**`**: en cuanto hay una ruta incluida, Render ignora todo lo que no esté en la
    lista, también el propio Root Directory. Sin ella, los cambios de la API dejarían de
    desplegarse.

  Si se cambia el Root Directory o se mueve `compartido/`, hay que revisar esta lista.

## Variables de entorno de Vercel

- `VITE_API_URL` = `https://api.yieldfit.app/api` (Production).
- **Tiene que ser de tipo normal ("Config"), no "Secret".** Vercel no deja marcar como secreta una
  variable que empieza por `VITE_`, y tiene sentido: Vite incrusta en el JavaScript publicado
  todas las variables `VITE_`, así que cualquiera puede leerlas en el navegador. Por eso en el
  cliente nunca va nada secreto; los secretos (JWT, base de datos) viven solo en Render.
- Las `VITE_` se leen **al compilar**: después de cambiar una hay que volver a desplegar
  (Redeploy) para que el cliente la use.

## Envío de emails (Resend)

Desde el bloque 11b la API envía dos emails: el enlace para recuperar la contraseña y el aviso
"Tu contraseña ha cambiado" (ver [auth.md](auth.md#recuperar-la-contraseña-por-email)). Plan
gratuito de Resend: 100 emails al día y 3.000 al mes.

**Configuración (una sola vez):**
1. Cuenta en resend.com, plan Free.
2. **Domains → Add Domain:** `mail.yieldfit.app`, región **Ireland (eu-west-1)**. Un subdominio,
   como recomienda Resend: la reputación de envío no afecta a `yieldfit.app`. La región no se
   puede cambiar sin borrar el dominio.
3. **Registros DNS en Vercel** (Domains → yieldfit.app → DNS Records): los que muestra Resend
   (SPF: MX y TXT; DKIM: TXT), copiados tal cual; en Vercel, el nombre sin `.yieldfit.app`.
4. **DMARC:** TXT con nombre `_dmarc` y valor `v=DMARC1; p=none;`. Cuando los envíos pasen bien
   las comprobaciones, se puede endurecer (`p=quarantine`).
5. **Verify** en Resend (minutos; como mucho 72 horas).
6. **Sin seguimiento** de clics ni de aperturas en el dominio: el de clics reescribiría el enlace
   y el token pasaría por Resend.
7. **API key** con permiso *Sending access* y solo el dominio `mail.yieldfit.app`.

**Variables en Render** (ninguna en el repo):

| Variable | Valor |
|---|---|
| `RESEND_API_KEY` | la clave del paso 7 |
| `EMAIL_REMITENTE` | `Yield Fit <no-responder@mail.yieldfit.app>` |
| `APP_URL` | `https://yieldfit.app` (base de los enlaces) |

Sin cualquiera de las tres, el servidor **no arranca** en producción: hay que ponerlas **antes**
de desplegar el código que las usa.

**Comprobar que no llega a spam:** pide un enlace para tu email; en Gmail → ⋮ → "Mostrar
original" deben salir `SPF: PASS`, `DKIM: PASS` y `DMARC: PASS`.

**En local:** sin `RESEND_API_KEY` en `server/.env`, los emails se escriben en la consola del
servidor (modo consola); `APP_URL=http://localhost:5173` sí es obligatoria.
