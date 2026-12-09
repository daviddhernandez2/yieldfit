import CampoNombre from '@/componentes/CampoNombre.jsx';
import { MAX_NOMBRE_LUGAR, errorNombreLugar } from '@compartido/lugares.js';

// El campo para nombrar un lugar (bloque 19), como components/SelectorLugar/CampoLugar.jsx en la
// web: "+ Nuevo lugar" de la hoja, "+ Añadir lugar" y renombrar en Perfil. CampoNombre con las
// reglas de compartido/lugares.js; lo que solo sabe el servidor (repetido, el límite de 20) llega
// como error. Props: inicial, boton ("Añadir" o "Guardar") y onGuardar(nombre) → promesa.
export default function CampoLugar(props) {
  return <CampoNombre etiqueta="Nombre del lugar" max={MAX_NOMBRE_LUGAR} validar={errorNombreLugar} {...props} />;
}
