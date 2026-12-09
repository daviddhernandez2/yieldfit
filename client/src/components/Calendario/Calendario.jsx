import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { getTrainedDays } from "@/api/sessions.js";
import Chip from "@/components/Chip/Chip.jsx";
import Button from "@/components/Button/Button.jsx";
import MarcaPR from "@/components/MarcaPR/MarcaPR.jsx";
import SeccionPlan from "@/components/Calendario/SeccionPlan.jsx";
import ElegirDia from "@/components/Calendario/ElegirDia.jsx";
import Hoja from "@/components/Hoja/Hoja.jsx";
import { listPlanificados, cambiarPlanificado, quitarPlanificado } from "@/api/planificados.js";
import { diaConSemana, estadoDia, estadoPlan, fechaLarga, rangoPlanesDelAnio } from "@compartido/planificador.js";
import { formatDuracion, formatHora } from "@compartido/formato.js";
import { contar } from "@compartido/sesionActiva.js";
import {
  claveDia,
  inicioDeMeses,
  moverMes,
  nivelDeDia,
  nombreDelMes,
  rangoDelAnio,
  rejillaDelAnio,
  rejillaDelMes,
} from "@compartido/calendario.js";
import styles from "@/components/Calendario/Calendario.module.css";
import BotonIcono from "@/components/BotonIcono/BotonIcono.jsx";

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const IconChevron = ({ direccion }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {direccion === "izquierda" && <polyline points="15 18 9 12 15 6" />}
    {direccion === "derecha" && <polyline points="9 18 15 12 9 6" />}
  </svg>
);

