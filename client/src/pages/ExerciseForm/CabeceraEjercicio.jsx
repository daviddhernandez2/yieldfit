import Miniatura from '@/components/Miniatura/Miniatura.jsx';
import { formatKg } from '@compartido/formato.js';
import { CURVA_PERFIL, VIEWBOX_CURVA } from '@compartido/curvasPerfil.js';
import styles from '@/pages/ExerciseForm/ExerciseForm.module.css';

// Cabecera del ejercicio (13b, revisión del 2026-12-07): la Miniatura con el nombre y, en
// pastillas, el grupo, el tipo y la marca; debajo, sus cifras en una tarjeta partida en celdas.
//   - Récord 1RM: solo en los de 1RM (el cardio no tiene). "—" hasta la primera sesión con 1RM:
//     `record1RM` no existe hasta entonces (models/Exercise.js).
//   - Sesiones: cuántas lo tienen (el detalle la cuenta).
//   - Perfil: solo en Pro, con la preferencia activa y un perfil elegido.
// Las cifras son las guardadas, no las del formulario: cambiar "Suma tu peso corporal" no mueve el
// récord hasta que se guarda y el servidor recalcula.
//
// La Miniatura va a 48, uno de sus tamaños cerrados (design system, tarjeta Miniatura): la propuesta
// la ponía a 72, que no existe.
const nombrePerfil = (valor) => valor.charAt(0).toUpperCase() + valor.slice(1);

export default function CabeceraEjercicio({ pictograma, nombre, etiquetas, tracking, record1RM, numSesiones, perfil }) {
  const celdas = [];
  if (tracking === '1RM') {
    celdas.push(
      <div key="record" className={styles.cifra}>
        <span className={styles.cifraEtiqueta}>Récord 1RM</span>
        <b className={styles.cifraValor}>
          {record1RM ? <>{formatKg(record1RM)}<span className={styles.cifraUnidad}>kg</span></> : '—'}
        </b>
      </div>,
    );
  }
  celdas.push(
    <div key="sesiones" className={styles.cifra}>
      <span className={styles.cifraEtiqueta}>Sesiones</span>
      <b className={styles.cifraValor}>{numSesiones.toLocaleString('es-ES')}</b>
    </div>,
  );
  if (perfil) {
    celdas.push(
      <div key="perfil" className={styles.cifra}>
        <span className={styles.cifraEtiqueta}>Perfil</span>
        <span className={styles.cifraPerfil}>
          <svg viewBox={VIEWBOX_CURVA} aria-hidden="true"><path d={CURVA_PERFIL[perfil]} /></svg>
          {nombrePerfil(perfil)}
        </span>
      </div>,
    );
  }

  return (
    <>
      <div className={styles.hero}>
        <Miniatura id={pictograma} tam={48} />
        <div className={styles.heroTexto}>
          <h1 className={styles.heroNombre}>{nombre || 'Sin nombre'}</h1>
          <ul className={styles.etiquetas} aria-label="Grupo, tipo y marca">
            {etiquetas.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </div>
      </div>
      <div className={styles.cifras}>{celdas}</div>
    </>
  );
}
