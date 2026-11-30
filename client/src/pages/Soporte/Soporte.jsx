import { Link, useNavigate } from 'react-router-dom';
// Mismos estilos que la nota de privacidad: las dos son páginas públicas de lectura.
import styles from '@/pages/Privacidad/Privacidad.module.css';

// Ayuda (bloque 12): la "URL de soporte" que App Store pide en la ficha de la app
// (https://yieldfit.app/soporte). Pública, como Privacidad. Sin email de contacto (decisión de
// David, 2026-11-30): los fallos se reportan con el botón "Reportar un fallo" de la web, que ya
// existe (bloque 11b).
//
// TIENE QUE DECIR LA VERDAD: si cambia dónde se reporta un fallo o cómo funciona algo de lo que se
// explica aquí, se actualiza esta página y la fecha.
const ACTUALIZADA = '30 de noviembre de 2026';

export default function Soporte() {
  const navigate = useNavigate();

  // "Volver" a donde estaba; si se abrió la página directamente, a la portada (como Privacidad).
  const volver = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <div className={styles.page}>
      <article className={styles.nota}>
        <button type="button" className={styles.volver} onClick={volver}>
          ← Volver
        </button>

        <h1 className={styles.title}>Ayuda</h1>
        <p className={styles.actualizada}>Última actualización: {ACTUALIZADA}</p>

        <p className={styles.intro}>
          Yield Fit es un proyecto personal en pruebas, compartido con conocidos: la web
          (yieldfit.app) y la app del iPhone usan la misma cuenta y los mismos datos.
        </p>

        <section>
          <h2>Informar de un fallo o proponer algo</h2>
          <p>
            Inicia sesión en <strong>yieldfit.app</strong> y pulsa <strong>Reportar un fallo</strong>
            : en el móvil es el círculo de abajo a la derecha; en el ordenador, está debajo del menú.
            Cuéntalo con tus palabras; se guarda también en qué pantalla estabas.
          </p>
        </section>

        <section>
          <h2>Preguntas frecuentes</h2>
          <ul className={styles.lista}>
            <li>
              <strong>No suena el aviso al terminar el descanso.</strong> En el iPhone, Ajustes →
              Notificaciones → Yield Fit: activa las notificaciones y el sonido.
            </li>
            <li>
              <strong>No veo la cuenta atrás en la pantalla bloqueada.</strong> Ajustes → Yield Fit
              → Actividades en vivo, activadas.
            </li>
            <li>
              <strong>La app dice «Sesión sin guardar».</strong> No había cobertura al terminar.
              La sesión está a salvo en el móvil y se guarda sola en cuanto hay conexión.
            </li>
            <li>
              <strong>He olvidado la contraseña.</strong> En <Link to="/recuperar">yieldfit.app/recuperar</Link>{' '}
              te llega un enlace por email para elegir otra.
            </li>
            <li>
              <strong>Quiero borrar mi cuenta.</strong> En la web, Perfil → Eliminar mi cuenta; en
              la app, Cuenta → Eliminar mi cuenta. Se borran tu cuenta y todos tus datos.
            </li>
          </ul>
        </section>

        <section>
          <h2>Tus datos</h2>
          <p>
            Qué se guarda, para qué y dónde: <Link to="/privacidad">Privacidad</Link>.
          </p>
        </section>
      </article>
    </div>
  );
}
