import { useState } from 'react';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import Hoja from '@/components/Hoja/Hoja.jsx';
import ListaOrdenable, { Asa } from '@/components/ListaOrdenable/ListaOrdenable.jsx';
import CampoCarpeta from '@/components/Carpetas/CampoCarpeta.jsx';
import { mensajeCarpeta } from '@/hooks/useCarpetas.js';
import styles from '@/components/Carpetas/Carpetas.module.css';

// "Gestionar carpetas" (bloque 16, tarjeta Carpetas): hoja en el móvil y diálogo en escritorio.
//   - Filas de 52 px: el asa para ordenar arrastrando (ListaOrdenable, también con el teclado), el
//     nombre (tocarlo lo renombra ahí mismo), cuántas rutinas tiene y la papelera.
//   - Quitar se confirma; sus rutinas pasan a "Sin carpeta" (el servidor las desmarca en la misma
//     transacción) y no se borra ninguna. Mientras se confirma, la hoja se oculta: así Escape cierra
//     solo el diálogo, no los dos a la vez.
//   - "+ Nueva carpeta" al final.
// Props: carpetas, cuantas(id), crear, renombrar, ordenar, quitar (las de useCarpetas), onCerrar.
export default function GestionarCarpetas({ carpetas, cuantas, crear, renombrar, ordenar, quitar, onCerrar }) {
  // Qué fila se está escribiendo: el id de la que se renombra, 'nueva' o null.
  const [editando, setEditando] = useState(null);
  const [aQuitar, setAQuitar] = useState(null);
  const [quitando, setQuitando] = useState(false);
  const [error, setError] = useState('');

  const confirmarQuitar = async () => {
    setQuitando(true);
    try {
      await quitar(aQuitar._id);
    } catch (err) {
      setError(mensajeCarpeta(err));
    } finally {
      setQuitando(false);
      setAQuitar(null);
    }
  };

  const mover = async (desde, hasta) => {
    setError('');
    const fallo = await ordenar(desde, hasta);
    if (fallo) setError(fallo);
  };

  if (aQuitar) {
    return (
      <ConfirmDialog
        open
        title={`¿Quitar «${aQuitar.nombre}»?`}
        message="Sus rutinas pasan a «Sin carpeta». No se borra ninguna rutina."
        confirmLabel="Quitar"
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={confirmarQuitar}
        onCancel={() => setAQuitar(null)}
        ocupado={quitando}
      />
    );
  }

  const nombreDe = (id) => carpetas.find((c) => c._id === id)?.nombre ?? '';

  return (
    <Hoja titulo="Carpetas" onCerrar={onCerrar} centrada>
      {carpetas.length === 0 && editando !== 'nueva' && <p className={styles.vacia}>Aún no tienes carpetas.</p>}
      <ListaOrdenable ids={carpetas.map((c) => c._id)} nombreDe={nombreDe} onMover={mover}>
        {(id, asa) => {
          const c = carpetas.find((x) => x._id === id);
          return editando === id ? (
            <CampoCarpeta
              inicial={c.nombre}
              boton="Guardar"
              onGuardar={async (nombre) => {
                await renombrar(id, nombre);
                setEditando(null);
              }}
              onCancelar={() => setEditando(null)}
            />
          ) : (
            <div className={styles.fila}>
              <Asa {...asa} />
              <button type="button" className={styles.renombrar} onClick={() => setEditando(id)} aria-label={`Renombrar ${c.nombre}`}>
                {c.nombre}
              </button>
              <span className={styles.cuenta} aria-label={`${cuantas(id)} ${cuantas(id) === 1 ? 'rutina' : 'rutinas'}`}>
                {cuantas(id)}
              </span>
              <BotonIcono
                icono="papelera"
                etiqueta={`Quitar ${c.nombre}`}
                variante="sinFondo"
                onClick={() => {
                  setError('');
                  setAQuitar(c);
                }}
              />
            </div>
          );
        }}
      </ListaOrdenable>
      {editando === 'nueva' ? (
        <CampoCarpeta
          onGuardar={async (nombre) => {
            await crear(nombre);
            setEditando(null);
          }}
          onCancelar={() => setEditando(null)}
        />
      ) : (
        <button type="button" className={`${styles.opcion} ${styles.nueva}`} onClick={() => setEditando('nueva')}>
          + Nueva carpeta
        </button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </Hoja>
  );
}
