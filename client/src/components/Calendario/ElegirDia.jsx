import { useState } from 'react';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import { moverMes, nombreDelMes, rejillaDelMes } from '@compartido/calendario.js';
import { fechaLarga } from '@compartido/planificador.js';
import styles from '@/components/Calendario/Planificador.module.css';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// El mes para elegir a qué día se mueve un plan (bloque 8c, hoja Mover en el móvil). Solo se
// pueden elegir días de hoy en adelante; los pasados salen atenuados.
// Props: hoy y desde ('AAAA-MM-DD': el día que tiene ahora el plan), elegido, onElegir(dia).
export default function ElegirDia({ hoy, desde, elegido, onElegir }) {
  const inicio = new Date(`${desde > hoy ? desde : hoy}T00:00:00`);
  const [mes, setMes] = useState({ anio: inicio.getFullYear(), mes: inicio.getMonth() });
  const mesDeHoy = { anio: Number(hoy.slice(0, 4)), mes: Number(hoy.slice(5, 7)) - 1 };
  const enElMesDeHoy = mes.anio === mesDeHoy.anio && mes.mes === mesDeHoy.mes;

  return (
    <div className={styles.elegir}>
      <div className={styles.elegirNav}>
        <BotonIcono icono="atras" etiqueta="Mes anterior" onClick={() => setMes((m) => moverMes(m, -1))} disabled={enElMesDeHoy} />
        <span className={styles.elegirMes}>{nombreDelMes(mes.anio, mes.mes)}</span>
        <BotonIcono icono="adelante" etiqueta="Mes siguiente" onClick={() => setMes((m) => moverMes(m, 1))} />
      </div>
      <div className={styles.elegirRejilla} role="group" aria-label="Elige el día">
        {DIAS_SEMANA.map((d) => (
          <span key={d} className={styles.elegirSemana} aria-hidden="true">
            {d}
          </span>
        ))}
        {rejillaDelMes(mes.anio, mes.mes)
          .flat()
          .map((celda, i) => {
            if (!celda) return <span key={`h-${i}`} />;
            const { dia } = celda;
            const pasado = dia < hoy;
            return (
              <button
                key={dia}
                type="button"
                className={`${styles.elegirDia} ${dia === elegido ? styles.elegirDiaElegido : ''} ${dia === desde ? styles.elegirDiaActual : ''}`}
                disabled={pasado || dia === desde}
                aria-pressed={dia === elegido}
                aria-label={fechaLarga(dia)}
                onClick={() => onElegir(dia)}
              >
                {celda.numero}
              </button>
            );
          })}
      </div>
    </div>
  );
}
