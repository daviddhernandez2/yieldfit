import { useAuth } from '@/hooks/useAuth.js';
import useOpcionesEjercicio from '@/hooks/useOpcionesEjercicio.js';
import { useGuardarPreferencia } from '@/hooks/useGuardarPreferencia.js';
import RadioGroup from '@/components/RadioGroup/RadioGroup.jsx';
import Interruptor from '@/components/Interruptor/Interruptor.jsx';
import TusLugares from '@/pages/Profile/TusLugares.jsx';
import { PREFERENCIAS_POR_DEFECTO, preferenciasEfectivas } from '@compartido/preferencias.js';
import styles from '@/pages/Profile/Profile.module.css';

// Tarjeta "Entrenamiento" del Perfil (bloque 5c; desde el 13b, D7). Todo se guarda al tocar.
//   - Pro: el esfuerzo por serie (no mostrar, RPE o RIR) y dos interruptores: "Marcar
//     calentamientos" (se recoge en el 13c) y "Perfil de resistencia" (el campo del formulario
//     del ejercicio). Desactivar solo oculta: lo ya apuntado no se borra.
//   - Pro, bloque 19: "Lugar del entrenamiento" y, encendido, la lista de tus lugares.
//   - Lite: un texto. Las elegidas en Pro se conservan y vuelven al pasar a Pro. Los calentamientos
//     en Lite se deciden en el 13c: hasta entonces el texto no los menciona.
// Las opciones del esfuerzo las manda el servidor (GET /api/exercises/opciones); aquí no se copian.
export default function PreferenciaEsfuerzo() {
  const { user } = useAuth();
  const { opciones } = useOpcionesEjercicio();
  const esfuerzo = useGuardarPreferencia('esfuerzo', PREFERENCIAS_POR_DEFECTO.esfuerzo);
  const tipoSerie = useGuardarPreferencia('tipoSerie', PREFERENCIAS_POR_DEFECTO.tipoSerie);
  const perfil = useGuardarPreferencia('perfilResistencia', PREFERENCIAS_POR_DEFECTO.perfilResistencia);
  const lugar = useGuardarPreferencia('lugar', PREFERENCIAS_POR_DEFECTO.lugar);
  const lite = preferenciasEfectivas(user.preferencias).modo === 'lite';

  // Sin opciones (sin cobertura) no se pinta: no hay con qué elegir.
  if (!opciones?.esfuerzo) return null;

  const errorInterruptores = tipoSerie.error || perfil.error || lugar.error;

  return (
    <section className={`${styles.detailsSection} glassCard`} aria-labelledby="titulo-entrenamiento">
      <h2 id="titulo-entrenamiento" className={styles.detailsTitle}>
        Entrenamiento
      </h2>
      {lite ? (
        <p className={styles.ayudaPreferencia}>
          El esfuerzo por serie (RPE o RIR), marcar calentamientos, el perfil de resistencia y el lugar del entrenamiento están en Pro. Lo
          que elegiste allí se conserva.
        </p>
      ) : (
        <>
          <RadioGroup
            label="Esfuerzo por serie"
            name="esfuerzo"
            value={esfuerzo.valor}
            onChange={esfuerzo.cambiar}
            options={opciones.esfuerzo.opciones}
            error={esfuerzo.error}
          />
          <div>
            <Interruptor
              titulo="Marcar calentamientos"
              ayuda="En la sesión, marcar una serie como calentamiento: no cuenta para el volumen, el 1RM ni los récords."
              activo={tipoSerie.valor}
              onCambiar={tipoSerie.cambiar}
            />
            <Interruptor
              titulo="Perfil de resistencia"
              ayuda="En cada ejercicio, en qué parte del recorrido pesa más la carga."
              activo={perfil.valor}
              onCambiar={perfil.cambiar}
            />
            <Interruptor
              titulo="Lugar del entrenamiento"
              ayuda="Apunta dónde entrenas y filtra Volumen y Fuerza por lugar."
              activo={lugar.valor}
              onCambiar={lugar.cambiar}
            />
          </div>
          {lugar.valor && <TusLugares />}
          {errorInterruptores && <p className={styles.errorPreferencia} role="alert">{errorInterruptores}</p>}
          <p className={styles.ayudaPreferencia}>Desactivar solo oculta: lo que ya has apuntado no se borra.</p>
        </>
      )}
    </section>
  );
}
