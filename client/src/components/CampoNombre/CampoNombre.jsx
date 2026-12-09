import { useState } from 'react';
import Button from '@/components/Button/Button.jsx';
import Input from '@/components/Input/Input.jsx';
import styles from '@/components/CampoNombre/CampoNombre.module.css';

// El campo para nombrar algo pequeño de la lista (un lugar en el bloque 19, una carpeta en el 16):
// un formulario de una fila con el campo y su botón. CampoLugar y CampoCarpeta lo envuelven con sus
// textos y sus reglas, que viven en compartido/.
//   - Valida antes de enviar con `validar` (vacío o largo); lo que solo sabe el servidor (repetido,
//     un límite) llega como error de la petición y se enseña debajo, con `mensaje(err)`.
//   - Escape cancela (si hay onCancelar).
// Props: etiqueta ("Nombre del lugar"), max (caracteres), validar(texto) → mensaje | null,
// mensaje(err) → texto, inicial, boton ("Añadir", "Crear", "Guardar"), onGuardar(nombre) → promesa,
// onCancelar (opcional).
export default function CampoNombre({ etiqueta, max, validar, mensaje, inicial = '', boton = 'Añadir', onGuardar, onCancelar }) {
  const [texto, setTexto] = useState(inicial);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const invalido = validar(texto);
    if (invalido) return setError(invalido);
    setOcupado(true);
    try {
      await onGuardar(texto.trim());
    } catch (err) {
      setError(mensaje(err));
      setOcupado(false);
    }
  };

  return (
    <form className={styles.alta} onSubmit={enviar} noValidate>
      <div className={styles.fila}>
        <Input
          aria-label={etiqueta}
          placeholder={etiqueta}
          value={texto}
          maxLength={max}
          autoFocus
          onChange={(e) => {
            setTexto(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && onCancelar) {
              // Que no cierre también la hoja o el menú que lo contiene.
              e.stopPropagation();
              onCancelar();
            }
          }}
          aria-invalid={Boolean(error)}
        />
        <Button type="submit" size="sm" disabled={ocupado}>
          {boton}
        </Button>
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
