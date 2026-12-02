import { OPCIONES_GENERO } from './registro.js';

// Lo que enseña Perfil (bloque 11b en la web; en compartido/ desde el 12c, para la app).

// "@ana" a partir del email (lo de antes de la arroba).
export const handleDe = (email) => (email ? `@${email.split('@')[0]}` : '');

// Las iniciales del avatar: las dos primeras letras de un nombre de una palabra ("AN") o la primera
// de las dos primeras palabras ("AG" para "Ana García").
export const inicialesDe = (nombreCompleto) => {
  if (!nombreCompleto?.trim()) return '?';
  const palabras = nombreCompleto.trim().split(/\s+/);
  if (palabras.length === 1) return palabras[0].slice(0, 2).toUpperCase();
  return (palabras[0][0] + palabras[1][0]).toUpperCase();
};

// "1 de mayo de 1990", o "—" sin fecha.
export const formatFechaNacimiento = (fecha) =>
  fecha ? new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—';

// El texto del género guardado (las mismas opciones que el registro), o "—".
export const textoGenero = (genero) => OPCIONES_GENERO.find((o) => o.value === genero)?.label ?? '—';
