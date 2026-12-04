# Autenticación

[← Índice](README.md)

Dos tokens desde el bloque 11 ([0037](../DECISIONS.md), sustituye a la 0008):

- **Token de acceso:** JWT con `{ userId }`, **15 minutos**. El cliente lo guarda **solo en
  memoria** (`api/client.js`) y lo envía en cada petición (`Authorization: Bearer`).
- **Token de renovación:** valor aleatorio de 256 bits, **30 días**, en una **cookie httpOnly**
  (`yieldfit_renovacion`) que JavaScript no puede leer. Sirve para pedir un token de acceso nuevo
  sin contraseña. En la base solo se guarda su huella (SHA-256), con índice TTL. Cada uno sirve
  una vez (rotación).

| Pieza | Archivo | Qué hace |
|---|---|---|
| Token de acceso | `server/utils/jwt.js` | `signToken(userId)` (15 min), `verifyToken(token)` con `JWT_SECRET` |
| Token de renovación | `server/utils/refreshToken.js`, `models/RefreshToken.js` | emitir, rotar (con margen de 30 s) y revocar |
| Endpoints | `server/controllers/authController.js` | `register`, `login`, `refresh`, `logout`, `me`, `deleteMe`, `changePassword`, `forgotPassword`, `resetPassword` |
| Proteger rutas | `server/middlewares/authMiddleware.js` | `requireAuth`: valida el token de acceso y carga `req.user` |
| Solo admin | `server/middlewares/authMiddleware.js` | `requireAdmin` (tras `requireAuth`): 403 si `req.user.rol` no es `admin` |
| Token en memoria y renovación | `client/src/api/client.js` | interceptores de axios; `renovarSesion` |
| Estado de sesión | `client/src/context/AuthContext.jsx` | `status`: `loading` → `authenticated` / `unauthenticated` |
| Rutas privadas | `client/src/components/PrivateRoute.jsx` | redirige a `/login` si no hay sesión |

## Registro

El usuario y sus ejercicios se crean en una **transacción**: o se guardan los dos, o ninguno
([0002](../DECISIONS.md)). El registro ya devuelve un token, así que el usuario queda logueado
sin pasar por `/login`.

```mermaid
sequenceDiagram
    participant R as Register.jsx
    participant CTX as AuthContext
    participant API as POST /api/auth/register
    participant DB as MongoDB

    R->>CTX: register(datos)
    CTX->>API: datos del formulario
    API->>DB: User.findOne({ email })
    alt email ya registrado
        API-->>CTX: 409 Conflict
    else email libre
        rect rgba(62, 248, 126, 0.12)
        Note over API,DB: transacción
        API->>DB: user.save() → pre('save') hashea la contraseña
        API->>DB: Exercise.insertMany(59 presets)
        end
        API-->>CTX: 201 { token, user } + cookie de renovación
        CTX->>CTX: token de acceso en memoria<br/>status = authenticated
    end
```

## Login

```mermaid
sequenceDiagram
    participant L as Login.jsx
    participant CTX as AuthContext
    participant API as POST /api/auth/login
    participant DB as MongoDB

    L->>CTX: login({ email, password })
    CTX->>API: credenciales
    API->>DB: User.findOne({ email })
    alt el email no existe
        API-->>CTX: 401 "Credenciales incorrectas"
    else existe
        API->>API: user.comparePassword() (bcrypt)
        alt contraseña incorrecta
            API-->>CTX: 401 "Credenciales incorrectas"
        else correcta
            API-->>CTX: 200 { token, user } + cookie de renovación
            CTX->>CTX: token de acceso en memoria<br/>status = authenticated
        end
    end
```

El mensaje de error es **el mismo** para "email no existe" y "contraseña incorrecta", para no
revelar qué emails están registrados.

## Peticiones protegidas

