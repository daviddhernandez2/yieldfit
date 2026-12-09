import Icono from '@/components/Icono/Icono.jsx';
import comun from '@/pages/Dashboard/volumen/SeccionVolumen.module.css';

// La última pastilla del periodo en Fuerza y Volumen (bloque 20, tarjeta Intervalos): Personalizado,
// solo con el icono del calendario (con el texto, a 375 px bajaba a otra línea). El lector de
// pantalla dice "Personalizado". Tocarla abre la hoja de fechas; queda elegida al aplicar.
export default function PastillaPersonalizado({ elegida, onTocar }) {
  return (
    <button
      type="button"
      className={`${comun.rango} ${comun.rangoIcono} ${elegida ? comun.rangoElegido : ''}`}
      aria-pressed={elegida}
      aria-label="Personalizado"
      title="Personalizado"
      onClick={onTocar}
    >
      <Icono nombre="calendario" tam={14} />
    </button>
  );
}
