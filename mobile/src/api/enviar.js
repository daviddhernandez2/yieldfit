import { api } from '@/api/sesion.js';

// Una petición que cambia algo (POST, PATCH, PUT, DELETE) con el texto de error listo para
// enseñar: devuelve el cuerpo (null si es 204) o lanza un Error con el mensaje del servidor (409
// repetido, 400 límite o nombre…) o, sin respuesta, el de la conexión. La usan los lugares (bloque
// 19) y las carpetas (16).
const SIN_CONEXION = 'No se ha podido guardar. Revisa la conexión.';

export const enviar = async (ruta, metodo, cuerpo) => {
  let r;
  try {
    r = await api.pedir(ruta, { method: metodo, ...(cuerpo && { body: JSON.stringify(cuerpo) }) });
  } catch {
    throw new Error(SIN_CONEXION);
  }
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message ?? SIN_CONEXION);
  return datos;
};
