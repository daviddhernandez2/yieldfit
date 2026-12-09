import { useEffect, useState } from 'react';
import { getPrimeraSesion } from '@/api/estadisticas.js';
import BotonIcono from '@/components/BotonIcono/BotonIcono.jsx';
import Button from '@/components/Button/Button.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import Hoja from '@/components/Hoja/Hoja.jsx';
import { fechaLarga } from '@compartido/planificador.js';
import {
  AVISO_SEMANAS,
  MESES_CORTOS,
  cajaTrasTocar,
  celdasDelMes,
  extremosMarcados,
  hoyLocal,
  limitesHoja,
  resumenHoja,
  textoCaja,
  tocarDia,
} from '@compartido/periodos.js';
import styles from '@/components/HojaPeriodo/HojaPeriodo.module.css';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
// { anio, mes } de un día 'AAAA-MM-DD' (mes: 0 = enero), y su orden para comparar meses.
const mesDe = (dia) => ({ anio: Number(dia.slice(0, 4)), mes: Number(dia.slice(5, 7)) - 1 });
const ordenMes = ({ anio, mes }) => anio * 12 + mes;
const nombreMes = ({ anio, mes }) => `${new Date(anio, mes, 1).toLocaleDateString('es-ES', { month: 'long' })} ${anio}`;
// Un día dentro de [min, max].
const acotar = (dia, { min, max }) => (dia && dia < min ? min : dia && dia > max ? max : dia);

