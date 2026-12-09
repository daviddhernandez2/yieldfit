import CampoNombre from '@/componentes/CampoNombre.jsx';
import { MAX_NOMBRE_CARPETA, errorNombreCarpeta } from '@compartido/carpetas.js';

// El campo para nombrar una carpeta (bloque 16), como components/Carpetas/CampoCarpeta.jsx en la
// web: "+ Nueva carpeta" en "Mover a…" y en "Gestionar carpetas", y renombrar. Que el nombre no se
// repita lo dice el servidor (409) y se enseña debajo del campo.
// Props: inicial, boton ("Crear" o "Guardar") y onGuardar(nombre) → promesa.
export default function CampoCarpeta(props) {
  return <CampoNombre etiqueta="Nombre de la carpeta" max={MAX_NOMBRE_CARPETA} validar={errorNombreCarpeta} boton="Crear" {...props} />;
}