```mermaid
sequenceDiagram
    participant P as Página
    participant AX as api/client.js
    participant RA as requireAuth
    participant DB as MongoDB
    participant C as Controlador
    participant CTX as AuthContext

    P->>AX: petición
    AX->>AX: interceptor de request:<br/>Authorization: Bearer <token>
    AX->>RA: petición
    alt sin cabecera, token inválido o caducado
        RA-->>AX: 401
    else token válido
        RA->>DB: User.findById(payload.userId)
        alt el usuario ya no existe
            RA-->>AX: 401
        else existe
            RA->>C: req.user = user
            C-->>AX: respuesta
        end
    end
    alt respuesta 401 y la petición llevaba token
        AX->>AX: interceptor de response:<br/>renueva con la cookie y repite la petición<br/>(ver «Cuando el token de acceso caduca»)
        opt la renovación falla o la repetición vuelve a dar 401
            AX->>CTX: oyente de alCaducarSesion
            CTX->>CTX: LOGOUT → status = unauthenticated
            Note over CTX: PrivateRoute redirige a /login<br/>con React Router (sin recargar)
        end
    end
    AX-->>P: respuesta o error
```

`requireAuth` consulta la base de datos en cada petición. Tiene un coste, pero hace que un
usuario borrado deje de tener acceso aunque su token no haya caducado.

## Rol de administrador

Desde el bloque 11b, el usuario tiene `rol` (`usuario` o `admin`). Ninguna ruta de la API lo
acepta: se asigna con `npm run admin` ([operaciones.md](operaciones.md)). Las rutas de admin
llevan `requireAuth` y después `requireAdmin`; como `requireAuth` lee el usuario de la base en
cada petición, quitar el rol tiene efecto al momento. El cliente recibe `rol` para mostrar u
ocultar la página de developer, pero quien decide es el servidor (403).

Las rutas de admin son las de `/api/admin` (página `/developer`). Son las únicas que leen datos de
todos los usuarios, así que devuelven solo lo imprescindible: de cada usuario, nombre, email,
registro, último acceso, rol y recuentos, con la lista de campos escrita a mano en el `select`
(nunca fecha de nacimiento, peso, altura ni género).

## Al abrir la app

El token de acceso vive en memoria, así que al recargar no existe: se pide uno con la cookie.

```mermaid
flowchart TD
    A["AuthProvider se monta<br/>status = loading"] --> B["POST /api/auth/refresh<br/>(el navegador envía la cookie)"]
    B -- 200 --> D["token de acceso en memoria<br/>cookie nueva (rotación)<br/>status = authenticated"]
    B -- 401 --> F["status = unauthenticated"]
    F --> G["PrivateRoute → Navigate a /login"]
    D --> H["PrivateRoute renderiza la página"]
```

