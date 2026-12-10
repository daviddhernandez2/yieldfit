---
id: "14"
titulo: "Uso sin conexión"
estado: en curso
orden: 1
inicio: 2026-12-10
cierre:
tags: [bloque]
---
# Bloque 14 — Uso sin conexión

[← Índice](../README.md)

Caché local para empezar y entrenar sin red y bandeja de salida idempotente para guardar las sesiones. Solo la app. Detalle en [la visión](../vision.md#14--uso-sin-conexión-app-móvil).

## Cómo estaba (2026-12-10)

- La sesión en curso ya vive en un archivo del móvil y, si al terminar no hay red, queda **una**
  pendiente que se reintenta sola (bloque 12, `mobile/src/sesion/guardado.js`). Los duplicados se
  evitan buscando la misma hora de inicio entre las 20 últimas sesiones.
- **Abrir la app sin red llevaba al login**, aunque hubiera sesión y un entreno a medias:
  `restaurarSesion` fallaba por la red y la entrada lo trataba como sesión caducada.
- Sin red no se podía empezar: rutinas, ejercicios y "la vez anterior" se piden cada vez.
- Con una pendiente no se podía empezar otra.

## Plan (aprobado por David el 2026-12-10)

- **Entrar sin red:** si el token de renovación no se puede comprobar por la red (no porque haya
  caducado), se entra con el último usuario guardado en el móvil.
- **Caché de todas las lecturas** (decisión de David, opción A): el cliente de la API guarda cada GET
  bueno en un archivo y, sin red, devuelve el último con su hora. Para entrenar, además, se piden de
  antemano la vez anterior y el panel de los ejercicios de las rutinas.
- **Bandeja de salida:** varias sesiones terminadas sin red, en orden, que se suben solas. Cada una
  lleva un `clienteId` generado en el móvil con índice único en el servidor: un reintento devuelve la
  que ya existe y nunca duplica (sustituye a la búsqueda entre las 20 últimas). Índice nuevo en
  producción.
- **Récords provisionales** mientras no se suben; los definitivos los calcula el servidor.
- **La bandeja va con el usuario:** si caduca el token, al volver a entrar con la misma cuenta se
  sube lo pendiente.
- **Editar una sesión guardada sin red, no** (recomendación aceptada): se avisa de que hace falta
  conexión, para que no choque con un cambio hecho en la web.

**Descartado:** motores de sincronización (WatermelonDB, PowerSync…), demasiada infraestructura para
un solo tipo de dato que subir; la web sin conexión (asume red).

## Pasos

- [x] Diseño en el artefacto (tarjeta Sin conexión): el aviso, los entrenos por subir, los récords
  provisionales y el diálogo de editar. Aprobado el 2026-12-10.
- [x] Servidor: `clienteId`, su índice y el `POST` idempotente. Si llega un `clienteId` ya
  guardado, se responde 200 con la sesión que ya existe; si llegan dos a la vez, el índice único
  deja pasar uno y el otro recibe la misma. Sin `clienteId` (la web) todo sigue igual.
- [x] App: entrar sin red y la caché de lecturas. `mobile/src/api/cacheLecturas.js` guarda la última
  respuesta buena de cada GET (un archivo por lectura en los documentos de la app, con un índice y
  un tope de 200, que borra las más antiguas); el cliente la devuelve solo si la petición no llega
  al servidor. Es de un usuario: se borra al cerrar sesión, al borrar la cuenta o al entrar con otra.
  Al abrir sin red, o con el servidor sin responder bien (429, 5xx), se entra con el último usuario
  guardado; con un 401, al inicio de sesión como siempre. La pestaña Entrenar pide de antemano lo
  de cada rutina (como mucho cada 30 min) y el contexto ordena sus ids para que la ruta sea la misma.
  El aviso va en `Cabecera`, así sale en todas las pestañas; su hora es la de lo más antiguo enseñado
  desde que se fue la red, de cualquier pestaña (no solo de esa, como decía el diseño: casi siempre
  coinciden y así no hay que llevar la cuenta por pestaña). Icono `sinConexion` en `compartido/`.
- [x] App: la bandeja de salida, los récords provisionales y el aviso. Terminar sin red pasa el
  entreno a la bandeja (`bandeja-salida.json`) con su `clienteId` y deja libre la sesión en curso.
  `src/sesion/subida.js` la sube desde las pestañas: al abrir, al volver a la app, al volver la red
  y cada 30 s mientras quede algo. Terminar y subir van en fila, así que nunca coinciden dos envíos.
  Un 4xx al subir devuelve el entreno a "en curso" si está libre; si no, espera apartado. "Por
  subir" va en el Calendario y los récords provisionales salen en el aviso de siempre con su marca.
  La pendiente de antes del bloque (sin `clienteId`) pasa a la bandeja una vez, tras mirar si ya
  llegó. Cerrar sesión no borra la bandeja: espera a que vuelva a entrar esa cuenta (decisión de
  David, 2026-12-10); solo se borra al eliminar la cuenta.
- [x] App: editar un entreno guardado sin red abre el diálogo "Hace falta conexión".
- [ ] Cierre: DECISIONS, esta página, NOW.md, el roadmap y la operación del índice en producción.
