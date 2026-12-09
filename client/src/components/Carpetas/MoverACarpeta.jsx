import { useState } from 'react';
import Hoja from '@/components/Hoja/Hoja.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import CampoCarpeta from '@/components/Carpetas/CampoCarpeta.jsx';
import { mensajeCarpeta } from '@/hooks/useCarpetas.js';
import styles from '@/components/Carpetas/Carpetas.module.css';

// "Mover a…" (bloque 16, tarjeta Carpetas): la lista de la tarjeta Lugar, como hoja desde abajo en
// el móvil y como diálogo en escritorio. Tus carpetas (check en la actual y cuántas rutinas tiene
// cada una), "Sin carpeta" y "+ Nueva carpeta", que se convierte ahí mismo en un campo: "Crear"
// crea la carpeta y mueve la rutina allí. Cada opción es un botón de radio.
//
// La hoja no se cierra hasta que el servidor confirma el cambio: si falla, el error se ve aquí y se
// puede volver a intentar.
// Props: rutina, carpetas, cuantas(id) → número de rutinas, onMover(carpetaId | null) → promesa,
// onCrear(nombre) → promesa con la carpeta, onCerrar.
export default function MoverACarpeta({ rutina, carpetas, cuantas, onMover, onCrear, onCerrar }) {
  const [alta, setAlta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  // Una carpeta que ya no está en la lista (quitada en otro dispositivo) cuenta como ninguna.
  const actual = carpetas.some((c) => c._id === rutina.carpetaId) ? rutina.carpetaId : null;

  const mover = async (id) => {
    if (id === actual) return onCerrar();
    setOcupado(true);
    setError('');
    try {
      await onMover(id);
      onCerrar();
    } catch (err) {
      setError(mensajeCarpeta(err));
      setOcupado(false);
    }
  };

  // Si falla crear, el error sale bajo el campo (CampoNombre); si falla mover, aquí abajo.
  const crearYMover = async (nombre) => {
    const carpeta = await onCrear(nombre);
    setAlta(false);
    await mover(carpeta._id);
  };

  const opciones = [...carpetas.map((c) => ({ id: c._id, nombre: c.nombre, cuantas: cuantas(c._id) })), { id: null, nombre: 'Sin carpeta', sin: true }];

  return (
    <Hoja titulo={`Mover «${rutina.nombre}» a`} onCerrar={onCerrar} centrada>
      <div role="radiogroup" aria-label={`Mover «${rutina.nombre}» a`} aria-busy={ocupado}>
        {opciones.map((o) => {
          const elegida = o.id === actual;
          return (
            <button
              key={o.id ?? 'ninguna'}
              type="button"
              role="radio"
              aria-checked={elegida}
              className={`${styles.opcion} ${o.sin ? styles.apagada : ''}`}
              disabled={ocupado}
              onClick={() => mover(o.id)}
            >
              <span className={styles.nombre}>{o.nombre}</span>
              {o.cuantas !== undefined && <span className={styles.cuenta}>{o.cuantas}</span>}
              {elegida && <Icono nombre="hecho" tam={20} className={styles.marca} />}
            </button>
          );
        })}
      </div>
      {alta ? (
        <CampoCarpeta onGuardar={crearYMover} onCancelar={() => setAlta(false)} />
      ) : (
        <button type="button" className={`${styles.opcion} ${styles.nueva}`} disabled={ocupado} onClick={() => setAlta(true)}>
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