Mientras `status = loading`, `PrivateRoute` muestra "Cargando...". Si el servidor estaba dormido
(arranque en frío de Render), debajo aparece el aviso "Despertando el servidor…"; ver
[arquitectura.md](arquitectura.md#arranque-en-frío-de-render).

La intro de bienvenida se decide antes de saber si la sesión vale, con un indicador sin datos en
localStorage (`yieldfit_con_sesion`, `utils/indicadorSesion.js`).

## Cuando el token de acceso caduca

```mermaid
sequenceDiagram
    participant P as Pantalla
    participant AX as api/client.js
    participant API as API

    P->>AX: petición
    AX->>API: Authorization: Bearer (caducado)
    API-->>AX: 401
    AX->>API: POST /auth/refresh (cookie)
    Note over AX: si fallan varias a la vez,<br/>comparten esta renovación
    API-->>AX: token nuevo + cookie nueva
    AX->>API: la misma petición, con el token nuevo
    API-->>AX: 200
    AX-->>P: respuesta (la pantalla no se entera)
```

Si la renovación falla (cookie caducada, revocada o robada) o la petición repetida vuelve a dar
401, la sesión ha caducado de verdad: `api/client.js` lo anuncia, `AuthContext` cierra la sesión y
`PrivateRoute` lleva a `/login` sin recargar. Un 401 **sin** token (contraseña incorrecta en el
login) no es una sesión caducada.

**Rotación y margen de gracia:** cada token de renovación sirve una vez. Si dos pestañas renuevan
casi a la vez con el mismo, la segunda se acepta dentro de 30 s. Un token gastado hace más tiempo
que vuelve a aparecer se trata como robado: se borra toda su familia (los tokens de ese inicio de
sesión) y hay que volver a entrar.

## Cerrar sesión

`POST /api/auth/logout` invalida el token de renovación de este dispositivo (y su familia) y borra
la cookie; el cliente olvida el token de acceso. Si la petición falla (sin conexión), se sale
igualmente en el cliente. Los demás dispositivos del usuario siguen dentro.

Desde el bloque 11b, cerrar sesión **borra también lo guardado en el dispositivo** (todas las claves
`yieldfit_`, `utils/datosLocales.js`): quien entre después en ese mismo móvil no ve el entreno a
medias ni las preferencias del anterior. Si hay un entreno sin terminar, Perfil avisa antes de
cerrar la sesión. Cuando la sesión caduca sola no se borra nada: al volver a entrar, el entreno
sigue donde estaba.

## Borrar la cuenta

Desde el bloque 11b, Perfil → "Eliminar mi cuenta" (`pages/Profile/EliminarCuenta.jsx`) borra el
usuario y **todos** sus datos: ejercicios, rutinas, sesiones, grupos, reportes de fallos y tokens
de renovación (así sus otros dispositivos tampoco pueden renovar la sesión).

```mermaid
sequenceDiagram
    participant P as EliminarCuenta.jsx
    participant CTX as AuthContext
    participant API as DELETE /api/auth/me
    participant DB as MongoDB

    P->>CTX: eliminarCuenta(contraseña)
    CTX->>API: { password } (con requireAuth)
    alt contraseña incorrecta
        API-->>P: 403 (5 fallos en 15 min → 429)
    else correcta
        rect rgba(62, 248, 126, 0.12)
        Note over API,DB: transacción (utils/borrarCuenta.js)
        API->>DB: deleteMany en las 6 colecciones con userId
        API->>DB: User.deleteOne
        end
        API-->>CTX: 204 + borra la cookie
        CTX->>CTX: borra lo guardado en el dispositivo (yieldfit_*)<br/>status = unauthenticated → /login
    end
```

- **Vuelve a pedir la contraseña**, aunque la sesión sea válida: quien encuentre la app abierta
  en un móvil ajeno no puede borrar la cuenta. Tiene su propio límite: 5 fallos cada 15 minutos.
- **403 y no 401** si la contraseña no es correcta: un 401 haría que el cliente renovara la
  sesión, repitiera la petición y, al volver a fallar, la cerrara.
- **Transacción:** o se borra todo o no se borra nada. La lista de colecciones está en
  `MODELOS_DEL_USUARIO`; `server/utils/borrarCuenta.test.js` falla si un modelo con `userId` no
  está en ella.
- **En el dispositivo** se borran todas las claves `yieldfit_` de localStorage
  (`utils/datosLocales.js`): sesión activa, preferencias y orden de los grupos.

## Cambiar la contraseña

Desde el bloque 11b, Perfil → "Cambiar contraseña" (`PUT /api/auth/me/password` con
`{ actual, nueva }`):

- Pide la **contraseña actual** (403 si no es correcta, por lo mismo que al borrar la cuenta) y
  comparte con el borrado el límite de 5 fallos cada 15 minutos.
- La nueva pasa por la validación del modelo (mínimo 8 caracteres) y por `pre('save')`, que la
  hashea; tiene que ser distinta de la actual.
- En la misma transacción se borran **todos los tokens de renovación** del usuario: se cierran las
  sesiones de sus otros dispositivos (si alguien le había robado la sesión, queda fuera). Este
  dispositivo recibe una sesión nueva en la respuesta. Los tokens de acceso de los otros valen
  hasta 15 minutos más.

Al cambiarla se envía el email "Tu contraseña ha cambiado" (ver abajo).

## Recuperar la contraseña por email

Desde el bloque 11b, "¿Olvidaste tu contraseña?" en el login. El email lo envía **Resend** desde
`no-responder@mail.yieldfit.app` (configuración en [operaciones.md](operaciones.md#envío-de-emails-resend)).

```mermaid
sequenceDiagram
    participant R as /recuperar
    participant API as API
    participant DB as MongoDB
    participant RS as Resend
    participant E as /restablecer

    R->>API: POST /auth/forgot-password { email }
    API-->>R: 200, siempre el mismo mensaje
    Note over API: después de responder
    alt la cuenta existe
        API->>DB: borra sus enlaces sin usar y guarda la huella del nuevo (30 min)
        API->>RS: email con yieldfit.app/restablecer#token=…
    end
    E->>API: POST /auth/reset-password { token, password }
    rect rgba(62, 248, 126, 0.12)
    Note over API,DB: transacción
    API->>DB: gasta el enlace (si no vale → 400, no se toca nada)
    API->>DB: contraseña nueva (validación + hash)
    API->>DB: borra TODOS sus tokens de renovación y enlaces
    end
    API->>RS: email "Tu contraseña ha cambiado"
    API-->>E: 200 → al login con "Contraseña cambiada"
```

- **El enlace:** token aleatorio de 256 bits; en la base solo su huella SHA-256
  (`PasswordReset`, con índice TTL). **Caduca en 30 minutos**, **sirve una vez** (se gasta de
  forma atómica) y pedir otro anula el anterior.
- **El token va detrás de `#`:** el navegador no envía esa parte de la URL a ningún servidor, así
  que no queda en los logs de Vercel ni en la cabecera `Referer`. `/restablecer` lo lee, lo quita
  de la barra de direcciones y lo manda en el cuerpo del POST.
- **Misma respuesta exista o no la cuenta**, y se responde **antes** de buscarla y enviar el
  email: si se esperara a Resend, la respuesta tardaría más cuando existe. Ojo: el registro sí
  revela si un email existe (409 "Ya existe una cuenta con ese email"); ocultarlo exigiría
  confirmar el email por correo.
- **Límites:** pedir el enlace, 3 por hora por email (que nadie llene el buzón de otro, y protege
  el cupo de 100 envíos al día de Resend) y 5 por hora por IP; ponerla con el enlace, 10 cada 15
  minutos por IP.
- **Al restablecerla se cierran todas las sesiones**, y no se inicia sesión: se va al login.
- **Aviso "Tu contraseña ha cambiado"** al restablecerla y al cambiarla en Perfil: si no fuiste
  tú, te enteras. Se envía sin esperar; si falla, solo se anota en el log.
- **En local sin `RESEND_API_KEY` no se envía nada:** el email, con su enlace, sale en la consola
  del servidor. En producción, sin clave el servidor no arranca.

**Plan B:** si el email no llega, `npm run restablecer -- correo` pone una contraseña temporal y
cierra todas sus sesiones ([operaciones.md](operaciones.md)). Se la das por un canal seguro y la
cambia en Perfil al entrar.

## Limitaciones conocidas

- Un token de acceso robado vale hasta 15 minutos: no se puede revocar uno a uno (no se
  consulta ninguna lista en cada petición).
- La cookie de renovación funciona porque la app y la API son el mismo sitio (`yieldfit.app`).
  En la app de iPhone (bloque 12) no habrá cookie de ese sitio: el token de renovación irá en el
  almacenamiento seguro del sistema.
- El límite de intentos es por IP y email: un ataque repartido entre muchas IP no se frena así.
  Los contadores están en memoria y se ponen a cero si Render reinicia el servidor.
- La IP depende de cuántos proxies tiene Render delante (3 hoy); ver
  [La IP real detrás de Render](#la-ip-real-detrás-de-render).

## App móvil: el "modo móvil" (bloque 12a)

Una app nativa no tiene un navegador que guarde la cookie de renovación de forma fiable. Guarda el
token de renovación en el **almacenamiento seguro del móvil** (Keychain en iOS, Keystore en
Android, con `expo-secure-store`) y lo manda en el cuerpo. El servidor decide por dónde viaja en
`server/utils/transporteRenovacion.js`:

```mermaid
flowchart TD
    P["Petición a registro, login, /refresh,<br/>/logout o cambiar la contraseña"] --> M{"¿Método distinto de GET y HEAD,<br/>con X-Cliente: movil y SIN Origin?"}
    M -- "sí (app nativa)" --> MV["Modo móvil: el token de renovación<br/>va y viene en el cuerpo (refreshToken).<br/>Ninguna cookie."]
    M -- "no (navegador, o falta algo)" --> W["Modo web: cookie httpOnly,<br/>como siempre. El cuerpo se ignora."]
    MV --> R["Igual en los dos: rotación, gracia de 30 s,<br/>detección de reutilización, revocación al salir<br/>y límites de intentos"]
    W --> R
```

- **Por qué sin `Origin`:** un navegador pone `Origin` en toda petición salvo GET y HEAD, y el
  JavaScript de una página no puede quitarla (cabecera "prohibida"). Así, ninguna web —tampoco una
  maliciosa— puede pedir el token en el cuerpo, donde su JavaScript lo leería. Un script fuera del navegador (curl) sí puede
  usar el modo móvil, pero solo con un token que ya tenga o con la contraseña: no gana nada que no
  tuviera.
- **Nunca en GET ni HEAD:** son los únicos métodos en los que un navegador puede no mandar `Origin`
  (una navegación, una imagen). Las rutas que tocan el token son POST (registro, login, `/refresh`,
  `/logout`) o PUT (cambiar la contraseña), así que todas funcionan desde la app: al cambiar la
  contraseña, el token nuevo vuelve en el cuerpo. **Borrar la cuenta** (`DELETE`) también: el
  servidor borra todos los tokens con la cuenta y la app olvida el suyo.
- **En la app** (`mobile/src/api/clienteApi.js`): el token de acceso vive en memoria; el de
  renovación, en el almacenamiento seguro (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`: no viaja a las copias
  de iCloud ni a otro móvil). Un 401 renueva una vez y repite; dos renovaciones a la vez gastan el
  token una sola vez. Un 401 en `/refresh` borra el token guardado; un 429 no (es pasajero).
- **Pruebas:** `server/utils/transporteRenovacion.test.js` (la decisión, sin base de datos),
  `server/scripts/pruebas/authMovil.e2e.js` (cada caso contra el servidor de desarrollo, con una
  cuenta inventada que se borra al final) y `mobile/src/api/clienteApi.test.js` (el cliente de la
  app con un servidor falso).

## Límite de intentos

Desde el bloque 11 ([0035](../DECISIONS.md)), `middlewares/limiteIntentos.js`:

| Ruta | Límite | Qué cuenta |
|---|---|---|
| `POST /api/auth/login` | 5 cada 15 min por IP + email | solo los fallos (un acierto no suma) |
| `POST /api/auth/register` | 5 por hora por IP | cada registro |
| `POST /api/reports` | 5 por hora por usuario (bloque 11b) | los reportes guardados (un 400 no suma) |
| `DELETE /api/auth/me` y `PUT /api/auth/me/password` | 5 cada 15 min por usuario, **compartido** entre las dos (bloque 11b) | solo las contraseñas incorrectas |
| `POST /api/auth/forgot-password` | 3 por hora por email y 5 por hora por IP (bloque 11b) | todas, exista o no la cuenta |
| `POST /api/auth/reset-password` | 10 cada 15 min por IP (bloque 11b) | todas |
| `POST /api/auth/refresh` | 60 por minuto por IP, igual en la web y la app (bloque 12a) | todas: frena que se sature la base con tokens inventados |

Al pasarse, el servidor responde **429** con "Demasiados intentos… Vuelve a intentarlo en N
minutos", que el formulario muestra tal cual.

### La IP real detrás de Render

El límite depende de `req.ip`. Entre el usuario y Express hay **tres proxies**, y cada uno añade
al final de la cabecera `X-Forwarded-For` la IP que ve ([0038](../DECISIONS.md)):

```mermaid
flowchart LR
    U["Usuario"] --> CF["Cloudflare"] --> R["Red interna<br/>de Render"] --> L["Proxy local<br/>(::1)"] --> E["Express"]
```

Lo que llega a Express es `X-Forwarded-For: [lo que mande el cliente…], usuario, Cloudflare, Render`,
y la conexión viene del proxy local. Con **`trust proxy` a 3** (`TRUST_PROXY`, por defecto 3),
Express cuenta tres saltos desde el final y se queda con el siguiente: la IP del usuario. Lo que
un cliente escriba en `X-Forwarded-For` queda por delante y se ignora.

**Si Render cambia la cadena,** la cuenta deja de cuadrar: con un proxy más, `req.ip` sería una IP
de Cloudflare (límites compartidos por todos); con uno menos, sería lo que mande el cliente. Se
comprueba en los logs de Render (morgan escribe `req.ip` en cada petición: tiene que ser la IP
real) y con esta prueba, que debe devolver la IP real y no `1.2.3.4` en los logs:

```bash
curl -s -H "X-Forwarded-For: 1.2.3.4" https://api.yieldfit.app/api/health
```

Se corrige cambiando `TRUST_PROXY` en Render, sin tocar código.

**Mismo tiempo exista o no el email:** si el email no existe, el login compara la contraseña
contra un hash falso con el mismo coste. Antes respondía antes (se saltaba bcrypt) y, midiendo
el tiempo, se podía saber qué emails están registrados.
