import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getTrainedDays } from "@/api/sessions.js";
import Chip from "@/components/Chip/Chip.jsx";
import Button from "@/components/Button/Button.jsx";
import MarcaPR from "@/components/MarcaPR/MarcaPR.jsx";
import PanelDia from "@/components/Calendario/PanelDia.jsx";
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
  resumenDelMes,
  semanaDelAnio,
} from "@compartido/calendario.js";
import styles from "@/components/Calendario/Calendario.module.css";
import BotonIcono from "@/components/BotonIcono/BotonIcono.jsx";

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Ancho del propio calendario a partir del cual va en dos columnas (mes + panel del día).
// Es el ancho del componente, no de la pantalla: en escritorio la barra lateral ocupa 260 px,
// y a 1024 px de pantalla no quedan ni 700 para el calendario (las celdas no cabrían). Con
// 860 px las dos columnas aparecen desde unos 1220 px de pantalla (bloque 8b).
const ANCHO_DOS_COLUMNAS = 860;
// Píldoras de sesión que caben en una celda de escritorio; el resto, "+N".
const PILDORAS_POR_DIA = 2;

// Mide el ancho de un elemento y lo actualiza al cambiar (girar la tableta, redimensionar).
// Con ResizeObserver, no con el ancho de la pantalla: funciona igual dentro de Capacitor.
// Se mide la caja EXTERIOR (borderBoxSize), no el contenido: la forma ancha tiene más relleno,
// y si se midiera el contenido, al pasar a ancha el ancho bajaría, volvería a estrecha, y así
// sin parar. El ancho exterior lo decide la página, no el calendario.
const useAncho = (ref) => {
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const observador = new ResizeObserver(([entrada]) =>
      setAncho(entrada.borderBoxSize?.[0]?.inlineSize ?? entrada.target.getBoundingClientRect().width),
    );
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [ref]);
  return ancho;
};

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
// Dos formas, según el ancho que tenga (bloque 8b):
//   - Estrecha (móvil, tableta, escritorio pequeño): como siempre. Tocar un día entrenado:
//     con una sesión, abre su detalle; con varias, las lista encima (con hora y duración).
//   - Ancha (escritorio): dos columnas. A la izquierda, el mes con celdas altas y el nombre
//     de las sesiones; a la derecha, el panel del día seleccionado (PanelDia). Tocar
//     cualquier día lo selecciona.
// Desde el 8c (tarjeta Calendario), también lo planificado: los días de hoy en adelante se tocan para
// planificar, y cada día enseña su estado (hecho en verde, planificado con un aro discontinuo, no hecho
// en gris; compartido/planificador.js → estadoDia). En la forma estrecha, un día con plan o por llegar
// abre una hoja; en la ancha, el panel del día. Mover, en la estrecha, elige el día en la hoja; en la
// ancha, el mes pasa a "elige el nuevo día" y un clic lo mueve.
//
// Props:
//   - version: cambia cuando cambian los planes (aquí o en Próximos): se vuelven a pedir.
//   - onCambio(): después de planificar, mover o quitar.
//   - onEmpezar(plan): empezar la rutina de un plan de hoy (lo hace la página, con useStartSession).
//   - pedido: { dia, n } para abrir un día desde fuera (Próximos); n cambia en cada petición.
export default function Calendario({ version = 0, onCambio = () => {}, onEmpezar = () => {}, pedido = null }) {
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
  // Forma estrecha: la hoja abierta ({ dia } o { dia, mover: plan, elegido }).
  const [hoja, setHoja] = useState(null);
  // Forma ancha: el plan que se está moviendo (el mes espera el clic en el nuevo día).
  const [moviendo, setMoviendo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  // Escritorio: día que enseña el panel. Empieza en hoy.
  const [seleccionado, setSeleccionado] = useState(claveHoy);
  const mapaAnualRef = useRef(null);
  const calendarioRef = useRef(null);
  const ancho = useAncho(calendarioRef);
  const ancha = ancho >= ANCHO_DOS_COLUMNAS;
  // El panel del día solo acompaña a la vista de mes. En la de año, el mapa ocupa todo el
  // ancho para que quepa el año entero (bloque 8b); tocar un día lleva a su mes.
  const conPanel = ancha && vista === "mes";

  const dias = porAnio[mes.anio];
  // Mes anterior al que se ve, para comparar en el panel. En enero es diciembre del año
  // anterior, que puede no estar pedido todavía.
  const mesAnterior = moverMes(mes, -1);

  // Años que hacen falta: el que se ve y, en la forma ancha, el del mes anterior. Cada año se
  // pide una sola vez y se guarda (porAnio).
  const aniosNecesarios = ancha && mesAnterior.anio !== mes.anio ? [mes.anio, mesAnterior.anio] : [mes.anio];
  const clavePeticion = aniosNecesarios.join(",");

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
    setMoviendo(null);
    if (ancha) {
      setSeleccionado(pedido.dia);
      calendarioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      setHoja({ dia: pedido.dia });
    }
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
        setMoviendo(null);
        const [anio, mesDelDia] = dia.split("-").map(Number);
        setMes({ anio, mes: mesDelDia - 1 });
        if (ancha) setSeleccionado(dia);
        else setHoja({ dia });
      },
    );
  const empezarMover = (plan) => {
    setErrorAccion("");
    if (ancha) setMoviendo(plan);
    else setHoja({ dia: plan.fecha, mover: plan, elegido: null });
  };
  // Esc cancela mover en la forma ancha.
  useEffect(() => {
    if (!moviendo) return undefined;
    const alPulsar = (e) => e.key === "Escape" && setMoviendo(null);
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [moviendo]);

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

  // Escritorio: vuelve al mes actual (vista de mes) y selecciona hoy.
  const irAHoy = () => {
    setVista("mes");
    setMes({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
    setSeleccionado(claveHoy);
  };

  const tocarDia = (dia) => {
    if (ancha) {
      // Moviendo un plan: el clic elige el nuevo día (de hoy en adelante, y no el que ya tiene).
      if (moviendo) {
        if (dia >= claveHoy && dia !== moviendo.fecha) moverPlan(moviendo, dia);
        return;
      }
      setSeleccionado(dia);
      if (vista === "anio") {
        // Del mapa del año al mes de ese día, con el día seleccionado en el panel.
        const [anio, mesDelDia] = dia.split("-").map(Number);
        setMes({ anio, mes: mesDelDia - 1 });
        setVista("mes");
      }
      return;
    }
    // Un día con plan, o de hoy en adelante: su hoja (planificar, empezar, mover o quitar).
    if (vista === "mes" && (planesDe(dia).length > 0 || dia >= claveHoy)) {
      setHoja({ dia });
      return;
    }
    const sesiones = dias[dia];
    if (sesiones.length === 1) navigate(`/history/${sesiones[0]._id}`);
    else setDiaAbierto((actual) => (actual === dia ? null : dia));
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
      celda.dia === diaAbierto && styles.diaAbierto,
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

  // Celda del mes en la forma ancha: alta, con el número arriba y las sesiones en píldoras.
  // Todos los días se pueden seleccionar (también los de descanso), para verlos en el panel.
  const celdaEscritorio = (celda) => {
    const sesiones = dias?.[celda.dia] ?? [];
    // Una píldora por cosa: las sesiones en verde y, detrás, lo planificado que no está hecho
    // (discontinua) o que se quedó sin hacer (gris).
    const pendientes = planesDe(celda.dia)
      .map((p) => ({ ...p, estado: estadoPlan(p, sesiones, claveHoy) }))
      .filter((p) => p.estado !== "hecho");
    const pildoras = [
      ...sesiones.map((s) => ({ id: s._id, nombre: s.nombre, clase: styles.pildora })),
      ...pendientes.map((p) => ({ id: p._id, nombre: p.nombre, clase: `${styles.pildora} ${p.estado === "nohecho" ? styles.pildoraNoHecho : styles.pildoraPlan}` })),
    ];
    const sobran = pildoras.length - PILDORAS_POR_DIA;
    // Moviendo un plan, los días pasados se apagan: no se puede mover ahí.
    const apagada = moviendo && (celda.dia < claveHoy || celda.dia === moviendo.fecha);
    const clases = [
      styles.celda,
      celda.dia === seleccionado && !moviendo && styles.celdaSeleccionada,
      moviendo && !apagada && styles.celdaDestino,
      apagada && styles.celdaApagada,
    ]
      .filter(Boolean)
      .join(" ");
    const textoPlanes = pendientes.map((p) => `${p.nombre} ${p.estado === "nohecho" ? "no hecho" : "planificado"}`);
    return (
      <button
        key={celda.dia}
        type="button"
        className={clases}
        onClick={() => tocarDia(celda.dia)}
        aria-pressed={moviendo ? undefined : celda.dia === seleccionado}
        disabled={Boolean(apagada) || ocupado}
        aria-label={`${moviendo ? "Mover aquí: " : ""}${celda.dia}${pildoras.length ? `: ${[...sesiones.map((s) => s.nombre), ...textoPlanes].join(", ")}` : ""}${sesiones.some((s) => s.tienePR) ? " · con récord" : ""}`}
      >
        {/* La marca de récord va junto al número del día, no dentro de las píldoras: dentro
            dejaba el nombre de la sesión en "T…". */}
        <span className={styles.celdaCabecera}>
          <span className={`${styles.numero} ${celda.dia === claveHoy ? styles.numeroHoy : ""} ${sesiones.length ? styles.numeroEntrenado : ""}`}>
            {celda.numero}
          </span>
          {sesiones.some((s) => s.tienePR) && <MarcaPR tamano="xs" />}
        </span>
        {pildoras.slice(0, PILDORAS_POR_DIA).map((p) => (
          <span key={p.id} className={p.clase}>
            {p.nombre}
          </span>
        ))}
        {sobran > 0 && <span className={styles.mas}>+{sobran}</span>}
      </button>
    );
  };

  // Lo planificado del periodo que se ve que aún está por hacer (para las cabeceras).
  const planificadosPeriodo = Object.entries(planesPorAnio[mes.anio] ?? {})
    .filter(([dia]) => dia.startsWith(prefijo) && dia >= claveHoy)
    .reduce((n, [dia, lista]) => n + lista.filter((p) => estadoPlan(p, sesionesDe(dia), claveHoy) === "planificado").length, 0);
  const textoPlanificados = planificadosPeriodo > 0 ? ` · ${contar(planificadosPeriodo, "planificado", "planificados")}` : "";

  // Datos del panel y de la cabecera ancha.
  const fechaSeleccionada = new Date(`${seleccionado}T00:00:00`);
  const nombreMes = (anio, m) => new Date(anio, m, 1).toLocaleDateString("es-ES", { month: "long" });
  const resumenMes = {
    nombre: nombreMes(mes.anio, mes.mes),
    actual: resumenDelMes(dias, mes.anio, mes.mes),
    anteriorNombre: nombreMes(mesAnterior.anio, mesAnterior.mes),
    anterior: resumenDelMes(porAnio[mesAnterior.anio], mesAnterior.anio, mesAnterior.mes) ?? undefined,
  };

  // Las dos vistas se pintan siempre, una encima de otra en el mismo hueco, y se oculta la
  // que no toca: así la tarjeta mide siempre lo que la más alta y no "salta" al cambiar de
  // vista. Por lo mismo, el mes tiene siempre 6 filas (aunque algunos meses ocupen 5).
  const semanasDelMes = rejillaDelMes(mes.anio, mes.mes);
  while (semanasDelMes.length < 6) semanasDelMes.push(Array(7).fill(null));
  const semanasDelAnio = rejillaDelAnio(mes.anio);

  // Cabecera de la forma ancha: el mes en grande, debajo la semana del día seleccionado y las
  // sesiones del periodo; a la derecha Mes / Año y ‹ Hoy ›.
  const cabeceraAncha = () => (
    <div className={styles.cabeceraAncha}>
      <div>
        <h2 className={styles.mesGrande}>
          {vista === "mes" ? `${nombreMes(mes.anio, mes.mes)} ${mes.anio}` : mes.anio}
        </h2>
        <p className={styles.resumen}>
          Semana {semanaDelAnio(fechaSeleccionada)} ·{" "}
          {totalSesiones === null ? "…" : contar(totalSesiones, "sesión", "sesiones")}
          {textoPlanificados} {vista === "mes" ? `en ${nombreMes(mes.anio, mes.mes)}` : `en ${mes.anio}`}
        </p>
      </div>
      <div className={styles.controles}>
        <div className={styles.selector} role="group" aria-label="Vista del calendario">
          <Chip label="Mes" selected={vista === "mes"} onClick={() => cambiarVista("mes")} />
          <Chip label="Año" selected={vista === "anio"} onClick={() => cambiarVista("anio")} />
        </div>
        <div className={styles.navegacionAncha}>
          <BotonIcono
            icono="atras"
            etiqueta={vista === "mes" ? "Mes anterior" : "Año anterior"}
            onClick={() => mover(-1)}
          />
          <Button variant="ghost" size="sm" onClick={irAHoy}>
            Hoy
          </Button>
          <BotonIcono
            icono="adelante"
            etiqueta={vista === "mes" ? "Mes siguiente" : "Año siguiente"}
            onClick={() => mover(1)}
          />
        </div>
      </div>
    </div>
  );

  // Cabecera de la forma estrecha (como siempre): título y dato a la izquierda, Mes / Año a
  // la derecha, y debajo ‹ periodo ›.
  const cabeceraEstrecha = () => (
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

  return (
    <section
      ref={calendarioRef}
      className={`${styles.calendario} ${ancha ? styles.ancha : ""} ${conPanel ? styles.conPanel : ""} glassCard`}
    >
      <div className={styles.columnaMes}>
        {ancha ? cabeceraAncha() : cabeceraEstrecha()}

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.vistas}>
          {/* inert: la vista oculta no se puede tocar ni recibe el foco del teclado. */}
          <div className={`${styles.vista} ${vista === "mes" ? "" : styles.oculta}`} inert={vista !== "mes"}>
            {/* Mover en escritorio: el mes espera el clic en el nuevo día. Esc o Cancelar lo dejan. */}
            {moviendo && (
              <div className={styles.aviso} role="status">
                <span>
                  Elige el nuevo día para <strong>{moviendo.nombre}</strong> ({diaConSemana(moviendo.fecha)})
                </span>
                <Button variant="outline" size="sm" onClick={() => setMoviendo(null)}>
                  Cancelar
                </Button>
              </div>
            )}
            <div className={`${styles.rejillaMes} ${ancha ? styles.rejillaAncha : styles.anchoMes}`}>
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
                  celda ? (
                    ancha ? celdaEscritorio(celda) : celdaDia(celda, styles.dia, true)
                  ) : (
                    <span key={`hueco-${i}`} className={ancha ? styles.huecoAncho : styles.huecoMes} />
                  ),
                )}
            </div>
            <div className={`${styles.leyendaMes} ${ancha ? "" : styles.anchoMes}`} aria-hidden="true">
              <span><i className={styles.muestraHecho} />Hecho</span>
              <span><i className={styles.muestraPlan} />Planificado</span>
              <span><i className={styles.muestraNoHecho} />No hecho</span>
            </div>
            {errorAccion && <p className={styles.error}>{errorAccion}</p>}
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
              <ul className={styles.listaDia}>
                {dias[diaAbierto].map((s) => (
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
            </div>
          )}
        </div>
      </div>

      {conPanel && (
        <PanelDia
          dia={seleccionado}
          sesiones={porAnio[fechaSeleccionada.getFullYear()]?.[seleccionado]}
          esFuturo={seleccionado > claveHoy}
          mes={resumenMes}
          onAbrir={(id) => navigate(`/history/${id}`)}
        >
          <SeccionPlan
            key={seleccionado}
            dia={seleccionado}
            hoy={claveHoy}
            planes={planesDe(seleccionado)}
            sesiones={sesionesDe(seleccionado)}
            compacto
            ocupado={ocupado}
            onEmpezar={onEmpezar}
            onMover={empezarMover}
            onQuitar={quitar}
            onPlanificado={onCambio}
          />
        </PanelDia>
      )}

      {/* Forma estrecha: la hoja de un día (sus sesiones y lo planificado) o la de mover un plan. */}
      {hoja && !hoja.mover && (
        <Hoja
          titulo={planesDe(hoja.dia).length || sesionesDe(hoja.dia).length ? (hoja.dia === claveHoy ? "Hoy" : fechaLarga(hoja.dia)) : "Planificar"}
          subtitulo={planesDe(hoja.dia).length || sesionesDe(hoja.dia).length ? (hoja.dia === claveHoy ? fechaLarga(hoja.dia) : undefined) : fechaLarga(hoja.dia)}
          onCerrar={() => setHoja(null)}
        >
          {sesionesDe(hoja.dia).length > 0 && (
            <ul className={styles.listaDia}>
              {sesionesDe(hoja.dia).map((s) => (
                <li key={s._id}>
                  <button type="button" className={styles.sesionDia} onClick={() => navigate(`/history/${s._id}`)}>
                    <span className={styles.sesionDiaTexto}>
                      <span className={styles.sesionDiaNombre}>
                        <span className={styles.sesionDiaNombreTexto}>{s.nombre}</span>
                        {s.tienePR && <MarcaPR />}
                      </span>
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
          )}
          <SeccionPlan
            key={hoja.dia}
            dia={hoja.dia}
            hoy={claveHoy}
            planes={planesDe(hoja.dia)}
            sesiones={sesionesDe(hoja.dia)}
            ocupado={ocupado}
            onEmpezar={(plan) => {
              setHoja(null);
              onEmpezar(plan);
            }}
            onMover={empezarMover}
            onQuitar={quitar}
            onPlanificado={() => {
              setHoja(null);
              onCambio();
            }}
          />
          {errorAccion && <p className={styles.error}>{errorAccion}</p>}
        </Hoja>
      )}
      {hoja?.mover && (
        <Hoja
          titulo={`Mover ${hoja.mover.nombre}`}
          subtitulo={`Estaba el ${diaConSemana(hoja.mover.fecha)}${estadoPlan(hoja.mover, sesionesDe(hoja.mover.fecha), claveHoy) === "nohecho" ? " · No hecho" : ""}`}
          onCerrar={() => setHoja({ dia: hoja.dia })}
        >
          <ElegirDia hoy={claveHoy} desde={hoja.mover.fecha} elegido={hoja.elegido} onElegir={(dia) => setHoja({ ...hoja, elegido: dia })} />
          <p className={styles.notaMover}>Solo hoy o más adelante. El día que dejas queda libre.</p>
          {errorAccion && <p className={styles.error}>{errorAccion}</p>}
          <Button onClick={() => moverPlan(hoja.mover, hoja.elegido)} disabled={!hoja.elegido || ocupado} fullWidth>
            {hoja.elegido ? `Mover al ${diaConSemana(hoja.elegido)}` : "Elige un día"}
          </Button>
        </Hoja>
      )}
    </section>
  );
}
