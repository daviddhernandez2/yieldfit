import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { claveDia, inicioDeMeses, moverMes, nivelDeDia, nombreDelMes, rangoDelAnio, rejillaDelAnio, rejillaDelMes } from '@compartido/calendario.js';
import { formatDuracion, formatHora } from '@compartido/formato.js';
import { contar } from '@compartido/sesionActiva.js';
import { diaConSemana, estadoDia, estadoPlan, fechaLarga, rangoPlanesDelAnio } from '@compartido/planificador.js';
import Boton from '@/componentes/Boton.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Hoja from '@/componentes/Hoja.jsx';
import ElegirDia from '@/historial/ElegirDia.jsx';
import SeccionPlan from '@/historial/SeccionPlan.jsx';
import { cambiarPlanificado, listarPlanificados, quitarPlanificado } from '@/api/planificados.js';
import Chip from '@/componentes/Chip.jsx';
import Icono from '@/componentes/Icono.jsx';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import { api } from '@/api/sesion.js';
import { tokens, fuente } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Calendario de días entrenados (bloque 12c): el de la web (client/src/components/Calendario) en su
// forma estrecha, la del móvil, arriba del Historial. Las cuentas (rejillas, semanas, niveles) son
// las mismas: compartido/calendario.js.
//   - Vista de mes: lunes a domingo, siempre 6 filas (la tarjeta no cambia de alto). Día entrenado:
//     círculo verde (una sesión, suave; dos o más, medio con borde); hoy, con anillo verde; récord,
//     la marca PR en la esquina.
//   - Vista de año: el mapa tipo GitHub, una columna por semana, que se desplaza en horizontal y
//     empieza al final (lo más reciente). Debajo, la leyenda Menos/Más.
//   - Tocar un día entrenado: con una sesión, abre su detalle; con varias, las lista encima.
// Los días de cada año se piden una vez (GET /api/sessions/days con la zona del móvil) y se
// guardan. `version` cambia cuando el historial o los planes cambian: se vuelven a pedir.
//
// Planificador (bloque 8c), como la web en el móvil: cada día enseña su estado (hecho en verde,
// planificado con un aro discontinuo, no hecho en gris; compartido/planificador.js → estadoDia) y
// debajo va la leyenda. Tocar un día con plan, o de hoy en adelante, abre su hoja: sus sesiones y lo
// planificado (empezar, mover, quitar) o el formulario para planificar. Mover cambia la hoja por un
// mes para elegir el nuevo día.
// Props: version, onCambio() (tras planificar, mover o quitar), onEmpezar(plan) y pedido ({ dia, n }:
// abrir un día desde Próximos; n cambia en cada petición).
const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const CASILLA = 11; // casilla del mapa anual, como --casilla en la web
const HUECO_CASILLA = 3;
const CELDA_MES_MAX = 44; // --celda-mes: tamaño máximo de un día en la vista de mes

// "noviembre de 2026" → "Noviembre de 2026" (en la web, ::first-letter).
const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

