import CampoNombre from '@/components/CampoNombre/CampoNombre.jsx';
import { mensajeCarpeta } from '@/hooks/useCarpetas.js';
import { MAX_NOMBRE_CARPETA, errorNombreCarpeta } from '@compartido/carpetas.js';

// El campo para nombrar una carpeta (bloque 16): "+ Nueva carpeta" en "Mover a…" y en "Gestionar
// carpetas", y renombrar. CampoNombre con las reglas de compartido/carpetas.js; que no se repita lo
// dice el servidor (409) y se enseña debajo del campo.
// Props: inicial, boton ("Crear" o "Guardar"), onGuardar(nombre) → promesa, onCancelar (opcional).
export default function CampoCarpeta(props) {
  return <CampoNombre etiqueta="Nombre de la carpeta" max={MAX_NOMBRE_CARPETA} validar={errorNombreCarpeta} mensaje={mensajeCarpeta} boton="Crear" {...props} />;
}
