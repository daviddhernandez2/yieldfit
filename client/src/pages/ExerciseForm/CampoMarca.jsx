import { useId, useState } from 'react';
import { LARGO_MARCA, sugerenciasMarca } from '@compartido/ejercicios.js';
import inputStyles from '@/components/Input/Input.module.css';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Marca de la máquina (bloque 13b, D6) con autocompletado: al escribir, una lista bajo el campo con
// las marcas que el usuario ya ha escrito (GET /api/exercises/marcas) y "Usar «…» tal cual". Qué se
// sugiere lo decide compartido/ejercicios.js (sugerenciasMarca); aquí, el teclado y la pintura.
//
// Patrón "combobox" de ARIA: el foco se queda en el campo y las flechas mueven una opción activa
// (aria-activedescendant), para que el lector de pantalla la lea sin sacar el foco del texto.
// Por qué no <datalist>: en Safari del iPhone apenas se ve, y no deja resaltar la coincidencia.
export default function CampoMarca({ value, onChange, marcas }) {
  const id = useId();
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const { opciones, talCual } = sugerenciasMarca(marcas, value);
  // Solo con alguna marca que sugerir: "tal cual" a solas no aporta nada.
  const items = opciones.length ? [...opciones, ...(talCual ? [{ talCual: true }] : [])] : [];
  const visible = abierta && items.length > 0;

  const elegir = (item) => {
    if (!item.talCual) onChange(item.marca);
    setAbierta(false);
    setActiva(-1);
  };

  const teclas = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      setAbierta(true);
      const paso = e.key === 'ArrowDown' ? 1 : -1;
      setActiva((a) => (a + paso + items.length) % items.length);
    } else if (e.key === 'Enter' && visible && activa >= 0) {
      e.preventDefault(); // que no envíe el formulario
      elegir(items[activa]);
    } else if (e.key === 'Escape' && visible) {
      e.preventDefault();
      setAbierta(false);
    }
  };

  return (
    <div className={inputStyles.wrapper}>
      <label htmlFor={id} className={inputStyles.label}>Marca de la máquina (opcional)</label>
      <input
        id={id}
        className={inputStyles.input}
        value={value}
        maxLength={LARGO_MARCA}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={`${id}-lista`}
        aria-activedescendant={visible && activa >= 0 ? `${id}-op-${activa}` : undefined}
        onChange={(e) => { onChange(e.target.value); setAbierta(true); setActiva(-1); }}
        onKeyDown={teclas}
        onBlur={() => setAbierta(false)}
        placeholder="p. ej. Technogym"
      />
      {visible && (
        <ul id={`${id}-lista`} role="listbox" className={styles.sugerencias} aria-label="Marcas que ya has escrito">
          {items.map((item, i) => (
            <li
              key={item.talCual ? 'tal-cual' : item.marca}
              id={`${id}-op-${i}`}
              role="option"
              aria-selected={i === activa}
              className={`${styles.sugerencia} ${i === activa ? styles.sugerenciaActiva : ''} ${item.talCual ? styles.textoApagado : ''}`}
              // mouseDown y no click: el click llega después del blur del campo, con la lista ya cerrada.
              onMouseDown={(e) => { e.preventDefault(); elegir(item); }}
            >
              {item.talCual ? (
                `Usar «${value.trim()}» tal cual`
              ) : (
                <span>
                  {item.marca.slice(0, item.inicio)}
                  <mark className={styles.coincide}>{item.marca.slice(item.inicio, item.fin)}</mark>
                  {item.marca.slice(item.fin)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <span className={styles.contadorCampo} aria-live="off">{value.length}/{LARGO_MARCA}</span>
      <p className={styles.ayuda}>Solo en Máquinas, Máquinas de discos y Poleas. Te propone las que ya has escrito.</p>
    </div>
  );
}