export default function Calendario({ version = 0, onCambio = () => {}, onEmpezar = () => {}, pedido = null }) {
  const hoy = new Date();
  const claveHoy = claveDia(hoy);
  const [vista, setVista] = useState('mes'); // 'mes' | 'anio'
  const [mes, setMes] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [porAnio, setPorAnio] = useState({});
  const [error, setError] = useState('');
  const [diaAbierto, setDiaAbierto] = useState(null);
  const [anchoRejilla, setAnchoRejilla] = useState(0);
  const mapaRef = useRef(null);
  // Planes por año, con la versión con la que se pidieron: si cambia, se olvidan.
  const [planes, setPlanes] = useState({ version, porAnio: {} });
  // La hoja abierta: { dia } o, moviendo un plan, { dia, mover: plan, elegido }.
  const [hoja, setHoja] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');

  // Si cambia el historial, se olvidan los años ya pedidos.
  useEffect(() => {
    if (version > 1) setPorAnio({});
  }, [version]);

  const dias = porAnio[mes.anio];
  useEffect(() => {
    if (porAnio[mes.anio]) return undefined;
    let montado = true;
    setError('');
    (async () => {
      try {
        const { desde, hasta } = rangoDelAnio(mes.anio);
        const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
        const r = await api.pedir(`/sessions/days?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}&zona=${encodeURIComponent(zona)}`);
        if (!r.ok) throw new Error();
        const { dias: lista } = await r.json();
        if (montado) setPorAnio((actual) => ({ ...actual, [mes.anio]: Object.fromEntries(lista.map((d) => [d.dia, d.sesiones])) }));
      } catch {
        if (montado) setError('No se han podido cargar los días entrenados.');
      }
    })();
    return () => {
      montado = false;
    };
  }, [mes.anio, porAnio]);

  // Los planes del año que se ve (bloque 8c). Si cambia la versión, se vuelven a pedir.
  const planesPorAnio = planes.version === version ? planes.porAnio : {};
  const faltanPlanes = !planesPorAnio[mes.anio];
  useEffect(() => {
    if (!faltanPlanes) return undefined;
    let montado = true;
    listarPlanificados(rangoPlanesDelAnio(mes.anio))
      .then(({ planificados }) => {
        if (!montado) return;
        const mapa = {};
        for (const plan of planificados) (mapa[plan.fecha] ??= []).push(plan);
        setPlanes((actual) => ({ version, porAnio: { ...(actual.version === version ? actual.porAnio : {}), [mes.anio]: mapa } }));
      })
      .catch(() => montado && setError('No se han podido cargar los entrenamientos planificados.'));
    return () => {
      montado = false;
    };
  }, [faltanPlanes, mes.anio, version]);

  const planesDe = (dia) => planesPorAnio[Number(dia.slice(0, 4))]?.[dia] ?? [];
  const sesionesDe = (dia) => porAnio[Number(dia.slice(0, 4))]?.[dia] ?? [];

  // Abrir un día desde Próximos: su mes y su hoja.
  useEffect(() => {
    if (!pedido) return;
    const [anio, mesDelDia] = pedido.dia.split('-').map(Number);
    setVista('mes');
    setMes({ anio, mes: mesDelDia - 1 });
    setHoja({ dia: pedido.dia });
    // Solo cuando llega otra petición (n).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido?.n]);

  // Acciones sobre un plan. Después, onCambio: la pantalla sube la versión y todo se vuelve a pedir.
  const accion = async (hacer, alTerminar) => {
    setErrorAccion('');
    setOcupado(true);
    try {
      await hacer();
      alTerminar?.();
      onCambio();
    } catch (e) {
      setErrorAccion(e.message || 'No se ha podido guardar el cambio.');
    } finally {
      setOcupado(false);
    }
  };
  const quitar = (plan) => accion(() => quitarPlanificado(plan._id));
  const moverPlan = (plan, dia) =>
    accion(
      () => cambiarPlanificado(plan._id, { fecha: dia }),
      () => {
        const [anio, mesDelDia] = dia.split('-').map(Number);
        setMes({ anio, mes: mesDelDia - 1 });
        setHoja({ dia });
      }
    );

  const prefijo = vista === 'mes' ? `${mes.anio}-${String(mes.mes + 1).padStart(2, '0')}` : `${mes.anio}`;
  const total = dias
    ? Object.entries(dias)
        .filter(([dia]) => dia.startsWith(prefijo))
        .reduce((n, [, sesiones]) => n + sesiones.length, 0)
    : null;
  // Lo planificado del mes que se ve que aún está por hacer (para la cabecera).
  const planificados = Object.entries(planesPorAnio[mes.anio] ?? {})
    .filter(([dia]) => dia.startsWith(prefijo) && dia >= claveHoy)
    .reduce((n, [dia, lista]) => n + lista.filter((p) => estadoPlan(p, sesionesDe(dia), claveHoy) === 'planificado').length, 0);

  const mover = (paso) => {
    setMes((actual) => (vista === 'mes' ? moverMes(actual, paso) : { ...actual, anio: actual.anio + paso }));
    setDiaAbierto(null);
  };
  const cambiarVista = (nueva) => {
    setVista(nueva);
    setDiaAbierto(null);
  };
  const tocarDia = (dia) => {
    // Un día con plan, o de hoy en adelante (en la vista de mes): su hoja.
    if (vista === 'mes' && (planesDe(dia).length > 0 || dia >= claveHoy)) {
      setDiaAbierto(null);
      setErrorAccion('');
      setHoja({ dia });
      return;
    }
    const sesiones = dias?.[dia] ?? [];
    if (sesiones.length === 1) router.push(`/historial/${sesiones[0]._id}`);
    else if (sesiones.length > 1) setDiaAbierto((actual) => (actual === dia ? null : dia));
  };

  // Vista de mes: siempre 6 filas. Las celdas llenan el ancho, hasta 44 px.
  const semanas = rejillaDelMes(mes.anio, mes.mes);
  while (semanas.length < 6) semanas.push(Array(7).fill(null));
  const celda = anchoRejilla ? Math.min((anchoRejilla - 6 * tokens.espacio.sm) / 7, CELDA_MES_MAX) : 0;
  const anchoMes = celda ? 7 * celda + 6 * tokens.espacio.sm : undefined;

  const semanasAnio = rejillaDelAnio(mes.anio);
  useEffect(() => {
    // Como en la web: el mapa no cabe en el móvil y empieza por lo más reciente.
    if (vista === 'anio' && dias) requestAnimationFrame(() => mapaRef.current?.scrollToEnd({ animated: false }));
  }, [vista, dias]);

  const diaMes = (c, i) => {
    if (!c) return <View key={`hueco-${i}`} style={{ width: celda, height: celda }} />;
    const sesiones = dias?.[c.dia];
    const nivel = nivelDeDia(sesiones?.length ?? 0);
    const esHoy = c.dia === claveHoy;
    const conPR = sesiones?.some((s) => s.tienePR);
    const planesDia = planesDe(c.dia);
    const estado = estadoDia(sesiones, planesDia, claveHoy);
    const tocable = Boolean(sesiones) || planesDia.length > 0 || c.dia >= claveHoy;
    const contenido = (
      <>
        <View
          style={[
            estilos.circulo,
            nivel === 1 && estilos.nivel1,
            nivel === 2 && estilos.nivel2,
            estado === 'planificado' && estilos.planificado,
            estado === 'nohecho' && estilos.noHecho,
            esHoy && estilos.hoy,
            c.dia === diaAbierto && estilos.abierto,
          ]}
        >
          <Text style={[estilos.numero, nivel > 0 && estilos.numeroEntrenado, estado === 'planificado' && estilos.numeroPlan, esHoy && estilos.numeroHoy]}>{c.numero}</Text>
        </View>
        {conPR ? (
          <View style={estilos.marcaDia} pointerEvents="none">
            <View style={estilos.marcaFondo}>
              <MarcaPR tamano="xs" />
            </View>
          </View>
        ) : null}
      </>
    );
    // Lo que lee un lector de pantalla: el día, sus sesiones y lo planificado con su estado.
    const textoPlanes = planesDia
      .filter((p) => estadoPlan(p, sesiones, claveHoy) !== 'hecho')
      .map((p) => `${p.nombre} ${estadoPlan(p, sesiones, claveHoy) === 'nohecho' ? 'no hecho' : 'planificado'}`);
    const textoDia = [...(sesiones ?? []).map((s) => s.nombre), ...textoPlanes].join(', ');
    return tocable ? (
      <Pressable
        key={c.dia}
        onPress={() => tocarDia(c.dia)}
        style={[estilos.dia, { width: celda, height: celda }]}
        accessibilityRole="button"
        accessibilityLabel={`${fechaLarga(c.dia)}${textoDia ? `: ${textoDia}` : ''}${conPR ? ' · con récord' : ''}`}
      >
        {contenido}
      </Pressable>
    ) : (
      <View key={c.dia} style={[estilos.dia, { width: celda, height: celda }]}>
        {contenido}
      </View>
    );
  };

  const casilla = (c, clave) => {
    if (!c) return <View key={clave} style={estilos.huecoCasilla} />;
    const sesiones = dias?.[c.dia];
    const nivel = nivelDeDia(sesiones?.length ?? 0);
    const estilo = [estilos.casilla, nivel === 1 && estilos.casillaNivel1, nivel === 2 && estilos.casillaNivel2, c.dia === claveHoy && estilos.casillaHoy, c.dia === diaAbierto && estilos.casillaAbierta];
    return sesiones ? (
      <Pressable key={clave} onPress={() => tocarDia(c.dia)} hitSlop={2} style={estilo} accessibilityRole="button" accessibilityLabel={`${c.dia}: ${sesiones.map((s) => s.nombre).join(', ')}`} />
    ) : (
      <View key={clave} style={estilo} />
    );
  };

  // Título de la hoja: "Hoy" o la fecha si el día tiene algo; "Planificar" si está libre.
  const titulosDia = (dia) => {
    const tieneAlgo = planesDe(dia).length > 0 || sesionesDe(dia).length > 0;
    if (tieneAlgo) return dia === claveHoy ? { titulo: 'Hoy', subtitulo: fechaLarga(dia) } : { titulo: fechaLarga(dia) };
    return { titulo: 'Planificar', subtitulo: fechaLarga(dia) };
  };

  // Las sesiones de un día, en la hoja o encima del mes: nombre, récord, hora y duración.
  const listaSesiones = (sesiones, alAbrir) =>
    sesiones.map((s, i, lista) => (
      <Pressable
        key={s._id}
        onPress={() => {
          alAbrir?.();
          router.push(`/historial/${s._id}`);
        }}
        accessibilityRole="button"
        style={[estilos.sesionDia, i < lista.length - 1 && estilos.sesionDiaBorde]}
      >
        <View style={estilos.sesionDiaTexto}>
          <View style={estilos.sesionDiaNombre}>
            <Text style={estilos.sesionNombre} numberOfLines={1}>{s.nombre}</Text>
            {s.tienePR ? <MarcaPR /> : null}
          </View>
          {s.fecha ? (
            <Text style={estilos.sesionDato}>
              {formatHora(s.fecha)}
              {s.duracionSegundos !== undefined ? ` · ${formatDuracion(s.duracionSegundos)}` : ''}
            </Text>
          ) : null}
        </View>
        <Icono nombre="adelante" tam={18} />
      </Pressable>
    ));

  return (
    <View style={estilos.calendario}>
      <ContornoCristal radio={tokens.radio.lg} />
      {/* Cabecera: título y dato a la izquierda, Mes / Año a la derecha (como las tarjetas del Dashboard). */}
      <View style={estilos.cabecera}>
        <View>
          <Text style={estilos.titulo} accessibilityRole="header">Calendario</Text>
          <Text style={estilos.resumen}>
            {total === null ? '…' : contar(total, 'sesión', 'sesiones')}
            {vista === 'mes' && planificados > 0 ? ` · ${contar(planificados, 'planificado', 'planificados')}` : ''}
          </Text>
        </View>
        <View style={estilos.selector} accessibilityLabel="Vista del calendario">
          <Chip texto="Mes" seleccionado={vista === 'mes'} onPress={() => cambiarVista('mes')} />
          <Chip texto="Año" seleccionado={vista === 'anio'} onPress={() => cambiarVista('anio')} />
        </View>
      </View>

      {/* ‹ periodo ›: en la vista de mes, del ancho de la rejilla. */}
      <View style={[estilos.navegacion, vista === 'mes' && anchoMes && { width: anchoMes, alignSelf: 'center' }]}>
        <BotonIcono icono="atras" etiqueta={vista === 'mes' ? 'Mes anterior' : 'Año anterior'} onPress={() => mover(-1)} />
        <Text style={estilos.periodo}>{vista === 'mes' ? conMayuscula(nombreDelMes(mes.anio, mes.mes)) : mes.anio}</Text>
        <BotonIcono icono="adelante" etiqueta={vista === 'mes' ? 'Mes siguiente' : 'Año siguiente'} onPress={() => mover(1)} />
      </View>

      {error ? <Text style={estilos.error}>{error}</Text> : null}

      {/* Las dos vistas en el mismo hueco: el mes (la más alta, con 6 filas) marca el alto siempre,
          aunque no se vea, y el año va encima, centrado en vertical. Así la tarjeta no salta. */}
      <View onLayout={(e) => setAnchoRejilla(e.nativeEvent.layout.width)}>
        <View style={[estilos.rejillaMes, { width: anchoMes, alignSelf: 'center' }, vista !== 'mes' && estilos.invisible]} pointerEvents={vista === 'mes' ? 'auto' : 'none'} importantForAccessibility={vista === 'mes' ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={vista !== 'mes'}>
          <View style={estilos.filaMes}>
            {DIAS_SEMANA.map((d) => (
              <Text key={d} style={[estilos.diaSemana, { width: celda }]} accessibilityElementsHidden>{d}</Text>
            ))}
          </View>
          {celda
            ? semanas.map((semana, s) => (
                <View key={s} style={estilos.filaMes}>
                  {semana.map((c, d) => diaMes(c, `${s}-${d}`))}
                </View>
              ))
            : null}
        </View>

        <View style={[estilos.vistaAnio, vista !== 'anio' && estilos.invisible]} pointerEvents={vista === 'anio' ? 'auto' : 'none'} accessibilityElementsHidden={vista !== 'anio'} importantForAccessibility={vista === 'anio' ? 'auto' : 'no-hide-descendants'}>
          <ScrollView ref={mapaRef} horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Nombres de los meses encima de la columna en la que empieza cada uno. */}
              <View style={estilos.meses}>
                {inicioDeMeses(semanasAnio).map(({ mes: m, columna }) => (
                  <Text key={m} style={[estilos.mesCorto, { left: columna * (CASILLA + HUECO_CASILLA) }]}>{MESES_CORTOS[m]}</Text>
                ))}
              </View>
              <View style={estilos.semanas}>
                {semanasAnio.map((semana, s) => (
                  <View key={s} style={estilos.semana}>
                    {semana.map((c, d) => casilla(c, `${s}-${d}`))}
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
          <View style={estilos.leyenda} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text style={[estilos.leyendaTexto, { marginRight: tokens.espacio.xs }]}>Menos</Text>
            <View style={estilos.casilla} />
            <View style={[estilos.casilla, estilos.casillaNivel1]} />
            <View style={[estilos.casilla, estilos.casillaNivel2]} />
            <Text style={[estilos.leyendaTexto, { marginLeft: tokens.espacio.xs }]}>Más</Text>
          </View>
        </View>

        {/* Día con varias sesiones: la lista aparece encima del calendario, sin cambiar su tamaño. */}
        {diaAbierto && dias?.[diaAbierto] ? (
          <View style={estilos.capaDia}>
            <View style={estilos.capaCabecera}>
              <Text style={estilos.capaFecha}>{diaAbierto.split('-').reverse().join('/')}</Text>
              <BotonIcono variante="sinFondo" icono="cerrar" etiqueta="Cerrar" onPress={() => setDiaAbierto(null)} />
            </View>
            {listaSesiones(dias[diaAbierto])}
          </View>
        ) : null}
      </View>

      {/* Los tres estados del mes (bloque 8c). En la vista de año solo se ve lo hecho. */}
      {vista === 'mes' ? (
        <View style={estilos.leyendaMes} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={estilos.leyendaItem}><View style={[estilos.muestra, estilos.muestraHecho]} /><Text style={estilos.leyendaTexto}>Hecho</Text></View>
          <View style={estilos.leyendaItem}><View style={[estilos.muestra, estilos.muestraPlan]} /><Text style={estilos.leyendaTexto}>Planificado</Text></View>
          <View style={estilos.leyendaItem}><View style={[estilos.muestra, estilos.muestraNoHecho]} /><Text style={estilos.leyendaTexto}>No hecho</Text></View>
        </View>
      ) : null}

      {hoja && !hoja.mover ? (
        <Hoja visible {...titulosDia(hoja.dia)} onCerrar={() => setHoja(null)}>
          {sesionesDe(hoja.dia).length > 0 ? listaSesiones(sesionesDe(hoja.dia), () => setHoja(null)) : null}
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
            onMover={(plan) => {
              setErrorAccion('');
              setHoja({ dia: plan.fecha, mover: plan, elegido: null });
            }}
            onQuitar={quitar}
            onPlanificado={() => {
              setHoja(null);
              onCambio();
            }}
          />
          {errorAccion ? <Text style={estilos.error} accessibilityRole="alert">{errorAccion}</Text> : null}
        </Hoja>
      ) : null}
      {hoja?.mover ? (
        <Hoja
          visible
          titulo={`Mover ${hoja.mover.nombre}`}
          subtitulo={`Estaba el ${diaConSemana(hoja.mover.fecha)}${estadoPlan(hoja.mover, sesionesDe(hoja.mover.fecha), claveHoy) === 'nohecho' ? ' · No hecho' : ''}`}
          onCerrar={() => setHoja({ dia: hoja.dia })}
        >
          <ElegirDia hoy={claveHoy} desde={hoja.mover.fecha} elegido={hoja.elegido} onElegir={(dia) => setHoja({ ...hoja, elegido: dia })} />
          <Text style={estilos.notaMover}>Solo hoy o más adelante. El día que dejas queda libre.</Text>
          {errorAccion ? <Text style={estilos.error} accessibilityRole="alert">{errorAccion}</Text> : null}
          <Boton
            texto={hoja.elegido ? `Mover al ${diaConSemana(hoja.elegido)}` : 'Elige un día'}
            onPress={() => moverPlan(hoja.mover, hoja.elegido)}
            desactivado={!hoja.elegido || ocupado}
            anchoCompleto
          />
        </Hoja>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  calendario: { gap: tokens.espacio.lg, padding: tokens.espacio.lg, borderRadius: tokens.radio.lg, ...estiloCristal() },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', rowGap: tokens.espacio.sm, columnGap: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.text },
  resumen: { ...fuente(), marginTop: tokens.espacio.xs, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  selector: { flexDirection: 'row', gap: tokens.espacio.sm },
  navegacion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.md },
  periodo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  invisible: { opacity: 0 },
  rejillaMes: { gap: tokens.espacio.sm },
  filaMes: { flexDirection: 'row', gap: tokens.espacio.sm },
  diaSemana: { ...fuente(tokens.peso.medium), textAlign: 'center', fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  dia: { alignItems: 'center', justifyContent: 'center' },
  // El círculo es un 80 % de la celda: todos quedan a la misma distancia.
  circulo: { width: '80%', height: '80%', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', borderRadius: tokens.radio.pill },
  nivel1: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accentMedium },
  nivel2: { backgroundColor: tokens.color.accentMedium, borderColor: tokens.color.borderAccent },
  // Planificado (8c): aro discontinuo neutro; no hecho: gris de nivel 3. Hoy con plan: el aro verde.
  planificado: { borderStyle: 'dashed', borderColor: tokens.color.textMuted },
  noHecho: { backgroundColor: tokens.color.surface3 },
  hoy: { borderColor: tokens.color.accent },
  abierto: { borderWidth: 2, borderColor: tokens.color.text },
  numero: { ...fuente(), fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  numeroEntrenado: { ...fuente(tokens.peso.bold), color: tokens.color.accent },
  numeroPlan: { color: tokens.color.text },
  numeroHoy: { color: tokens.color.accent },
  // La marca PR en la esquina de arriba, por encima del círculo, sobre un fondo opaco (surface-1)
  // para que su verde translúcido no se mezcle con el del día.
  marcaDia: { position: 'absolute', top: -5, right: 0 },
  marcaFondo: { backgroundColor: tokens.color.surface1, borderRadius: tokens.radio.pill },
  vistaAnio: { ...StyleSheet.absoluteFill, gap: tokens.espacio.md, justifyContent: 'center' },
  meses: { height: 18, marginBottom: tokens.espacio.sm },
  mesCorto: { ...fuente(), position: 'absolute', top: 0, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  semanas: { flexDirection: 'row', gap: HUECO_CASILLA },
  semana: { gap: HUECO_CASILLA },
  casilla: { width: CASILLA, height: CASILLA, borderRadius: tokens.radio.xs, backgroundColor: tokens.color.border },
  huecoCasilla: { width: CASILLA, height: CASILLA },
  casillaNivel1: { backgroundColor: tokens.color.accentMedium },
  casillaNivel2: { backgroundColor: tokens.color.accent },
  casillaHoy: { borderWidth: 1, borderColor: tokens.color.accent },
  casillaAbierta: { borderWidth: 2, borderColor: tokens.color.text },
  leyenda: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: HUECO_CASILLA },
  leyendaTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  capaDia: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: tokens.espacio.md, backgroundColor: tokens.color.surface2, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radio.md },
  capaCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  capaFecha: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  sesionDia: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: tokens.espacio.md },
  sesionDiaBorde: { borderBottomWidth: 1, borderBottomColor: tokens.color.border },
  sesionDiaTexto: { flex: 1, minWidth: 0, gap: 2 },
  sesionDiaNombre: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  sesionNombre: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.base, color: tokens.color.text },
  sesionDato: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  leyendaMes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: tokens.espacio.md },
  leyendaItem: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs },
  muestra: { width: 10, height: 10, borderRadius: tokens.radio.pill },
  muestraHecho: { backgroundColor: tokens.color.accentMedium, borderWidth: 1, borderColor: tokens.color.accent },
  muestraPlan: { borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.textMuted },
  muestraNoHecho: { backgroundColor: tokens.color.surface3, borderWidth: 1, borderColor: tokens.color.borderStrong },
  notaMover: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
