// Fichas de los presets (bloque 13b, D12): cómo se hace cada ejercicio, escrita por nosotros, la
// misma para todos y de solo lectura. Las revisa David por grupo muscular antes del commit.
//
// Por qué aquí y no en otro sitio (D12):
//   - No se copia en el ejercicio de cada usuario: corregir una ficha llega a todos sin migrar.
//   - No va en compartido/: cambiar un texto obligaría a publicar una versión nueva de la app.
//   - El servidor la añade solo al detalle del ejercicio (GET /api/exercises/:id), no a la lista.
//
// Campos (siempre los mismos, para que la web y la app los pinten igual):
//   variante     la técnica sobre la que está hecho el mapa de músculos (D2). Si cambias la
//                técnica, cambian los músculos, y la ficha lo dice.
//   tecnica      3 o 4 puntos clave.
//   errores      2 o 3 errores comunes.
//   perfil       el porqué del perfil de resistencia del preset (D11). ⚠ cuando depende de la
//                máquina o de cómo se coloca la polea: el texto dice cuándo cambiarlo. null en
//                los que no tienen perfil (isométricos y russian twist); el porqué, en la variante.
//   referencias  solo si la ficha se apoya en un estudio.
//
// Los músculos no van aquí: salen del mapa (D2), para que no haya dos fuentes que se contradigan.

