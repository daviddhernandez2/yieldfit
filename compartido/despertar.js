// Detecta si el servidor está "despertando" (arranque en frío de Render) y lo anuncia. Lo usan la web
// (interceptores de axios, client/src/api/client.js) y la app (su fetch, mobile/src/api/sesion.js);
// estaba en client/src/utils/wakingUp.js y pasó aquí en el bloque 12c.
//
// Con el plan gratuito, Render apaga el servidor tras ~15 min sin uso y la siguiente
// petición tarda 30-60 s. No hay forma de saber desde el cliente si el servidor está
// dormido; lo que sí se ve es que una petición tarda. Regla: si alguna petición lleva
// más de UMBRAL_MS sin respuesta, el estado es "despertando" hasta que todas las
// peticiones lentas terminen (con respuesta o con error).
//
// Es un "tablón de anuncios" (pub-sub) porque quien detecta la lentitud vive fuera de React
// (los interceptores o el fetch). Los componentes lo leen con useSyncExternalStore
// (DECISIONS.md, 0025).

// 4 s: por debajo es una carga normal; por encima, casi seguro un arranque en frío.
// Si el aviso saliera antes, aparecería en cada carga en una red móvil lenta.
export const UMBRAL_MS = 4000;

// Un tablón. Se crea uno por aplicación (abajo); la función existe para poder probarlo con un umbral
// de milisegundos (despertar.test.js) en vez de esperar 4 s.
export const crearTablonDespertar = (umbral = UMBRAL_MS) => {
  let peticionesLentas = 0;
  let despertando = false;
  const oyentes = new Set();

  // Solo avisa si el valor cambia: así los componentes no se repintan sin motivo.
  const publicar = () => {
    const ahora = peticionesLentas > 0;
    if (ahora === despertando) return;
    despertando = ahora;
    oyentes.forEach((oyente) => oyente());
  };

  return {
    // Las dos funciones que pide useSyncExternalStore: suscribirse y leer el valor.
    suscribirse: (oyente) => {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    estaDespertando: () => despertando,

    // Se llama cuando sale una petición. Devuelve la función que hay que llamar cuando
    // termine. Si termina antes del umbral, el temporizador se cancela y nadie se entera.
    vigilarPeticion: () => {
      let esLenta = false;
      const temporizador = setTimeout(() => {
        esLenta = true;
        peticionesLentas += 1;
        publicar();
      }, umbral);

      let terminada = false;
      return () => {
        if (terminada) return; // por si se llama dos veces: no restar de más
        terminada = true;
        clearTimeout(temporizador);
        if (esLenta) {
          peticionesLentas -= 1;
          publicar();
        }
      };
    },
  };
};

// El tablón de la aplicación (uno en la web y otro en la app: cada una carga su copia del módulo).
export const { suscribirse, estaDespertando, vigilarPeticion } = crearTablonDespertar();
