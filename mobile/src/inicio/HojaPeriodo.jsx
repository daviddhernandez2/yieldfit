import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { api } from '@/api/sesion.js';
import Boton from '@/componentes/Boton.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Hoja from '@/componentes/Hoja.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
// { anio, mes } de un día 'AAAA-MM-DD' (mes: 0 = enero), y su orden para comparar meses.
const mesDe = (dia) => ({ anio: Number(dia.slice(0, 4)), mes: Number(dia.slice(5, 7)) - 1 });
const ordenMes = ({ anio, mes }) => anio * 12 + mes;
const moverMes = ({ anio, mes }, paso) => mesDe(new Date(Date.UTC(anio, mes + paso, 1)).toISOString());
const nombreMes = ({ anio, mes }) => {
  const nombre = new Date(anio, mes, 1).toLocaleDateString('es-ES', { month: 'long' });
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${anio}`;
};
// Un día dentro de [min, max].
const acotar = (dia, { min, max }) => (dia && dia < min ? min : dia && dia > max ? max : dia);
// Alto fijo del mes y de la vista del año: la barra (48) + 8 + los días de la semana (20) + 6 filas
// de 40 con 2 entre las 7 filas. La hoja no cambia de alto al cambiar de mes ni al abrir el año.
const ALTO_CUERPO = 48 + 8 + 20 + 6 * 40 + 6 * 2;

// La hoja de Personalizado en la app (bloque 20, tarjeta Intervalos), como HojaPeriodo en la web:
// Desde y Hasta arriba, el mes con el rango marcado, el resumen y Cancelar / Aplicar. La lógica (qué
// día va a qué caja, los límites, el resumen) es la de compartido/periodos.js.
//   - Mandan las cajas (David): el día tocado va a la caja activa; tras elegir Desde, la activa pasa
//     sola a Hasta (al probarlo en el iPhone, el segundo toque se esperaba en Hasta).
//   - Alto fijo: el mes ocupa siempre 6 filas y la vista del año, el mismo alto.
//   - Ni días futuros ni anteriores a la primera sesión (se pide al abrir).
//   - semanas (Volumen): tocar un día elige su semana entera, sin la de hoy y como mucho 52.
// Props: visible, inicial ({ desde, hasta } del periodo que se ve), semanas, onAplicar({ desde,
// hasta }) y onCerrar. El contenido se monta al abrirse, así que abre siempre con `inicial`.
export default function HojaPeriodo({ visible, ...resto }) {
  return (
    <Hoja visible={visible} titulo="Periodo personalizado" subtitulo={resto.semanas ? AVISO_SEMANAS : undefined} onCerrar={resto.onCerrar}>
      {visible ? <Contenido {...resto} /> : null}
    </Hoja>
  );
}

function Contenido({ inicial, semanas = false, onAplicar, onCerrar }) {
  const hoy = hoyLocal();
  // undefined mientras llega; null si aún no hay sesiones.
  const [primerDia, setPrimerDia] = useState(undefined);
  const [dias, setDias] = useState(inicial);
  const [activa, setActiva] = useState('desde');
  // Abre en el mes de Hasta: lo normal es mirar hasta hace poco.
  const [mes, setMes] = useState(mesDe(inicial.hasta ?? hoy));
  const [vistaAnio, setVistaAnio] = useState(false);

  useEffect(() => {
    let montado = true;
    (async () => {
      try {
        const r = await api.pedir('/estadisticas/primera');
        const datos = await r.json().catch(() => null);
        if (montado) setPrimerDia(r.ok && datos?.primera ? hoyLocal(new Date(datos.primera)) : null);
      } catch {
        if (montado) setPrimerDia(null);
      }
    })();
    return () => {
      montado = false;
    };
  }, []);

  const limites = limitesHoja({ hoy, primerDia: primerDia ?? null, semanas });
  // Las fechas con que se abre pueden quedar fuera: se acotan. Sin Desde (Total), la primera sesión.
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
    const texto = textoCaja(marcados[clave], semanas);
    const activo = activa === clave;
    return (
      <Pressable
        onPress={() => setActiva(clave)}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}: ${texto ?? 'sin elegir'}`}
        accessibilityState={{ selected: activo }}
        style={[estilos.caja, activo && estilos.cajaActiva]}
      >
        <Text style={estilos.cajaTitulo}>{titulo}</Text>
        <Text style={[estilos.cajaTexto, !texto && estilos.vacio]} numberOfLines={1}>{texto ?? 'Elige'}</Text>
      </Pressable>
    );
  };

  const celdas = celdasDelMes(mes.anio, mes.mes);
  const filas = Array.from({ length: 6 }, (_, f) => celdas.slice(f * 7, f * 7 + 7));

  return (
    <View>
      <View style={estilos.cajas}>
        {caja('desde', 'Desde')}
        {caja('hasta', 'Hasta')}
      </View>

      <View style={estilos.cuerpo}>
        {vistaAnio ? (
          <>
            <View style={estilos.nav}>
              <BotonIcono icono="atras" etiqueta="Año anterior" onPress={() => setMes((m) => ({ ...m, anio: m.anio - 1 }))} desactivado={mes.anio <= mesMin.anio} />
              <Pressable onPress={() => setVistaAnio(false)} accessibilityRole="button" accessibilityLabel={`${mes.anio}. Volver al mes`} style={({ pressed }) => [estilos.titulo, pressed && estilos.pulsado]}>
                <Text style={estilos.textoTitulo}>{mes.anio}</Text>
              </Pressable>
              <BotonIcono icono="adelante" etiqueta="Año siguiente" onPress={() => setMes((m) => ({ ...m, anio: m.anio + 1 }))} desactivado={mes.anio >= mesMax.anio} />
            </View>
            <View style={estilos.meses}>
              {MESES_CORTOS.map((nombre, i) => {
                const este = { anio: mes.anio, mes: i };
                const fuera = ordenMes(este) < ordenMes(mesMin) || ordenMes(este) > ordenMes(mesMax);
                const elegido = i === mes.mes;
                return (
                  <Pressable
                    key={nombre}
                    disabled={fuera}
                    onPress={() => {
                      setMes(este);
                      setVistaAnio(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: fuera, selected: elegido }}
                    style={[estilos.mesBoton, elegido && estilos.mesElegido, fuera && estilos.fuera]}
                  >
                    <Text style={[estilos.textoMes, elegido && estilos.textoMesElegido]}>{nombre}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <View style={estilos.nav}>
              <BotonIcono icono="atras" etiqueta="Mes anterior" onPress={() => setMes((m) => moverMes(m, -1))} desactivado={ordenMes(mes) <= ordenMes(mesMin)} />
              <Pressable onPress={() => setVistaAnio(true)} accessibilityRole="button" accessibilityLabel={`${nombreMes(mes)}. Elegir mes y año`} style={({ pressed }) => [estilos.titulo, pressed && estilos.pulsado]}>
                <Text style={estilos.textoTitulo}>{nombreMes(mes)} ▾</Text>
              </Pressable>
              <BotonIcono icono="adelante" etiqueta="Mes siguiente" onPress={() => setMes((m) => moverMes(m, 1))} desactivado={ordenMes(mes) >= ordenMes(mesMax)} />
            </View>
            <View style={estilos.fila}>
              {DIAS_SEMANA.map((d) => (
                <Text key={d} style={estilos.diaSemana} accessibilityElementsHidden importantForAccessibility="no">{d}</Text>
              ))}
            </View>
            {filas.map((fila, f) => (
              <View key={f} style={[estilos.fila, estilos.filaDias]}>
                {fila.map((dia, i) => {
                  if (!dia) return <View key={`h-${i}`} style={estilos.celda} />;
                  const fuera = dia < limites.min || dia > limites.max;
                  const enBanda = Boolean(marcados.desde && marcados.hasta && dia >= marcados.desde && dia <= marcados.hasta);
                  // La franja se corta en los extremos y, en semanas, al empezar y acabar cada fila.
                  const ini = enBanda && (dia === marcados.desde || (semanas && i === 0));
                  const fin = enBanda && (dia === marcados.hasta || (semanas && i === 6));
                  const extremo = dia === marcados.desde || dia === marcados.hasta;
                  return (
                    <Pressable
                      key={dia}
                      disabled={fuera}
                      onPress={() => tocar(dia)}
                      accessibilityRole="button"
                      accessibilityLabel={`${fechaLarga(dia)} de ${dia.slice(0, 4)}`}
                      accessibilityState={{ disabled: fuera, selected: extremo }}
                      style={estilos.celda}
                    >
                      {({ pressed }) => (
                        <>
                          {enBanda && !(ini && fin) ? <View style={[estilos.banda, ini && estilos.bandaIni, fin && estilos.bandaFin]} /> : null}
                          {/* Al pulsar, el círculo se ilumina: se ve que el toque ha llegado. */}
                          <View style={[estilos.circulo, pressed && estilos.pulsado, dia === hoy && estilos.hoy, extremo && estilos.extremo]}>
                            <Text style={[estilos.numero, fuera && estilos.fuera]}>{Number(dia.slice(8, 10))}</Text>
                          </View>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </>
        )}
      </View>

      <Text style={[estilos.resumen, resumen.aviso && estilos.aviso]} numberOfLines={2} accessibilityLiveRegion="polite">
        {resumen.negrita ? <Text style={estilos.negrita}>{resumen.negrita}</Text> : null}
        {resumen.resto}
      </Text>

      <View style={estilos.botones}>
        <View style={estilos.boton}>
          <Boton texto="Cancelar" variante="outline" anchoCompleto onPress={onCerrar} />
        </View>
        <View style={estilos.boton}>
          <Boton texto="Aplicar" anchoCompleto desactivado={!resumen.valido} onPress={() => onAplicar(marcados)} />
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cajas: { flexDirection: 'row', gap: tokens.espacio.sm },
  caja: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    justifyContent: 'center',
    paddingVertical: tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.md,
    backgroundColor: tokens.color.surface3,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
  },
  // La caja activa: la que recibe el día que se toque (David).
  cajaActiva: { borderWidth: 2, borderColor: tokens.color.accent },
  cajaTitulo: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  cajaTexto: { ...fuente(tokens.peso.medium), marginTop: 2, fontSize: tokens.letra.sm, color: tokens.color.text },
  vacio: { ...fuente(), color: tokens.color.textMuted },
  cuerpo: { height: ALTO_CUERPO, marginTop: tokens.espacio.md, overflow: 'hidden' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, marginBottom: tokens.espacio.sm },
  titulo: { minHeight: 36, justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.pill },
  pulsado: { backgroundColor: tokens.color.accentSoft },
  textoTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  fila: { flexDirection: 'row' },
  filaDias: { height: 40, marginTop: 2 },
  diaSemana: { ...fuente(tokens.peso.medium), flex: 1, height: 20, textAlign: 'center', fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  celda: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // La franja del rango, de borde a borde de la celda; en los extremos, desde la mitad.
  banda: { position: 'absolute', top: 2, bottom: 2, left: 0, right: 0, backgroundColor: tokens.color.accentSoft },
  bandaIni: { left: '50%' },
  bandaFin: { right: '50%' },
  circulo: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill },
  hoy: { borderWidth: 1, borderColor: tokens.color.accent },
  extremo: { backgroundColor: tokens.color.accentMedium, borderWidth: 1, borderColor: tokens.color.accent },
  numero: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.text },
  fuera: { opacity: 0.35 },
  meses: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  mesBoton: {
    width: '22%',
    flexGrow: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.sm,
  },
  mesElegido: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accent },
  textoMes: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  textoMesElegido: { color: tokens.color.accent },
  // El resumen reserva dos líneas aunque tenga una.
  resumen: { ...fuente(), height: 40, marginTop: tokens.espacio.sm, fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.textMuted },
  negrita: { ...fuente(tokens.peso.medium), color: tokens.color.text },
  aviso: { color: tokens.color.text },
  botones: { flexDirection: 'row', gap: tokens.espacio.sm, marginTop: tokens.espacio.md },
  boton: { flex: 1 },
});
