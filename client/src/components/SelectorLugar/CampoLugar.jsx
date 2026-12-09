import CampoNombre from '@/components/CampoNombre/CampoNombre.jsx';
import { mensajeLugar } from '@/hooks/useLugares.js';
import { MAX_NOMBRE_LUGAR, errorNombreLugar } from '@compartido/lugares.js';

// El campo para nombrar un lugar (bloque 19): "+ Nuevo lugar" de la lista, "+ Añadir lugar" y
// renombrar en Perfil. CampoNombre con las reglas de compartido/lugares.js; lo que solo sabe el
// servidor (repetido, el límite de 20) llega como error de la petición.
// Props: inicial, boton ("Añadir" o "Guardar"), onGuardar(nombre) → promesa, onCancelar (opcional).
export default function CampoLugar(props) {
  return <CampoNombre etiqueta="Nombre del lugar" max={MAX_NOMBRE_LUGAR} validar={errorNombreLugar} mensaje={mensajeLugar} {...props} />;
}
