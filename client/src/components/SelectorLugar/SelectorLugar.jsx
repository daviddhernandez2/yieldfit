import { useEffect, useId, useRef, useState } from 'react';
import Hoja from '@/components/Hoja/Hoja.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import CampoLugar from '@/components/SelectorLugar/CampoLugar.jsx';
import useEscritorio from '@/hooks/useEscritorio.js';
import { MAX_LUGARES, nombreDeLugar } from '@compartido/lugares.js';
import styles from '@/components/SelectorLugar/SelectorLugar.module.css';

// El chip del lugar y su lista (bloque 19, tarjeta Lugar del design system). Dos usos:
//   - En la sesión (en curso o al editarla): el chip con el pin y el nombre bajo la fecha. La lista
//     trae tus lugares, "Sin lugar" y "+ Nuevo lugar", que se convierte ahí mismo en un campo:
//     "Añadir" crea el lugar y lo elige. Sin ningún lugar aún, el chip es discontinuo ("Añadir
//     lugar") y la lista se abre con el campo.
//   - Como filtro (`filtro`) de Volumen y Fuerza: "Todos los lugares" y tus lugares, sin crear ni
//     "Sin lugar". Con uno elegido, el chip se pone verde, como un Chip elegido.
// La lista es una hoja desde abajo en el móvil y un menú bajo el chip en escritorio (≥ 1024 px),
// como MenuOpciones: se cierra al elegir, al tocar fuera y con Escape, y el foco vuelve al chip.
// Cada opción es un botón de radio (role="radio"): el lector dice cuál está elegida.
//
// Props: lugares ([{ _id, nombre }]), valor (id o null), onElegir(id | null), onCrear(nombre) →
// promesa con el lugar creado (no hace falta con `filtro`), ultimoId (el de la última sesión, para
// "Tu última sesión"), titulo de la lista y filtro.
export default function SelectorLugar({ lugares, valor, onElegir, onCrear, ultimoId = null, titulo = '¿Dónde entrenas hoy?', filtro = false }) {
  const escritorio = useEscritorio();
  const [abierto, setAbierto] = useState(false);
  const [alta, setAlta] = useState(false);
  const raiz = useRef(null);
  const chip = useRef(null);
  const idTitulo = useId();

  const nombre = nombreDeLugar(lugares, valor);
  const sinNinguno = !filtro && lugares.length === 0;
  const texto = nombre ?? (filtro ? 'Todos los lugares' : sinNinguno ? 'Añadir lugar' : 'Sin lugar');

  const cerrar = () => {
    setAbierto(false);
    setAlta(false);
    chip.current?.focus();
  };
  const abrir = () => {
    setAbierto(true);
    setAlta(sinNinguno);
  };
  const elegir = (id) => {
    cerrar();
    if (id !== (valor ?? null)) onElegir(id);
  };
  const crear = async (nombreNuevo) => {
    const lugar = await onCrear(nombreNuevo);
    cerrar();
    onElegir(lugar._id);
  };

  // El menú de escritorio se cierra al tocar fuera y con Escape (la hoja ya lo hace sola).
  useEffect(() => {
    if (!abierto || !escritorio) return undefined;
    const fuera = (e) => !raiz.current?.contains(e.target) && cerrar();
    const tecla = (e) => e.key === 'Escape' && cerrar();
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto, escritorio]);

  const opciones = filtro
    ? [{ id: null, nombre: 'Todos los lugares' }, ...lugares.map((l) => ({ id: l._id, nombre: l.nombre }))]
    : [...lugares.map((l) => ({ id: l._id, nombre: l.nombre, nota: l._id === ultimoId ? 'Tu última sesión' : null })), { id: null, nombre: 'Sin lugar', sin: true }];

  const lista = (
    <div className={styles.lista}>
      <div role="radiogroup" aria-labelledby={escritorio ? idTitulo : undefined} aria-label={escritorio ? undefined : titulo}>
        {(sinNinguno ? [] : opciones).map((o) => {
          // Un id que ya no está en la lista (lugar quitado) cuenta como ninguno.
          const elegida = o.id === (nombre ? valor : null);
          return (
            <button
              key={o.id ?? 'ninguno'}
              type="button"
              role="radio"
              aria-checked={elegida}
              className={`${styles.opcion} ${o.sin ? styles.sin : ''}`}
              onClick={() => elegir(o.id)}
            >
              <span className={styles.nombre}>
                {o.nombre}
                {o.nota && <small>{o.nota}</small>}
              </span>
              {elegida && <Icono nombre="hecho" tam={20} className={styles.marca} />}
            </button>
          );
        })}
      </div>
      {!filtro &&
        (alta ? (
          <CampoLugar onGuardar={crear} onCancelar={sinNinguno ? undefined : () => setAlta(false)} />
        ) : lugares.length < MAX_LUGARES ? (
          <button type="button" className={`${styles.opcion} ${styles.nuevo}`} onClick={() => setAlta(true)}>
            + Nuevo lugar
          </button>
        ) : null)}
    </div>
  );

  return (
    <div className={styles.selector} ref={raiz}>
      <button
        ref={chip}
        type="button"
        className={`${styles.chip} ${filtro && nombre ? styles.elegido : ''} ${!filtro && !nombre ? styles.vacio : ''}`}
        onClick={() => (abierto ? cerrar() : abrir())}
        aria-expanded={abierto}
        aria-haspopup="dialog"
        aria-label={`${filtro ? 'Filtrar por lugar' : 'Lugar'}: ${texto}. Cambiar`}
      >
        <Icono nombre="lugar" tam={16} className={styles.pin} />
        <span className={styles.texto}>{texto}</span>
        {!sinNinguno && <Icono nombre="abajo" tam={16} className={styles.flecha} />}
      </button>

      {abierto &&
        (escritorio ? (
          <div className={styles.menu} role="dialog" aria-labelledby={idTitulo}>
            <h2 id={idTitulo} className={styles.tituloMenu}>
              {titulo}
            </h2>
            {lista}
          </div>
        ) : (
          <Hoja titulo={titulo} onCerrar={cerrar}>
            {lista}
          </Hoja>
        ))}
    </div>
  );
}
