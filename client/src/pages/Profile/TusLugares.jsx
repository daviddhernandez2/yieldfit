import { useState } from 'react';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import CampoLugar from '@/components/SelectorLugar/CampoLugar.jsx';
import useLugares, { mensajeLugar } from '@/hooks/useLugares.js';
import { MAX_LUGARES } from '@compartido/lugares.js';
import styles from '@/pages/Profile/TusLugares.module.css';

// "Tus lugares" (bloque 19, tarjeta Lugar): bajo el interruptor "Lugar del entrenamiento" de la
// tarjeta Entrenamiento, solo con él encendido.
//   - Tocar un nombre deja renombrarlo ahí mismo: el nombre cambia en todo el historial, porque las
//     sesiones guardan el id y no el nombre.
//   - La papelera quita el lugar tras confirmarlo: sus sesiones se quedan sin lugar (el servidor
//     las desmarca en la misma transacción) y no se borra nada más.
//   - "+ Añadir lugar" al final, hasta el máximo de 20.
export default function TusLugares() {
  const { lugares, error, crear, renombrar, quitar } = useLugares();
  // Qué fila se está escribiendo: el id del que se renombra, 'nuevo' o null.
  const [editando, setEditando] = useState(null);
  const [aQuitar, setAQuitar] = useState(null);
  const [quitando, setQuitando] = useState(false);
  const [errorQuitar, setErrorQuitar] = useState('');

  const confirmarQuitar = async () => {
    setQuitando(true);
    try {
      await quitar(aQuitar._id);
      setAQuitar(null);
    } catch (err) {
      setErrorQuitar(mensajeLugar(err));
      setAQuitar(null);
    } finally {
      setQuitando(false);
    }
  };

  return (
    <div className={styles.lugares}>
      <h3 className={styles.rotulo}>Tus lugares</h3>
      {error && <p className={styles.error}>{error}</p>}
      {lugares?.map((l) =>
        editando === l._id ? (
          <CampoLugar
            key={l._id}
            inicial={l.nombre}
            boton="Guardar"
            onGuardar={async (nombre) => {
              await renombrar(l._id, nombre);
              setEditando(null);
            }}
            onCancelar={() => setEditando(null)}
          />
        ) : (
          <div key={l._id} className={styles.fila}>
            <button type="button" className={styles.nombre} onClick={() => setEditando(l._id)} aria-label={`Renombrar ${l.nombre}`}>
              {l.nombre}
            </button>
            <BotonIcono
              icono="papelera"
              etiqueta={`Quitar ${l.nombre}`}
              variante="sinFondo"
              onClick={() => {
                setErrorQuitar('');
                setAQuitar(l);
              }}
            />
          </div>
        ),
      )}
      {lugares &&
        (editando === 'nuevo' ? (
          <CampoLugar
            onGuardar={async (nombre) => {
              await crear(nombre);
              setEditando(null);
            }}
            onCancelar={() => setEditando(null)}
          />
        ) : lugares.length < MAX_LUGARES ? (
          <button type="button" className={styles.mas} onClick={() => setEditando('nuevo')}>
            + Añadir lugar
          </button>
        ) : (
          <p className={styles.ayuda}>Has llegado al máximo de {MAX_LUGARES} lugares.</p>
        ))}
      {errorQuitar && (
        <p className={styles.error} role="alert">
          {errorQuitar}
        </p>
      )}

      <ConfirmDialog
        open={Boolean(aQuitar)}
        title={`¿Quitar «${aQuitar?.nombre ?? ''}»?`}
        message="Sus sesiones se quedan sin lugar. No se borra ninguna sesión ni ningún dato."
        confirmLabel="Quitar"
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={confirmarQuitar}
        onCancel={() => setAQuitar(null)}
        ocupado={quitando}
      />
    </div>
  );
}
