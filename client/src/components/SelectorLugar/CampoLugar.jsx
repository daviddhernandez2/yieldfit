import { useState } from 'react';
import Button from '@/components/Button/Button.jsx';
import Input from '@/components/Input/Input.jsx';
import { mensajeLugar } from '@/hooks/useLugares.js';
import { MAX_NOMBRE_LUGAR, errorNombreLugar } from '@compartido/lugares.js';
import styles from '@/components/SelectorLugar/SelectorLugar.module.css';

// El campo para nombrar un lugar (bloque 19): "+ Nuevo lugar" de la lista, "+ Añadir lugar" y
// renombrar en Perfil. Un formulario de una fila: el campo y su botón.
//   - Valida antes de enviar con compartido/lugares.js (vacío o largo); lo que solo sabe el
//     servidor (repetido, el límite de 20) llega como error de la petición y se enseña debajo.
//   - Escape cancela (si hay onCancelar).
// Props: inicial (texto de partida), boton ("Añadir" o "Guardar"), onGuardar(nombre) → promesa,
// onCancelar (opcional).
export default function CampoLugar({ inicial = '', boton = 'Añadir', onGuardar, onCancelar }) {
  const [texto, setTexto] = useState(inicial);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const invalido = errorNombreLugar(texto);
    if (invalido) return setError(invalido);
    setOcupado(true);
    try {
      await onGuardar(texto.trim());
    } catch (err) {
      setError(mensajeLugar(err));
      setOcupado(false);
    }
  };

  return (
    <form className={styles.alta} onSubmit={enviar} noValidate>
      <div className={styles.altaFila}>
        <Input
          aria-label="Nombre del lugar"
          placeholder="Nombre del lugar"
          value={texto}
          maxLength={MAX_NOMBRE_LUGAR}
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