// La hoja de Personalizado (bloque 20, tarjeta Intervalos): Desde y Hasta arriba, el mes con el
// rango marcado, el resumen y Cancelar / Aplicar. En el móvil sube desde abajo; en escritorio, un
// diálogo de 400 px (Hoja centrada). La lógica (qué día va a qué caja, los límites, el resumen) está
// en compartido/periodos.js, la misma que usa la app.
//   - Mandan las cajas (David): el día tocado va a la caja activa; tras elegir Desde, la activa pasa
//     sola a Hasta (al probarlo en el iPhone, el segundo toque se esperaba en Hasta).
//   - Alto fijo: el mes ocupa siempre 6 filas y la vista de año, el mismo alto; el resumen reserva
//     dos líneas. La hoja no se mueve al cambiar de mes.
//   - Ni días futuros ni anteriores a la primera sesión (se pide al abrir: una sesión, indexada).
//   - semanas (Volumen): tocar un día elige su semana entera, sin la de hoy y como mucho 52.
// Props: inicial ({ desde, hasta }: los días del periodo que se está viendo), semanas,
// onAplicar({ desde, hasta }) con los días marcados y onCerrar.
export default function HojaPeriodo({ inicial, semanas = false, onAplicar, onCerrar }) {
  const hoy = hoyLocal();
  // undefined mientras llega; null si aún no hay sesiones.
  const [primerDia, setPrimerDia] = useState(undefined);
  const [dias, setDias] = useState(inicial);
  const [activa, setActiva] = useState('desde');
  // Abre en el mes de Hasta: lo normal es mirar hasta hace poco.
  const [mes, setMes] = useState(mesDe(inicial.hasta ?? hoy));
  const [vistaAnios, setVistaAnios] = useState(false);

  useEffect(() => {
    let montado = true;
    getPrimeraSesion()
      .then((r) => montado && setPrimerDia(r.data.primera ? hoyLocal(new Date(r.data.primera)) : null))
      .catch(() => montado && setPrimerDia(null));
    return () => {
      montado = false;
    };
  }, []);

  const limites = limitesHoja({ hoy, primerDia: primerDia ?? null, semanas });
  // Las fechas con que se abre pueden quedar fuera (1A con solo tres meses de sesiones): se acotan.
  // Sin Desde (Total, sin saber aún la primera sesión), la primera sesión.
  const elegidos = { desde: acotar(dias.desde ?? limites.min, limites), hasta: acotar(dias.hasta, limites) };
  const marcados = extremosMarcados(elegidos, semanas);
  const resumen = resumenHoja(elegidos, semanas);
  // El día va a la caja activa; después, la activa pasa a Hasta (compartido: cajaTrasTocar).
  const tocar = (dia) => {
    setDias(tocarDia(elegidos, activa, dia));
    setActiva(cajaTrasTocar());
  };
  const mesMin = mesDe(limites.min);
  const mesMax = mesDe(limites.max);

  const caja = (clave, titulo) => {
    // En Volumen, Desde es el lunes de su semana y Hasta, el domingo.
    const texto = textoCaja(marcados[clave], semanas);
    return (
      <button
        type="button"
        className={`${styles.caja} ${activa === clave ? styles.cajaActiva : ''}`}
        aria-pressed={activa === clave}
        onClick={() => setActiva(clave)}
      >
        <small>{titulo}</small>
        <b className={texto ? undefined : styles.vacio}>{texto ?? 'Elige'}</b>
      </button>
    );
  };

  const celdas = celdasDelMes(mes.anio, mes.mes);

  return (
    <Hoja titulo="Periodo personalizado" subtitulo={semanas ? AVISO_SEMANAS : undefined} onCerrar={onCerrar} centrada>
      <div className={styles.cajas} role="group" aria-label="Qué fecha eliges">
        {caja('desde', 'Desde')}
        {caja('hasta', 'Hasta')}
      </div>

      <div className={styles.cuerpo}>
        {vistaAnios ? (
          <>
            <div className={styles.nav}>
              <BotonIcono icono="atras" etiqueta="Año anterior" onClick={() => setMes((m) => ({ ...m, anio: m.anio - 1 }))} disabled={mes.anio <= mesMin.anio} />
              <button type="button" className={styles.titulo} onClick={() => setVistaAnios(false)} aria-label={`${mes.anio}. Volver al mes`}>
                {mes.anio}
              </button>
              <BotonIcono icono="adelante" etiqueta="Año siguiente" onClick={() => setMes((m) => ({ ...m, anio: m.anio + 1 }))} disabled={mes.anio >= mesMax.anio} />
            </div>
            <div className={styles.meses} role="group" aria-label={`Meses de ${mes.anio}`}>
              {MESES_CORTOS.map((nombre, i) => {
                const este = { anio: mes.anio, mes: i };
                return (
                  <button
                    key={nombre}
                    type="button"
                    className={`${styles.mesBoton} ${i === mes.mes ? styles.mesElegido : ''}`}
                    disabled={ordenMes(este) < ordenMes(mesMin) || ordenMes(este) > ordenMes(mesMax)}
                    aria-pressed={i === mes.mes}
                    onClick={() => {
                      setMes(este);
                      setVistaAnios(false);
                    }}
                  >
                    {nombre}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className={styles.nav}>
              <BotonIcono
                icono="atras"
                etiqueta="Mes anterior"
                onClick={() => setMes((m) => mesDe(new Date(Date.UTC(m.anio, m.mes - 1, 1)).toISOString()))}
                disabled={ordenMes(mes) <= ordenMes(mesMin)}
              />
              <button type="button" className={styles.titulo} onClick={() => setVistaAnios(true)} aria-label={`${nombreMes(mes)}. Elegir mes y año`}>
                <span className={styles.nombreMes}>{nombreMes(mes)}</span>
                <svg className={styles.flechita} viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 4.5 6 7.5 9 4.5" />
                </svg>
              </button>
              <BotonIcono
                icono="adelante"
                etiqueta="Mes siguiente"
                onClick={() => setMes((m) => mesDe(new Date(Date.UTC(m.anio, m.mes + 1, 1)).toISOString()))}
                disabled={ordenMes(mes) >= ordenMes(mesMax)}
              />
            </div>
            <div className={styles.rejilla} role="group" aria-label={`Días de ${nombreMes(mes)}`}>
              {DIAS_SEMANA.map((d) => (
                <span key={d} className={styles.diaSemana} aria-hidden="true">
                  {d}
                </span>
              ))}
              {celdas.map((dia, i) => {
                if (!dia) return <span key={`h-${i}`} className={styles.hueco} />;
                const fuera = dia < limites.min || dia > limites.max;
                const enBanda = marcados.desde && marcados.hasta && dia >= marcados.desde && dia <= marcados.hasta;
                // La franja se redondea en los extremos y, en semanas, al empezar y acabar cada fila.
                const ini = enBanda && (dia === marcados.desde || (semanas && i % 7 === 0));
                const fin = enBanda && (dia === marcados.hasta || (semanas && i % 7 === 6));
                const extremo = dia === marcados.desde || dia === marcados.hasta;
                const clases = [
                  styles.dia,
                  dia === hoy && styles.hoy,
                  enBanda && styles.banda,
                  ini && styles.ini,
                  fin && styles.fin,
                  extremo && styles.extremo,
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={dia}
                    type="button"
                    className={clases}
                    disabled={fuera}
                    aria-pressed={Boolean(extremo)}
                    aria-label={`${fechaLarga(dia)} de ${dia.slice(0, 4)}`}
                    onClick={() => tocar(dia)}
                  >
                    <span>{Number(dia.slice(8, 10))}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <p className={`${styles.resumen} ${resumen.aviso ? styles.aviso : ''}`} aria-live="polite">
        {resumen.negrita && <b>{resumen.negrita}</b>}
        {resumen.resto}
      </p>

      <GrupoBotones className={styles.botones}>
        <Button variant="outline" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button onClick={() => onAplicar(marcados)} disabled={!resumen.valido}>
          Aplicar
        </Button>
      </GrupoBotones>
    </Hoja>
  );
}