export const FICHAS_PRESETS = {
  // --- Pecho (aprobadas el 2026-12-07) ---
  'banca-barra': {
    variante: 'Banco plano, agarre algo más ancho que los hombros y la barra baja a la parte baja del pecho, con los codos entre 45 y 70° del torso.',
    tecnica: [
      'Escápulas juntas y hacia abajo, glúteos en el banco y pies firmes en el suelo.',
      'Baja controlado hasta tocar el pecho, sin rebotar.',
      'Empuja hacia arriba y un poco hacia atrás, hasta la vertical de los hombros.',
    ],
    errores: [
      'Rebotar la barra en el pecho.',
      'Abrir los codos a 90°: carga el hombro.',
      'Levantar los glúteos para mover más peso.',
    ],
    perfil: 'La palanca sobre el hombro es máxima abajo, con el pecho estirado, y casi desaparece con los brazos verticales. Te atascas un poco por encima del pecho, pero eso es tu curva de fuerza, no el perfil.',
    referencias: [],
  },
  'banca-mancuernas': {
    variante: 'Banco plano, mancuernas a los lados del pecho y codos a unos 45° del cuerpo.',
    tecnica: [
      'Escápulas juntas y hacia abajo toda la serie.',
      'Baja hasta notar el estiramiento del pecho; puede ser algo más que con barra, si el hombro lo tolera.',
      'Sube hacia arriba y un poco hacia dentro.',
    ],
    errores: [
      'Chocar las mancuernas arriba.',
      'Recortar el recorrido al subir el peso.',
      'Dejarlas caer al final de la serie sin control.',
    ],
    perfil: 'Igual que con barra: máxima palanca abajo, nula arriba.',
    referencias: [],
  },
  'inclinado-barra': {
    variante: 'Banco a 30–45°; la barra baja a la parte alta del pecho, bajo las clavículas. El deltoides anterior trabaja más que en plano.',
    tecnica: [
      'Escápulas atrás y abajo.',
      'Baja la barra bajo las clavículas.',
      'Empuja en vertical.',
    ],
    errores: [
      'Banco por encima de 45°: se acerca al press militar.',
      'Bajar la barra a mitad del pecho o al cuello.',
      'Despegar los glúteos.',
    ],
    perfil: 'Máxima palanca abajo, con el pecho estirado.',
    referencias: ['Rodríguez-Ridao et al. (2020), Int J Environ Res Public Health: en electromiografía, la porción clavicular del pecho se activa más a unos 30°; a partir de 45° gana el deltoides anterior. Mide activación, no crecimiento.'],
  },
  'inclinado-mancuernas': {
    variante: 'Banco a 30–45° y mancuernas a los lados de la parte alta del pecho.',
    tecnica: [
      'Escápulas atrás y abajo.',
      'Baja hasta notar el estiramiento.',
      'Sube hacia arriba y un poco hacia dentro, sin chocarlas.',
    ],
    errores: [
      'Banco demasiado vertical.',
      'Codos a 90°.',
      'Recortar el recorrido.',
    ],
    perfil: 'Como el inclinado con barra: máxima palanca abajo, con el pecho estirado.',
    referencias: ['Rodríguez-Ridao et al. (2020), Int J Environ Res Public Health: en electromiografía, la porción clavicular del pecho se activa más a unos 30°; a partir de 45° gana el deltoides anterior. Mide activación, no crecimiento.'],
  },
  aperturas: {
    variante: 'Banco plano y codos un poco flexionados y fijos: los brazos abren y cierran en arco.',
    tecnica: [
      'El ángulo del codo no cambia en toda la serie.',
      'Baja en arco hasta notar el estiramiento, con los brazos más o menos a la altura del torso.',
      'Cierra como si abrazaras un barril.',
      'Para con los brazos verticales.',
    ],
    errores: [
      'Doblar y estirar los codos: lo conviertes en un press.',
      'Bajar más de lo que el hombro tolera.',
      'Usar tanto peso que no controlas la bajada.',
    ],
    perfil: 'Con los brazos horizontales la palanca es máxima; arriba, con los brazos verticales, es nula. Es el más claro de los alargados.',
    referencias: [],
  },
  'cruces-polea': {
    variante: 'De pie, un paso por delante de las poleas, con las poleas a la altura del hombro o algo por encima.',
    tecnica: [
      'Codos un poco flexionados y fijos.',
      'Torso algo inclinado hacia delante.',
      'Junta las manos delante del pecho.',
      'Vuelve controlando hasta notar el estiramiento.',
    ],
    errores: [
      'Tirar doblando los codos.',
      'Dejar que el peso te lleve los hombros hacia delante.',
      'Perder la postura para mover más peso.',
    ],
    perfil: '⚠ El cable mantiene la tensión en todo el recorrido. Cuanto más adelantado te pongas respecto a las poleas, más se acerca a alargado; si tu forma de hacerlo es esa, cámbialo.',
    referencias: [],
  },
  'press-maquina-pecho': {
    variante: 'Sentado, con la espalda apoyada y los asideros a la altura de la mitad del pecho.',
    tecnica: [
      'Ajusta el asiento para que los asideros queden a la mitad del pecho.',
      'Escápulas atrás.',
      'Empuja sin bloquear los codos de golpe.',
      'Vuelve controlado hasta notar el estiramiento.',
    ],
    errores: [
      'Asiento mal ajustado: el hombro se va hacia delante.',
      'Despegar la espalda.',
      'Recortar el recorrido.',
    ],
    perfil: '⚠ Depende de la máquina. Con leva suele ser constante; las de palanca sin leva se parecen al press con barra (alargado). Cámbialo si la tuya es así.',
    referencias: [],
  },
  'fondos-paralelas': {
    variante: 'Torso casi vertical y codos hacia atrás: trabajan sobre todo el tríceps y el deltoides anterior. Si te inclinas hacia delante, trabaja más el pecho y puedes editar los músculos.',
    tecnica: [
      'Hombros abajo, lejos de las orejas.',
      'Baja hasta que el hombro quede a la altura del codo o algo por debajo, si no molesta.',
      'Sube hasta estirar los codos.',
      'Apunta solo el lastre.',
    ],
    errores: [
      'Bajar demasiado con los hombros adelantados: carga la parte delantera del hombro.',
      'Balancear las piernas.',
      'Recortar el recorrido.',
    ],
    perfil: 'Abajo, con el hombro extendido y los codos muy flexionados, la palanca es máxima.',
    referencias: [],
  },
  flexiones: {
    variante: 'Manos a la altura del pecho, algo más anchas que los hombros, y el cuerpo recto.',
    tecnica: [
      'Glúteos y abdomen apretados: el cuerpo, en línea.',
      'Codos a unos 45°.',
      'Baja hasta que el pecho casi toque el suelo.',
      'Empuja hasta estirar los brazos.',
    ],
    errores: [
      'Cadera caída o en pico.',
      'Recorrido a medias.',
      'Codos a 90°.',
    ],
    perfil: 'Como el press banca: máxima palanca abajo.',
    referencias: [],
  },

  // --- Espalda (aprobadas el 2026-12-07) ---
  dominadas: {
    variante: 'Agarre prono algo más ancho que los hombros, desde colgado con los brazos estirados hasta que la barbilla pase la barra. Con agarre supino trabaja más el bíceps.',
    tecnica: [
      'Empieza colgado, con los hombros activos, no hundidos hacia las orejas.',
      'Tira llevando los codos hacia abajo y a los costados.',
      'Sube hasta pasar la barbilla y baja controlado hasta estirar los brazos.',
      'Apunta solo el lastre (0 si no llevas).',
    ],
    errores: [
      'Balancearte para subir.',
      'Medias repeticiones sin estirar los brazos abajo.',
      'Estirar el cuello para llegar a la barra.',
    ],
    perfil: 'Colgado, con los brazos casi verticales, la palanca sobre el hombro es pequeña; es máxima a mitad, con los brazos cerca de la horizontal.',
    referencias: [],
  },
  jalon: {
    variante: 'Sentado con los muslos sujetos, agarre prono algo más ancho que los hombros y la barra hasta la parte alta del pecho.',
    tecnica: [
      'Pecho alto, torso un poco inclinado hacia atrás.',
      'Codos hacia abajo y a los costados.',
      'Barra a la parte alta del pecho.',
      'Sube controlado hasta estirar los brazos.',
    ],
    errores: [
      'Llevar la barra detrás de la nuca.',
      'Echar el torso atrás para mover el peso.',
      'Dejar que la barra suba de golpe.',
    ],
    perfil: 'Como las dominadas: máximo a mitad del recorrido, con los brazos cerca de la horizontal.',
    referencias: [],
  },
  'remo-barra': {
    variante: 'Torso inclinado a 45° o más, espalda neutra y la barra hacia el ombligo, con los codos separados del cuerpo unos 45°. Si los pegas al cuerpo, se parece al remo con mancuerna.',
    tecnica: [
      'Rodillas algo flexionadas y cadera atrás.',
      'Tira juntando las escápulas al final.',
      'Baja controlado hasta estirar los brazos sin redondear la espalda.',
    ],
    errores: [
      'Incorporarte para subir la barra.',
      'Redondear la espalda baja.',
      'Tirones.',
    ],
    perfil: 'La barra cuelga vertical. Abajo, con los brazos verticales, la palanca sobre el hombro es nula; arriba, con los codos atrás, es máxima.',
    referencias: [],
  },
  'remo-mancuerna': {
    variante: 'Una mano y una rodilla en el banco, el codo pegado al cuerpo y la mancuerna hacia la cadera.',
    tecnica: [
      'Espalda plana, casi paralela al suelo.',
      'Lleva el codo hacia atrás y hacia la cadera.',
      'Junta la escápula arriba.',
      'Baja hasta estirar el brazo.',
    ],
    errores: [
      'Girar el torso para subir.',
      'Tirar del codo hacia arriba en vez de hacia atrás.',
      'Recortar abajo.',
    ],
    perfil: 'Como el remo con barra: nula abajo, máxima arriba.',
    referencias: [],
  },
  'remo-maquina': {
    variante: 'Sentado con el pecho apoyado, agarre neutro y codos cerca del cuerpo.',
    tecnica: [
      'Ajusta el asiento para que los brazos queden rectos, a la altura de la parte baja del pecho.',
      'Tira de los codos hacia atrás juntando las escápulas.',
      'Vuelve controlado hasta estirar los brazos.',
    ],
    errores: [
      'Despegar el pecho del apoyo.',
      'Recortar el recorrido.',
      'Tirones.',
    ],
    perfil: '⚠ Depende de la máquina. Con leva suele ser constante; las de palanca para discos se parecen al remo con barra (acortado). Cámbialo si la tuya es así.',
    referencias: [],
  },
  'remo-polea-baja': {
    variante: 'Sentado, pies en el apoyo, agarre en V y codos pegados, tirando hacia el abdomen.',
    tecnica: [
      'Espalda neutra y torso casi vertical.',
      'Codos hacia atrás, juntando las escápulas.',
      'Vuelve estirando los brazos sin redondear la espalda.',
    ],
    errores: [
      'Balancear el torso para mover el peso.',
      'Redondear la espalda baja al volver.',
      'Encoger los hombros.',
    ],
    perfil: 'El cable tira casi en horizontal, a la altura del abdomen, así que la palanca cambia poco.',
    referencias: [],
  },
  'pullover-polea': {
    variante: 'De pie frente a la polea alta, con los brazos casi rectos: bajas la barra o la cuerda en arco hasta los muslos.',
    tecnica: [
      'Torso algo inclinado y cadera atrás.',
      'Codos un poco flexionados y fijos.',
      'Baja en arco hasta los muslos.',
      'Vuelve hasta notar el estiramiento del dorsal, con los brazos por encima de la cabeza.',
    ],
    errores: [
      'Doblar los codos: se convierte en un jalón.',
      'Mover el torso.',
      'Encoger los hombros.',
    ],
    perfil: '⚠ La palanca es máxima cuando los brazos quedan perpendiculares al cable, normalmente a mitad del recorrido. Depende de lo lejos que te pongas de la polea.',
    referencias: [],
  },
  'peso-muerto': {
    variante: 'Convencional, pies a la anchura de la cadera y la barra desde el suelo con la espalda neutra. Isquios y erectores trabajan mucho, pero casi sin cambiar de longitud, y el mapa cuenta los músculos que mueven la articulación.',
    tecnica: [
      'Barra sobre la mitad del pie, pegada a las piernas.',
      'Hombros sobre la barra o algo por delante, y pecho alto.',
      'Empuja el suelo, extendiendo cadera y rodillas a la vez.',
      'Baja llevando la cadera atrás, con la barra pegada.',
    ],
    errores: [
      'Redondear la espalda baja.',
      'Alejar la barra del cuerpo.',
      'Echarte atrás arriba.',
    ],
    perfil: 'La palanca sobre la cadera es máxima abajo, con el torso inclinado y el glúteo estirado; de pie es nula.',
    referencias: [],
  },
  'extension-lumbar': {
    variante: 'La espalda se redondea al bajar y se estira al subir, además de moverse la cadera. Si lo haces con la espalda recta, los erectores no se mueven y trabajan glúteo e isquios: puedes editar los músculos.',
    tecnica: [
      'La almohadilla, justo por debajo de la cadera, para que la cadera pueda doblarse.',
      'Baja controlado.',
      'Sube hasta alinear el torso con las piernas, sin pasar.',
      'Con lastre: un disco contra el pecho.',
    ],
    errores: [
      'Subir por encima de la línea del cuerpo.',
      'Tirones.',
      'Almohadilla demasiado alta: bloquea la cadera.',
    ],
    perfil: 'La palanca es máxima con el torso horizontal, a mitad del recorrido; colgado abajo y alineado arriba es menor.',
    referencias: ['Bourne et al. (2017), Br J Sports Med: 10 semanas de extensión de cadera a 45° hicieron crecer los isquios, sobre todo la cabeza larga del bíceps femoral, más que el nórdico.'],
  },

  // --- Hombros (aprobadas el 2026-12-07; el press militar pasa a medio) ---
  'militar-barra': {
    variante: 'De pie, agarre algo más ancho que los hombros y la barra desde la clavícula hasta encima de la cabeza, con los codos algo por delante de la barra.',
    tecnica: [
      'Glúteos y abdomen apretados, sin arquear la espalda baja.',
      'Aparta la cabeza al subir y vuelve a meterla cuando la barra pasa la frente.',
      'Termina con la barra sobre la mitad del pie y los brazos junto a las orejas.',
    ],
    errores: [
      'Arquear la espalda baja: se convierte en un press inclinado.',
      'Empujar la barra hacia delante.',
      'Bajar solo hasta la frente.',
    ],
    perfil: 'La palanca sobre el hombro es máxima cuando la barra pasa por delante de la cara, que es cuando más lejos queda del hombro; abajo, en la clavícula, es menor, y arriba, sobre los hombros, desaparece. Que el deltoides esté más estirado abajo es la longitud a la que trabaja, no el perfil.',
    referencias: [],
  },
  'militar-mancuernas': {
    variante: 'Sentado con respaldo o de pie, mancuernas a la altura de los hombros y codos algo por delante del cuerpo.',
    tecnica: [
      'Espalda apoyada o abdomen apretado.',
      'Sube hasta casi juntar las mancuernas arriba.',
      'Baja hasta la altura de las orejas o algo más.',
    ],
    errores: [
      'Arquear la espalda.',
      'Codos totalmente abiertos hacia los lados: carga el hombro.',
      'Recortar el recorrido abajo.',
    ],
    perfil: '⚠ Como con barra: máxima a media altura y nula arriba. Con los codos muy abiertos hacia los lados se acerca a alargado; si lo haces así, cámbialo.',
    referencias: [],
  },
  'press-maquina-hombros': {
    variante: 'Sentado con la espalda apoyada y los asideros a la altura de los hombros.',
    tecnica: [
      'Ajusta el asiento para que los asideros queden a la altura de los hombros.',
      'Espalda apoyada.',
      'Sube sin bloquear de golpe y baja controlado.',
    ],
    errores: [
      'Asiento demasiado alto: recorta el recorrido.',
      'Despegar la espalda.',
      'Rebotar abajo.',
    ],
    perfil: '⚠ Depende de la máquina. Con leva suele ser constante; las de palanca sin leva se parecen al press con barra (medio). Cámbialo si la tuya es así.',
    referencias: [],
  },
  'laterales-mancuernas': {
    variante: 'De pie, codos un poco flexionados; los brazos suben por los lados hasta la altura de los hombros, un poco por delante del cuerpo.',
    tecnica: [
      'Torso quieto, algo inclinado hacia delante.',
      'Los codos guían el movimiento.',
      'Sube hasta la altura de los hombros.',
      'Baja controlado.',
    ],
    errores: [
      'Balancear el cuerpo.',
      'Encoger los hombros.',
      'Doblar mucho los codos para mover más peso.',
    ],
    perfil: 'Con los brazos colgando la palanca es nula; es máxima con los brazos horizontales, arriba del recorrido.',
    referencias: [],
  },
  'laterales-polea': {
    variante: 'De lado a la polea baja, un brazo cada vez: el cable cruza por delante del cuerpo y el brazo sube por el lado hasta la altura del hombro.',
    tecnica: [
      'Sepárate lo bastante para que haya tensión abajo.',
      'Torso quieto.',
      'El codo guía.',
      'Baja controlado sin que el peso choque.',
    ],
    errores: [
      'Inclinarte para subir.',
      'Encoger el hombro.',
      'Soltar abajo.',
    ],
    perfil: '⚠ El cable da tensión desde abajo, donde con mancuernas no hay, y la reparte por el recorrido. Con la polea más alta (a la altura de la cadera o más), se acerca a alargado.',
    referencias: [],
  },
  frontales: {
    variante: 'De pie, mancuernas delante de los muslos y los brazos casi rectos subiendo por delante hasta la altura de los hombros.',
    tecnica: [
      'Codos casi rectos y fijos.',
      'Sube hasta la altura de los hombros.',
      'Puedes alternar los brazos o subir los dos a la vez.',
      'Baja controlado.',
    ],
    errores: [
      'Balancearte.',
      'Subir por encima de la cabeza con impulso.',
      'Arquear la espalda.',
    ],
    perfil: 'Como las laterales: nula abajo, máxima con los brazos horizontales.',
    referencias: [],
  },
  pajaros: {
    variante: 'Torso casi paralelo al suelo y brazos colgando, con los codos un poco flexionados: abres los brazos hacia los lados y las escápulas se juntan al final.',
    tecnica: [
      'Espalda neutra: sentado inclinado, o de pie con la cadera atrás.',
      'Los codos guían hacia los lados.',
      'Sube hasta la línea del cuerpo.',
      'Baja controlado.',
    ],
    errores: [
      'Incorporar el torso.',
      'Encoger los hombros.',
      'Doblar los codos: se convierte en un remo.',
    ],
    perfil: 'Como las laterales: nula abajo, máxima arriba.',
    referencias: [],
  },
  'face-pull': {
    variante: 'Polea a la altura de la cara o algo más alta, con cuerda: tiras hacia la cara separando las manos, con los codos altos, y terminas con las manos a los lados de la cabeza.',
    tecnica: [
      'Un paso atrás, para que haya tensión con los brazos estirados.',
      'Codos a la altura de los hombros.',
      'Separa la cuerda y lleva las manos junto a las orejas.',
      'Vuelve controlado.',
    ],
    errores: [
      'Codos bajos: se convierte en un remo.',
      'Echar el torso atrás.',
      'Demasiado peso.',
    ],
    perfil: 'El cable tira casi en horizontal, a la altura del hombro, y la palanca cambia poco.',
    referencias: [],
  },

  // --- Brazos (aprobadas el 2026-12-07) ---
  'curl-barra': {
    variante: 'De pie, agarre supino a la anchura de los hombros y codos pegados al cuerpo.',
    tecnica: [
      'Codos quietos a los costados.',
      'Sube hasta que los antebrazos estén casi verticales.',
      'Baja controlado hasta estirar los brazos.',
    ],
    errores: [
      'Balancear el torso.',
      'Adelantar los codos arriba: descarga el bíceps.',
      'Recortar abajo.',
    ],
    perfil: 'La palanca es máxima con los antebrazos horizontales, a mitad; abajo y arriba, con los antebrazos verticales, casi nula.',
    referencias: [],
  },
  'curl-mancuernas': {
    variante: 'De pie o sentado, codos pegados; las palmas giran hacia arriba al subir.',
    tecnica: [
      'Empieza con las palmas hacia el cuerpo y gíralas al subir.',
      'A la vez o alternando.',
      'Baja controlado hasta estirar.',
    ],
    errores: [
      'Balancearte.',
      'Subir el codo.',
      'Dejar caer la mancuerna.',
    ],
    perfil: 'Como con barra: máxima con el antebrazo horizontal.',
    referencias: [],
  },
  'curl-martillo': {
    variante: 'Agarre neutro, con las palmas mirándose, todo el recorrido. Trabajan más el braquial y el braquiorradial; en el mapa van dentro de "Bíceps" y "Antebrazo".',
    tecnica: [
      'Palmas mirándose, sin girar.',
      'Codos pegados.',
      'Sube hasta que el antebrazo quede casi vertical.',
      'Baja controlado.',
    ],
    errores: [
      'Balancearte.',
      'Codos hacia delante.',
      'Doblar la muñeca.',
    ],
    perfil: 'Como el curl con barra: máxima con el antebrazo horizontal.',
    referencias: [],
  },
  'curl-polea': {
    variante: 'De pie frente a la polea baja, con barra o cuerda, codos pegados.',
    tecnica: [
      'Un paso atrás, para que haya tensión abajo.',
      'Codos quietos.',
      'Sube y baja controlado.',
    ],
    errores: [
      'Echar el torso atrás.',
      'Adelantar los codos.',
      'Soltar abajo.',
    ],
    perfil: '⚠ Un paso atrás reparte la tensión por todo el recorrido. Pegado a la polea, el cable va casi vertical y se parece al curl con barra (medio); con la polea detrás del cuerpo (curl bayesiano) es alargado. Cámbialo si lo haces así.',
    referencias: [],
  },
  'curl-predicador': {
    variante: 'En máquina o banco Scott, con el brazo apoyado en el atril inclinado.',
    tecnica: [
      'Axila pegada al borde del atril.',
      'Baja controlado hasta casi estirar el codo.',
      'Sube hasta que el antebrazo quede casi vertical.',
    ],
    errores: [
      'Soltar y rebotar abajo, con el codo estirado.',
      'Levantar el brazo del atril.',
      'Recortar abajo.',
    ],
    perfil: '⚠ Con el atril inclinado, el antebrazo queda horizontal cerca de abajo, con el bíceps estirado, y ahí la palanca es máxima. En una máquina con leva puede ser constante.',
    referencias: [],
  },
  'triceps-polea': {
    variante: 'Polea alta, barra o cuerda, de pie; con los codos pegados al cuerpo, empujas hacia abajo.',
    tecnica: [
      'Codos quietos a los costados.',
      'Empieza con las manos a la altura del pecho.',
      'Estira los codos del todo abajo y sube controlado.',
    ],
    errores: [
      'Mover los codos adelante y atrás.',
      'Echarte encima para empujar con el cuerpo.',
      'Subir tanto que los codos se adelantan.',
    ],
    perfil: 'El cable va casi vertical: la palanca es máxima con el antebrazo horizontal, al principio, con el codo doblado; abajo, con el brazo estirado, es casi nula.',
    referencias: [],
  },
  'press-frances': {
    variante: 'Tumbado en banco plano, con barra Z o recta: los brazos quedan verticales o algo inclinados hacia la cabeza, y la barra baja hacia la frente doblando solo los codos.',
    tecnica: [
      'Codos hacia el techo, sin abrirlos.',
      'Baja hacia la frente o justo detrás de la cabeza.',
      'Extiende hasta casi bloquear.',
    ],
    errores: [
      'Abrir los codos.',
      'Mover los hombros: se convierte en un press.',
      'Bajar sin control.',
    ],
    perfil: 'Abajo, con el antebrazo horizontal y el codo muy doblado, la palanca es máxima; arriba, con el antebrazo vertical, es nula.',
    referencias: [],
  },
  'fondos-banco': {
    variante: 'Manos en el borde de un banco detrás de ti y piernas delante; bajas doblando los codos.',
    tecnica: [
      'Manos a la anchura de los hombros, con los dedos hacia delante.',
      'Espalda cerca del banco.',
      'Baja hasta que los codos estén a unos 90° y sube estirándolos.',
      'Con lastre: un disco sobre los muslos. Apunta solo el disco.',
    ],
    errores: [
      'Bajar demasiado: carga la parte delantera del hombro.',
      'Abrir los codos.',
      'Empujar con las piernas.',
    ],
    perfil: 'Abajo, con los codos doblados, la palanca es máxima.',
    referencias: [],
  },
  'triceps-mancuerna': {
    variante: 'Sentado o de pie, una mancuerna con las dos manos por encima de la cabeza; bajas detrás de la cabeza doblando los codos.',
    tecnica: [
      'Codos hacia arriba, cerca de la cabeza.',
      'Baja hasta notar el estiramiento.',
      'Extiende hasta arriba con el abdomen apretado.',
    ],
    errores: [
      'Abrir los codos.',
      'Arquear la espalda.',
      'Recortar abajo.',
    ],
    perfil: 'Abajo, el antebrazo cuelga vertical y no hay palanca; el pico llega con el antebrazo horizontal. La cabeza larga trabaja estirada todo el recorrido porque el hombro está flexionado, pero eso es longitud de trabajo, no perfil.',
    referencias: [],
  },

  // --- Piernas (aprobadas el 2026-12-07) ---
  sentadilla: {
    variante: 'Barra alta en la espalda y pies a la anchura de los hombros o algo más; bajas hasta que la cadera quede a la altura de las rodillas o por debajo.',
    tecnica: [
      'Pies firmes, puntas algo hacia fuera.',
      'Rodillas en la dirección de las puntas.',
      'Baja hasta donde mantengas la espalda neutra.',
      'Sube empujando el suelo.',
    ],
    errores: [
      'Rodillas hacia dentro.',
      'Levantar los talones.',
      'Recortar la profundidad al subir el peso.',
    ],
    perfil: 'Abajo, con cadera y rodillas muy dobladas, la palanca es máxima; de pie es casi nula. Te atascas algo por encima de la mitad, pero eso es tu curva de fuerza, no el perfil.',
    referencias: ['Kubo et al. (2019), Eur J Appl Physiol: la sentadilla profunda hizo crecer más glúteo y aductores que la media sentadilla; los isquios no crecieron con ninguna de las dos.'],
  },
  'sentadilla-frontal': {
    variante: 'Barra delante, sobre los hombros, con los codos altos. El torso va más vertical: más rodilla y menos cadera, con el mismo mapa.',
    tecnica: [
      'Codos altos, para que la barra no caiga.',
      'Torso vertical.',
      'Baja profundo y sube empujando el suelo.',
    ],
    errores: [
      'Dejar caer los codos.',
      'Redondear la espalda alta.',
      'Levantar los talones.',
    ],
    perfil: 'Como la sentadilla: máxima abajo, casi nula de pie.',
    referencias: [],
  },
  bulgara: {
    variante: 'Pie de atrás sobre un banco y una mancuerna en cada mano; bajas con la pierna de delante.',
    tecnica: [
      'Pie delantero lo bastante adelantado para que el talón no se levante.',
      'Baja en vertical hasta que el muslo delantero quede casi paralelo.',
      'Con el torso inclinado trabaja más el glúteo; vertical, más el cuádriceps.',
      'Sube empujando con la pierna de delante.',
    ],
    errores: [
      'Empujar con la pierna de atrás.',
      'Rodilla hacia dentro.',
      'Pie delantero demasiado cerca del banco.',
    ],
    perfil: 'Máxima abajo, con cadera y rodilla muy dobladas.',
    referencias: [],
  },
  prensa: {
    variante: 'Prensa inclinada a 45°, pies a la anchura de la cadera en la mitad de la plataforma. Con los pies más altos, trabaja más el glúteo.',
    tecnica: [
      'Espalda y cadera pegadas al respaldo.',
      'Baja hasta doblar las rodillas al menos a 90°, sin despegar la cadera.',
      'Empuja sin bloquear las rodillas de golpe.',
    ],
    errores: [
      'Despegar la cadera abajo: se redondea la espalda baja.',
      'Bloquear las rodillas de golpe.',
      'Rodillas hacia dentro.',
    ],
    perfil: 'Máxima abajo, con las rodillas más dobladas.',
    referencias: [],
  },
  'extension-cuadriceps': {
    variante: 'Sentado en la máquina, con la rodilla alineada con el eje y el rodillo sobre el tobillo.',
    tecnica: [
      'Ajusta el respaldo para que la rodilla coincida con el eje.',
      'Sube hasta casi estirar y aguanta un instante arriba.',
      'Baja controlado.',
    ],
    errores: [
      'Rodilla fuera del eje.',
      'Levantar la cadera del asiento.',
      'Dejar caer el peso.',
    ],
    perfil: '⚠ En las máquinas sin leva, la palanca es máxima arriba, con la rodilla estirada y el cuádriceps acortado. Con leva puede ser más constante.',
    referencias: [],
  },
  'femoral-tumbado': {
    variante: 'Boca abajo, con la rodilla alineada con el eje y el rodillo sobre los tobillos.',
    tecnica: [
      'Cadera pegada al banco.',
      'Lleva los talones hacia los glúteos.',
      'Baja controlado hasta casi estirar.',
    ],
    errores: [
      'Levantar la cadera.',
      'Tirones.',
      'Recortar abajo.',
    ],
    perfil: '⚠ En la mayoría de máquinas, la resistencia es mayor al principio, con la rodilla estirada. Depende de la leva.',
    referencias: [],
  },
  'femoral-sentado': {
    variante: 'Sentado: la cadera doblada estira más los isquios que tumbado.',
    tecnica: [
      'Muslo sujeto con el rodillo de arriba.',
      'Rodilla en el eje.',
      'Lleva los talones hacia atrás y vuelve controlado.',
    ],
    errores: [
      'Despegar la espalda.',
      'Tirones.',
      'Recortar el recorrido.',
    ],
    perfil: '⚠ Como el tumbado: en la mayoría de máquinas, mayor con la rodilla estirada. Depende de la leva.',
    referencias: ['Maeo et al. (2021), Med Sci Sports Exerc: 12 semanas de curl sentado hicieron crecer más los isquios que el curl tumbado.'],
  },
  rumano: {
    variante: 'Desde arriba, rodillas algo flexionadas y fijas: bajas llevando la cadera atrás hasta notar el estiramiento de los isquios, con la espalda neutra.',
    tecnica: [
      'Barra pegada a los muslos.',
      'Cadera atrás, no abajo.',
      'Baja hasta notar el estiramiento, normalmente por debajo de la rodilla.',
      'Sube llevando la cadera adelante.',
    ],
    errores: [
      'Doblar las rodillas: se convierte en un peso muerto.',
      'Redondear la espalda.',
      'Alejar la barra.',
    ],
    perfil: 'Máxima abajo, con el torso inclinado.',
    referencias: ['Bourne et al. (2017), Br J Sports Med: entrenar la extensión de cadera con la rodilla casi fija hizo crecer los isquios, sobre todo la cabeza larga del bíceps femoral. Por eso aquí cuentan como primarios.'],
  },
  'hip-thrust': {
    variante: 'Espalda alta apoyada en un banco y barra sobre la cadera, con almohadilla; los pies, donde arriba las espinillas queden verticales.',
    tecnica: [
      'Barbilla recogida.',
      'Sube empujando con los talones hasta alinear el torso con los muslos.',
      'Aprieta los glúteos arriba sin arquear la espalda.',
      'Baja controlado.',
    ],
    errores: [
      'Arquear la espalda baja arriba.',
      'Pies mal colocados: muy cerca carga más el cuádriceps y muy lejos, los isquios.',
      'Recortar arriba.',
    ],
    perfil: 'La carga es vertical: la palanca es máxima arriba, con la cadera extendida y el glúteo contraído.',
    referencias: [],
  },
  zancadas: {
    variante: 'Una mancuerna en cada mano: das un paso adelante y bajas hasta que la rodilla de atrás casi toque el suelo, caminando o alternando en el sitio.',
    tecnica: [
      'Paso largo.',
      'Torso firme.',
      'Empuja con el pie de delante para volver o avanzar.',
    ],
    errores: [
      'Paso corto: la rodilla se adelanta mucho.',
      'Rodilla hacia dentro.',
      'Empujar con la pierna de atrás.',
    ],
    perfil: 'Máxima abajo, con cadera y rodilla muy dobladas.',
    referencias: [],
  },
  talones: {
    variante: 'De pie en máquina, con las rodillas estiradas: trabajan gemelo y sóleo. Con las rodillas dobladas (sentado) trabaja sobre todo el sóleo.',
    tecnica: [
      'La parte delantera del pie en el borde del escalón.',
      'Baja el talón hasta notar el estiramiento.',
      'Sube hasta ponerte de puntillas, con una pausa arriba y otra abajo.',
    ],
    errores: [
      'Rebotar abajo.',
      'Doblar las rodillas para ayudarte.',
      'Recorrido corto.',
    ],
    perfil: 'La palanca es la distancia entre el tobillo y la parte delantera del pie, donde se apoya la carga, y apenas cambia en todo el recorrido.',
    referencias: [],
  },

  // --- Core (aprobadas el 2026-12-07) ---
  plancha: {
    variante: 'Isométrica sobre los antebrazos y las puntas de los pies. No tiene músculos en el mapa porque no hay articulación que se mueva: sus series cuentan en Core. Puedes añadirlos tú.',
    tecnica: [
      'Codos bajo los hombros.',
      'Cuerpo en línea de la cabeza a los talones.',
      'Glúteos y abdomen apretados, con la pelvis algo metida.',
      'Respira sin soltar la tensión.',
    ],
    errores: [
      'Cadera caída: carga la espalda baja.',
      'Cadera en pico.',
      'Levantar la cabeza para mirar al frente.',
    ],
    perfil: null,
    referencias: [],
  },
  'plancha-lateral': {
    variante: 'Isométrica sobre un antebrazo, de lado. Como la frontal: sin mapa, cuenta en Core.',
    tecnica: [
      'Codo bajo el hombro.',
      'Cadera alta, con el cuerpo en línea.',
      'Pies uno sobre otro o escalonados.',
      'Haz los dos lados.',
    ],
    errores: [
      'Cadera caída.',
      'Girar el torso hacia el suelo.',
      'Hundir el hombro.',
    ],
    perfil: null,
    referencias: [],
  },
  crunch: {
    variante: 'Tumbado boca arriba con las rodillas dobladas: flexionas la columna despegando los hombros del suelo, con la zona lumbar apoyada.',
    tecnica: [
      'Manos en el pecho o junto a las sienes, sin tirar del cuello.',
      'Enrolla la columna: primero cabeza y hombros.',
      'Suelta el aire al subir.',
      'Baja controlado.',
    ],
    errores: [
      'Tirar de la cabeza con las manos.',
      'Despegar toda la espalda del suelo: se convierte en un sit-up.',
      'Impulso.',
    ],
    perfil: 'La palanca es máxima al empezar, con el torso horizontal, y baja a medida que te enrollas.',
    referencias: [],
  },
  'crunch-polea': {
    variante: 'De rodillas frente a la polea alta, con la cuerda junto a la cabeza: flexionas la columna llevando los codos hacia los muslos, y la cadera no se mueve.',
    tecnica: [
      'Cadera quieta, sin sentarte sobre los talones.',
      'Lleva el pecho hacia la pelvis.',
      'Vuelve hasta estirar la espalda.',
    ],
    errores: [
      'Mover la cadera: el peso lo bajas con el cuerpo.',
      'Tirar con los brazos.',
      'Impulso.',
    ],
    perfil: 'El cable mantiene la tensión en todo el recorrido.',
    referencias: [],
  },
  'elevacion-piernas': {
    variante: 'Colgado de una barra, subes las rodillas y al final enrollas la pelvis hacia el pecho. Si solo subes las piernas sin enrollar la pelvis, trabajan sobre todo los flexores de la cadera y el abdomen solo estabiliza: puedes editar los músculos.',
    tecnica: [
      'Cuelga sin balancearte.',
      'Sube las rodillas hasta la altura de la cadera.',
      'Desde ahí, enrolla la pelvis hacia arriba.',
      'Baja controlado.',
    ],
    errores: [
      'Balancearte.',
      'Subir solo las piernas, sin enrollar la pelvis.',
      'Dejar caer las piernas.',
    ],
    perfil: 'La palanca sobre la columna crece a medida que enrollas la pelvis y las piernas se adelantan: es máxima arriba, con el abdomen contraído.',
    referencias: [],
  },
  rueda: {
    variante: 'De rodillas, ruedas hacia delante con los brazos casi rectos y vuelves. Lo que se mueve es el hombro, por eso su volumen cuenta en espalda; el abdomen trabaja sin moverse, para que la espalda no se arquee, y no se cuenta, igual que en la plancha.',
    tecnica: [
      'Abdomen apretado y pelvis algo metida.',
      'Rueda hasta donde puedas sin arquear la espalda baja.',
      'Vuelve tirando con los brazos hacia las rodillas.',
    ],
    errores: [
      'Hundir la cadera.',
      'Doblar los brazos.',
      'Sacar la cadera atrás para volver.',
    ],
    perfil: 'Máxima con el cuerpo extendido y los brazos por delante de la cabeza.',
    referencias: [],
  },
  'russian-twist': {
    variante: 'Sentado con el torso inclinado hacia atrás y los pies apoyados o en el aire: giras el torso de lado a lado con un disco o una mancuerna. No tiene perfil: la carga depende sobre todo de la velocidad del giro, no de la posición.',
    tecnica: [
      'Espalda recta, sin encorvarte.',
      'Gira desde el torso, no solo los brazos.',
      'Lleva el peso cerca del suelo a cada lado, controlado.',
    ],
    errores: [
      'Mover solo los brazos.',
      'Encorvar la espalda.',
      'Ir rápido, con impulso.',
    ],
    perfil: null,
    referencias: [],
  },
};