// Calendario de días entrenados (bloque 8, DECISIONS.md 0033), arriba del Historial.
// Dos vistas: mes (rejilla de lunes a domingo) y año (mapa tipo GitHub, una columna por
// semana). Las dos leen del mismo dato: los días de un año natural, pedidos una vez por año
// (GET /api/sessions/days).
//
// Desde el 8c (tarjeta Calendario, propuesta C) el mes es el mismo en el móvil y en escritorio:
// círculos con el estado de cada día (hecho en verde, planificado con un aro discontinuo, no hecho
// en gris; compartido/planificador.js → estadoDia). Los días de hoy en adelante se tocan para
// planificar. Lo que cambia es dónde sale el día tocado:
//   - Estrecha (sin `panel`): en una hoja que sube desde abajo (Hoja).
//   - Ancha (con `panel`): en la columna de la derecha de la página, siempre abierto (al entrar,
//     hoy). Se pinta ahí con un portal: el contenido es de este componente (sus datos y acciones),
//     pero el sitio lo pone la página (History), que es la que decide las columnas.
// El contenido es el mismo en los dos casos (cuerpoDia y cuerpoMover, abajo).
//
// Props:
//   - version: cambia cuando cambian los planes (aquí o en Próximos): se vuelven a pedir.
//   - onCambio(): después de planificar, mover o quitar.
//   - onEmpezar(plan): empezar la rutina de un plan de hoy (lo hace la página, con useStartSession).
//   - pedido: { dia, n } para abrir un día desde fuera (Próximos); n cambia en cada petición.
//   - panel: el elemento de la página donde va el día en escritorio; null en la forma estrecha.
export default function Calendario({ version = 0, onCambio = () => {}, onEmpezar = () => {}, pedido = null, panel = null }) {
  const navigate = useNavigate();
  const hoy = new Date();
  const claveHoy = claveDia(hoy);

  const [vista, setVista] = useState("mes"); // "mes" | "anio"
  const [mes, setMes] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  // Días ya pedidos, por año: { 2026: { "2026-10-02": [{ _id, nombre }] } }.
  const [porAnio, setPorAnio] = useState({});
  const [error, setError] = useState("");
  const [diaAbierto, setDiaAbierto] = useState(null);
  // Planes por año, como los días, y la versión con la que se pidieron: si cambia, se olvidan.
  const [planes, setPlanes] = useState({ version, porAnio: {} });
  // El día abierto: { dia } o, moviendo un plan, { dia, mover: plan, elegido }. En la forma
  // estrecha es la hoja (null, cerrada); en la ancha, el panel, que nunca se cierra: sin nada
  // elegido enseña hoy.
  const [hoja, setHoja] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  const mapaAnualRef = useRef(null);
  const calendarioRef = useRef(null);
  const ancha = Boolean(panel);
  const abierto = hoja ?? (ancha ? { dia: claveHoy } : null);

  const dias = porAnio[mes.anio];
  // Se pide un año cada vez (el del mes que se ve) y se guarda (porAnio).
  const clavePeticion = String(mes.anio);

  useEffect(() => {
    const pendientes = clavePeticion.split(",").map(Number).filter((anio) => !porAnio[anio]);
    if (pendientes.length === 0) return undefined;
    let montado = true;
    setError("");
    for (const anio of pendientes) {
      getTrainedDays(rangoDelAnio(anio))
        .then((res) => {
          if (!montado) return;
          const mapa = Object.fromEntries(res.data.dias.map((d) => [d.dia, d.sesiones]));
          setPorAnio((actual) => ({ ...actual, [anio]: mapa }));
        })
        .catch(() => montado && setError("No se han podido cargar los días entrenados."));
    }
    return () => {
      montado = false;
    };
    // porAnio no va en las dependencias: solo importa cuando cambian los años necesarios.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clavePeticion]);

  // Los planes de los mismos años (bloque 8c). Si cambia la versión, se vuelven a pedir todos.
  const planesPorAnio = planes.version === version ? planes.porAnio : {};
  useEffect(() => {
    const vigentes = planes.version === version ? planes.porAnio : {};
    const pendientes = clavePeticion.split(",").map(Number).filter((anio) => !vigentes[anio]);
    if (pendientes.length === 0) return undefined;
    let montado = true;
    for (const anio of pendientes) {
      listPlanificados(rangoPlanesDelAnio(anio))
        .then((res) => {
          if (!montado) return;
          const mapa = {};
          for (const plan of res.data.planificados) (mapa[plan.fecha] ??= []).push(plan);
          setPlanes((actual) => ({ version, porAnio: { ...(actual.version === version ? actual.porAnio : {}), [anio]: mapa } }));
        })
        .catch(() => montado && setError("No se han podido cargar los entrenamientos planificados."));
    }
    return () => {
      montado = false;
    };
    // planes no va en las dependencias, como porAnio arriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clavePeticion, version]);

  const planesDe = (dia) => planesPorAnio[Number(dia.slice(0, 4))]?.[dia] ?? [];
  const sesionesDe = (dia) => porAnio[Number(dia.slice(0, 4))]?.[dia] ?? [];

  // Abrir un día desde Próximos: su mes y, según la forma, su panel o su hoja.
  useEffect(() => {
    if (!pedido) return;
    const [anio, mesDelDia] = pedido.dia.split("-").map(Number);
    setVista("mes");
    setMes({ anio, mes: mesDelDia - 1 });
    setHoja({ dia: pedido.dia });
    if (ancha) calendarioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Solo cuando llega otra petición (n), no cuando cambia el ancho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido?.n]);

  // Acciones sobre un plan. Después, onCambio: la página sube la versión y todo se vuelve a pedir.
  const accion = async (hacer, alTerminar) => {
    setErrorAccion("");
    setOcupado(true);
    try {
      await hacer();
      alTerminar?.();
      onCambio();
    } catch (err) {
      setErrorAccion(err.response?.data?.message || "No se ha podido guardar el cambio.");
    } finally {
      setOcupado(false);
    }
  };
  const quitar = (plan) => accion(() => quitarPlanificado(plan._id));
  const moverPlan = (plan, dia) =>
    accion(
      () => cambiarPlanificado(plan._id, { fecha: dia }),
      () => {
        const [anio, mesDelDia] = dia.split("-").map(Number);
        setMes({ anio, mes: mesDelDia - 1 });
        setHoja({ dia });
      },
    );
  const empezarMover = (plan) => {
    setErrorAccion("");
    setHoja({ dia: plan.fecha, mover: plan, elegido: null });
  };

  // En la vista anual, el mapa no cabe entero en un móvil: se desplaza hasta el final para
  // que lo primero que se vea sea lo más reciente (como GitHub en el móvil).
  useEffect(() => {
    if (vista === "anio" && dias && mapaAnualRef.current) {
      mapaAnualRef.current.scrollLeft = mapaAnualRef.current.scrollWidth;
    }
  }, [vista, dias]);

  // Sesiones del periodo que se ve (mes o año), para la cabecera.
  const prefijo = vista === "mes" ? `${mes.anio}-${String(mes.mes + 1).padStart(2, "0")}` : `${mes.anio}`;
  const totalSesiones = dias
    ? Object.entries(dias)
        .filter(([dia]) => dia.startsWith(prefijo))
        .reduce((n, [, sesiones]) => n + sesiones.length, 0)
    : null;


  const mover = (paso) => {
    setMes((actual) => (vista === "mes" ? moverMes(actual, paso) : { ...actual, anio: actual.anio + paso }));
    setDiaAbierto(null);
  };

  const cambiarVista = (nueva) => {
    setVista(nueva);
    setDiaAbierto(null);
  };

  const tocarDia = (dia) => {
    if (vista === "anio") {
      // Del mapa del año al mes de ese día.
      const [anio, mesDelDia] = dia.split("-").map(Number);
      setMes({ anio, mes: mesDelDia - 1 });
      setVista("mes");
      if (ancha) setHoja({ dia });
      else if (planesDe(dia).length === 0) abrirSesiones(dia);
      return;
    }
    // Escritorio: cualquier día que se toca va al panel (también los pasados con sesiones).
    // Móvil: un día con plan, o de hoy en adelante, abre su hoja; uno pasado, sus sesiones.
    if (ancha || planesDe(dia).length > 0 || dia >= claveHoy) {
      setDiaAbierto(null);
      setHoja({ dia });
      return;
    }
    abrirSesiones(dia);
  };
  // Un día pasado en el móvil: con una sesión, su detalle; con varias, la lista encima del mes.
  const abrirSesiones = (dia) => {
    const sesiones = dias?.[dia] ?? [];
    if (sesiones.length === 1) navigate(`/history/${sesiones[0]._id}`);
    else if (sesiones.length > 1) setDiaAbierto((actual) => (actual === dia ? null : dia));
  };

  // Una celda de día, en cualquiera de las dos vistas. Los días entrenados son botones.
  const celdaDia = (celda, claseBase, conNumero) => {
    const sesiones = dias?.[celda.dia];
    const nivel = nivelDeDia(sesiones?.length ?? 0);
    // Lo planificado solo en la vista de mes (conNumero): en el mapa del año, solo lo hecho.
    const planesDia = conNumero ? planesDe(celda.dia) : [];
    const estado = conNumero ? estadoDia(sesiones, planesDia, claveHoy) : null;
    const tocable = Boolean(sesiones) || (conNumero && (planesDia.length > 0 || celda.dia >= claveHoy));
    const clases = [
      claseBase,
      nivel === 1 && styles.nivel1,
      nivel === 2 && styles.nivel2,
      estado === "planificado" && styles.planificado,
      estado === "nohecho" && styles.noHecho,
      tocable && !sesiones && styles.tocable,
      celda.dia === claveHoy && styles.diaHoy,
      // El día abierto: el de la lista del móvil o, en escritorio, el del panel.
      (celda.dia === diaAbierto || (ancha && conNumero && celda.dia === abierto?.dia)) && styles.diaAbierto,
    ]
      .filter(Boolean)
      .join(" ");
    // En la vista de mes el número va dentro de un círculo de tamaño fijo: la celda ocupa
    // el ancho de su columna, pero lo verde no crece con ella.
    // Récord (bloque 4b): solo en la vista de mes; en el mapa del año los cuadros son demasiado
    // pequeños. El texto accesible lo dice también.
    const conPR = sesiones?.some((s) => s.tienePR);
    const contenido = conNumero ? (
      <>
        <span className={styles.circulo}>{celda.numero}</span>
        {conPR && (
          <span className={styles.marcaDia}>
            <MarcaPR tamano="xs" />
          </span>
        )}
      </>
    ) : null;
    // Lo que lee un lector de pantalla: el día, sus sesiones y lo planificado con su estado.
    const textoPlanes = planesDia
      .filter((p) => estadoPlan(p, sesiones, claveHoy) !== "hecho")
      .map((p) => `${p.nombre} ${estadoPlan(p, sesiones, claveHoy) === "nohecho" ? "no hecho" : "planificado"}`);
    const textoDia = [...(sesiones ?? []).map((s) => s.nombre), ...textoPlanes].join(", ");
    return tocable ? (
      <button
        key={celda.dia}
        type="button"
        className={clases}
        onClick={() => tocarDia(celda.dia)}
        aria-label={`${celda.dia}${textoDia ? `: ${textoDia}` : ""}${conPR ? " · con récord" : ""}`}
        title={textoDia ? `${celda.dia} · ${textoDia}` : undefined}
      >
        {contenido}
      </button>
    ) : (
      <span key={celda.dia} className={clases} title={conNumero ? undefined : celda.dia}>
        {contenido}
      </span>
    );
  };

  // Lo planificado del periodo que se ve que aún está por hacer (para las cabeceras).
  const planificadosPeriodo = Object.entries(planesPorAnio[mes.anio] ?? {})
    .filter(([dia]) => dia.startsWith(prefijo) && dia >= claveHoy)
    .reduce((n, [dia, lista]) => n + lista.filter((p) => estadoPlan(p, sesionesDe(dia), claveHoy) === "planificado").length, 0);
  const textoPlanificados = planificadosPeriodo > 0 ? ` · ${contar(planificadosPeriodo, "planificado", "planificados")}` : "";

  // Las dos vistas se pintan siempre, una encima de otra en el mismo hueco, y se oculta la
  // que no toca: así la tarjeta mide siempre lo que la más alta y no "salta" al cambiar de
  // vista. Por lo mismo, el mes tiene siempre 6 filas (aunque algunos meses ocupen 5).
  const semanasDelMes = rejillaDelMes(mes.anio, mes.mes);
  while (semanasDelMes.length < 6) semanasDelMes.push(Array(7).fill(null));
  const semanasDelAnio = rejillaDelAnio(mes.anio);

  // Cabecera (como siempre): título y dato a la izquierda, Mes / Año a
  // la derecha, y debajo ‹ periodo ›.
  const cabecera = () => (
    <>
      {/* Cabecera como la de las tarjetas del Dashboard: título y dato a la izquierda,
          controles a la derecha. */}
      <div className={styles.cabecera}>
        <div>
          <h2 className={styles.titulo}>Calendario</h2>
          <p className={styles.resumen}>
            {totalSesiones === null ? "…" : contar(totalSesiones, "sesión", "sesiones")}
            {vista === "mes" && textoPlanificados}
          </p>
        </div>
        <div className={styles.selector} role="group" aria-label="Vista del calendario">
          <Chip label="Mes" selected={vista === "mes"} onClick={() => cambiarVista("mes")} />
          <Chip label="Año" selected={vista === "anio"} onClick={() => cambiarVista("anio")} />
        </div>
      </div>

      {/* ‹ periodo ›: las flechas quedan en los bordes de la rejilla que hay debajo. */}
      <div className={`${styles.navegacion} ${vista === "mes" ? styles.anchoMes : ""}`}>
        <BotonIcono
          icono="atras"
          etiqueta={vista === "mes" ? "Mes anterior" : "Año anterior"}
          onClick={() => mover(-1)}
        />
        <span className={styles.periodo}>{vista === "mes" ? nombreDelMes(mes.anio, mes.mes) : mes.anio}</span>
        <BotonIcono
          icono="adelante"
          etiqueta={vista === "mes" ? "Mes siguiente" : "Año siguiente"}
          onClick={() => mover(1)}
        />
      </div>
    </>
  );

  // Lo que va en la hoja o en el panel, igual en los dos.
  const listaSesiones = (sesiones) => (
    <ul className={styles.listaDia}>
      {sesiones.map((s) => (
        <li key={s._id}>
          <button type="button" className={styles.sesionDia} onClick={() => navigate(`/history/${s._id}`)}>
            <span className={styles.sesionDiaTexto}>
              <span className={styles.sesionDiaNombre}>
                <span className={styles.sesionDiaNombreTexto}>{s.nombre}</span>
                {s.tienePR && <MarcaPR />}
              </span>
              {/* Hora y duración (bloque 8b). Si el servidor aún no las manda, no se ven. */}
              {s.fecha && (
                <span className={styles.sesionDiaDato}>
                  {formatHora(s.fecha)}
                  {s.duracionSegundos !== undefined && ` · ${formatDuracion(s.duracionSegundos)}`}
                </span>
              )}
            </span>
            <IconChevron direccion="derecha" />
          </button>
        </li>
      ))}
    </ul>
  );

  // Título del día: "Hoy" o la fecha si tiene algo; "Planificar" si está libre y aún no ha pasado.
  const titulosDia = (dia) => {
    const tieneAlgo = planesDe(dia).length > 0 || sesionesDe(dia).length > 0;
    if (tieneAlgo) return dia === claveHoy ? { titulo: "Hoy", subtitulo: fechaLarga(dia) } : { titulo: fechaLarga(dia) };
    return dia >= claveHoy ? { titulo: "Planificar", subtitulo: fechaLarga(dia) } : { titulo: fechaLarga(dia) };
  };

  // Un día: sus sesiones y lo planificado. En el móvil, empezar o planificar cierran la hoja.
  const cuerpoDia = (dia) => (
    <>
      {sesionesDe(dia).length > 0 && listaSesiones(sesionesDe(dia))}
      {sesionesDe(dia).length === 0 && planesDe(dia).length === 0 && dia < claveHoy && (
        <p className={styles.descanso}>Día de descanso.</p>
      )}
      <SeccionPlan
        key={dia}
        dia={dia}
        hoy={claveHoy}
        planes={planesDe(dia)}
        sesiones={sesionesDe(dia)}
        ocupado={ocupado}
        onEmpezar={(plan) => {
          if (!ancha) setHoja(null);
          onEmpezar(plan);
        }}
        onMover={empezarMover}
        onQuitar={quitar}
        onPlanificado={() => {
          if (!ancha) setHoja(null);
          onCambio();
        }}
      />
      {errorAccion && <p className={styles.error}>{errorAccion}</p>}
    </>
  );

  // Mover un plan: el mes, solo días de hoy en adelante, y el botón dice adónde.
  const titulosMover = ({ mover }) => ({
    titulo: `Mover ${mover.nombre}`,
    subtitulo: `Estaba el ${diaConSemana(mover.fecha)}${estadoPlan(mover, sesionesDe(mover.fecha), claveHoy) === "nohecho" ? " · No hecho" : ""}`,
  });
  const cuerpoMover = ({ dia, mover, elegido }) => (
    <>
      <ElegirDia hoy={claveHoy} desde={mover.fecha} elegido={elegido} onElegir={(nuevo) => setHoja({ dia, mover, elegido: nuevo })} />
      <p className={styles.notaMover}>Solo hoy o más adelante. El día que dejas queda libre.</p>
      {errorAccion && <p className={styles.error}>{errorAccion}</p>}
      <Button onClick={() => moverPlan(mover, elegido)} disabled={!elegido || ocupado} fullWidth>
        {elegido ? `Mover al ${diaConSemana(elegido)}` : "Elige un día"}
      </Button>
      {/* En el panel no hay X para cerrar: Cancelar vuelve al día. */}
      {ancha && (
        <Button variant="outline" onClick={() => setHoja({ dia })} fullWidth>
          Cancelar
        </Button>
      )}
    </>
  );

  const titulos = abierto ? (abierto.mover ? titulosMover(abierto) : titulosDia(abierto.dia)) : null;
  const cuerpo = abierto ? (abierto.mover ? cuerpoMover(abierto) : cuerpoDia(abierto.dia)) : null;

  return (
    <section
      ref={calendarioRef}
      className={`${styles.calendario} ${ancha ? styles.conPanel : ""} glassCard`}
    >
      <div className={styles.columnaMes}>
        {cabecera()}

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.vistas}>
          {/* inert: la vista oculta no se puede tocar ni recibe el foco del teclado. */}
          <div className={`${styles.vista} ${vista === "mes" ? "" : styles.oculta}`} inert={vista !== "mes"}>
            <div className={`${styles.rejillaMes} ${styles.anchoMes}`}>
              {DIAS_SEMANA.map((d) => (
                <span key={d} className={styles.diaSemana} aria-hidden="true">
                  {d}
                </span>
              ))}
              {semanasDelMes
                .flat()
                // Los huecos miden como los días: una fila entera de huecos (los meses de 5
                // semanas, rellenados a 6) mide lo mismo que una de días.
                .map((celda, i) =>
                  celda ? celdaDia(celda, styles.dia, true) : <span key={`hueco-${i}`} className={styles.huecoMes} />,
                )}
            </div>
            <div className={`${styles.leyendaMes} ${styles.anchoMes}`} aria-hidden="true">
              <span><i className={styles.muestraHecho} />Hecho</span>
              <span><i className={styles.muestraPlan} />Planificado</span>
              <span><i className={styles.muestraNoHecho} />No hecho</span>
            </div>
          </div>

          <div className={`${styles.vista} ${styles.vistaAnio} ${vista === "anio" ? "" : styles.oculta}`} inert={vista !== "anio"}>
            {/* --columnas: semanas del año (53 o 54); lo usan los nombres de los meses y, en la
                forma ancha, el tamaño de las casillas. */}
            <div className={styles.mapaAnual} ref={mapaAnualRef} style={{ "--columnas": semanasDelAnio.length }}>
              {/* Nombres de los meses encima de la columna en la que empieza cada uno. */}
              <div className={styles.meses}>
                {inicioDeMeses(semanasDelAnio).map(({ mes: m, columna }) => (
                  <span key={m} style={{ gridColumn: columna + 1 }}>
                    {MESES_CORTOS[m]}
                  </span>
                ))}
              </div>
              <div className={styles.semanas}>
                {semanasDelAnio.map((semana, s) => (
                  <div key={s} className={styles.semana}>
                    {semana.map((celda, d) =>
                      celda ? celdaDia(celda, styles.cuadro, false) : <span key={`hueco-${s}-${d}`} className={styles.huecoCuadro} />,
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.leyenda} aria-hidden="true">
              <span>Menos</span>
              <span className={styles.cuadro} />
              <span className={`${styles.cuadro} ${styles.nivel1}`} />
              <span className={`${styles.cuadro} ${styles.nivel2}`} />
              <span>Más</span>
            </div>
          </div>

          {/* Día con varias sesiones: la lista aparece encima del calendario, no debajo, para
              que la tarjeta no cambie de tamaño. */}
          {diaAbierto && dias?.[diaAbierto] && (
            <div className={styles.capaDia}>
              <div className={styles.capaDiaCabecera}>
                <span>{diaAbierto.split("-").reverse().join("/")}</span>
                <BotonIcono variante="sinFondo" icono="cerrar" etiqueta="Cerrar" onClick={() => setDiaAbierto(null)} />
              </div>
              {listaSesiones(dias[diaAbierto])}
            </div>
          )}
        </div>
      </div>

      {/* El día abierto: en escritorio, en el panel de la página; en el móvil, en la hoja. */}
      {ancha &&
        createPortal(
          <section className={`${styles.panelDia} glassCard`} aria-label="Día elegido">
            <h2 className={styles.panelTitulo}>{titulos.titulo}</h2>
            {titulos.subtitulo && <p className={styles.panelSubtitulo}>{titulos.subtitulo}</p>}
            {cuerpo}
          </section>,
          panel,
        )}
      {!ancha && abierto && (
        <Hoja
          // Otra hoja al pasar de día a mover: el foco va a su título.
          key={abierto.mover ? "mover" : "dia"}
          titulo={titulos.titulo}
          subtitulo={titulos.subtitulo}
          onCerrar={() => setHoja(abierto.mover ? { dia: abierto.dia } : null)}
        >
          {cuerpo}
        </Hoja>
      )}
    </section>
  );
}
