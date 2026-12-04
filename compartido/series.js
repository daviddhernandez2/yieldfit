// Tipo de serie (bloque 13, D1). Una serie sin `tipoSerie` es una serie normal: así las sesiones
// anteriores no se migran y el documento no crece en la mayoría de las series (el mismo patrón que
// esPR). Es una lista y no un booleano para que otro tipo (p. ej. el drop, quitado de momento por
// falta de consistencia) sea solo un valor más. "Fallo" no es un tipo: ya es RPE 10.
//
// El calentamiento no cuenta ni en el volumen, ni en las series efectivas, ni en el 1RM.
export const OPCIONES_TIPO_SERIE = [{ value: 'calentamiento', label: 'Calentamiento' }];
export const TIPOS_SERIE = OPCIONES_TIPO_SERIE.map((o) => o.value);

export const esCalentamiento = (serie) => serie?.tipoSerie === 'calentamiento';
