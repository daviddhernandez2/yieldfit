import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as TextoSvg } from 'react-native-svg';
import { Host, DatePicker } from '@expo/ui/swift-ui';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import Segmentado from '@/componentes/Segmentado.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { api } from '@/api/sesion.js';
import { ponerUsuario, useUsuario } from '@/datos/usuario.js';
import { formatKg } from '@compartido/formato.js';
import {
  LIMITES_PESO, ayerLocal, cuandoRegistro, diaRelativo, diaSemanaRegistro, fechaRegistro, hoyLocal, mesesDeRegistros,
  pasoPeso, registroDelDia, registrosDeSemanas, tendenciaPeso, textoDia, ultimosConVariacion,
} from '@compartido/pesoCorporal.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { p } from './estilos.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Tarjeta "Peso corporal" del Perfil (bloque 13b, D4; design system, tarjeta Perfil, v3), como
// Profile/PesoCorporal.jsx en la web, con las mismas funciones de compartido/pesoCorporal.js.
//   - La cifra del último peso y, en su línea, la fecha y la tendencia de 12 semanas (en gris).
//   - Pro: gráfica de 12 semanas. Debajo, "Anteriores": sin el último, que ya es la cifra (4 en Pro,
//     2 en Lite).
//   - "Registrar" abre el registro rápido dentro de la tarjeta: el peso entre − y + (de 0,1 en 0,1)
//     que parte del último, y el día (Hoy, Ayer u Otro día, con el selector de fechas del sistema).
//   - Tocar una fila abre el mismo panel con ese día y "Quitar".
// Registrar, cambiar o quitar recalcula en el servidor el 1RM de los ejercicios que suman el peso
// corporal y la copia User.peso; aquí se actualiza la copia en memoria.
const POR_PAGINA = 20;
const SEMANAS = 12;
const PESO_INICIAL = 70; // solo el punto de partida del − y el + si aún no hay ningún registro
const DIAS = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'ayer', label: 'Ayer' },
  { value: 'otro', label: 'Otro día' },
];
// "AAAA-MM-DD" del día que marca el selector, en la zona del móvil (como el registro de la cuenta).
const aTexto = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const kgDelTexto = (texto) => Number(String(texto).replace(',', '.'));

// Flecha de variación de trazo (design system: ↗ sube, ↘ baja, en gris; nunca solo el color).
const Flecha = ({ sube, color = tokens.color.textMuted }) => (
  <Svg width={12} height={12} viewBox="0 0 12 12">
    <Path d={sube ? 'M3 9 9 3M4.5 3H9v4.5' : 'M3 3l6 6M9 4.5V9H4.5'} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Gráfica de las últimas 12 semanas (Pro), como la de la web: línea neutra con un punto por
// registro (el último, relleno y más grande), dos líneas de referencia con el máximo y el mínimo y
// los meses debajo. En gris: subir o bajar de peso no es ganar ni perder. 96 px más los meses.
const ALTO_GRAFICA = 96;
const MARGEN = { arriba: 6, derecha: 36, izquierda: 4 };
let contador = 0;

function GraficaPeso({ registros }) {
  const [ancho, setAncho] = useState(0);
  const [id] = useState(() => `peso-${(contador += 1)}`);
  const kgs = registros.map((r) => r.kg);
  const max = Math.max(...kgs);
  const min = Math.min(...kgs);
  const [techo, suelo] = [max + 0.2, min - 0.2];
  const util = ancho - MARGEN.izquierda - MARGEN.derecha;
  const x = (i) => MARGEN.izquierda + (registros.length > 1 ? (i * util) / (registros.length - 1) : util / 2);
  const y = (kg) => MARGEN.arriba + ((techo - kg) / (techo - suelo)) * (ALTO_GRAFICA - MARGEN.arriba);
  const linea = registros.map((r, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(r.kg)}`).join(' ');
  const area = `${linea} L${x(registros.length - 1)} ${ALTO_GRAFICA} L${x(0)} ${ALTO_GRAFICA} Z`;
  const etiqueta = (kg) => (
    <TextoSvg x={ancho - MARGEN.derecha + 4} y={y(kg) + 3} fontSize={10} fontFamily={fuenteMono.fontFamily} fill={tokens.color.textMuted}>{formatKg(kg)}</TextoSvg>
  );

  return (
    <View
      onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Peso de las últimas ${SEMANAS} semanas: de ${formatKg(kgs[0])} a ${formatKg(kgs.at(-1))} kg`}
    >
      <View style={estilos.grafica}>
        {ancho > 0 ? (
          <Svg width={ancho} height={ALTO_GRAFICA}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={tokens.color.chartNeutral} stopOpacity={0.16} />
                <Stop offset="1" stopColor={tokens.color.chartNeutral} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Line x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={y(max)} y2={y(max)} stroke={tokens.color.chartGrid} />
            {etiqueta(max)}
            {min !== max ? (
              <>
                <Line x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={y(min)} y2={y(min)} stroke={tokens.color.chartGrid} />
                {etiqueta(min)}
              </>
            ) : null}
            <Path d={area} fill={`url(#${id})`} />
            <Path d={linea} fill="none" stroke={tokens.color.chartNeutral} strokeWidth={1.5} strokeLinejoin="round" />
            {registros.map((r, i) => {
              const ultimo = i === registros.length - 1;
              return (
                <Circle
                  key={r._id}
                  cx={x(i)}
                  cy={y(r.kg)}
                  r={ultimo ? 4 : 2}
                  fill={ultimo ? tokens.color.text : tokens.color.surface1}
                  stroke={ultimo ? tokens.color.surface1 : tokens.color.chartNeutral}
                  strokeWidth={ultimo ? 2 : 1.5}
                />
              );
            })}
          </Svg>
        ) : null}
      </View>
      <View style={estilos.meses} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {ancho > 0 ? mesesDeRegistros(registros).map((m) => (
          <Text key={m.indice} style={[estilos.mes, { left: x(m.indice) - 20 }]}>{m.mes}</Text>
        )) : null}
      </View>
    </View>
  );
}

export default function PesoCorporal() {
  const usuario = useUsuario();
  const lite = preferenciasEfectivas(usuario?.preferencias).modo === 'lite';
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState('');
  // Panel abierto, o null: { registro (el que se cambia, o null), dia, fecha ("AAAA-MM-DD"), kg (texto) }.
  const [form, setForm] = useState(null);
  const [errorForm, setErrorForm] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [todo, setTodo] = useState(0); // cuántos del historial completo se ven (0: plegado)

  const pedirLista = async () => {
    const r = await api.pedir('/peso-corporal');
    if (!r.ok) throw new Error();
    return (await r.json()).registros;
  };

  useEffect(() => {
    pedirLista().then(setRegistros).catch(() => setError('No se ha podido cargar tu peso.'));
  }, []);

  // Tras guardar o quitar: la lista otra vez (el servidor la ordena) y la copia User.peso.
  const recargar = async () => {
    const lista = await pedirLista();
    setRegistros(lista);
    ponerUsuario({ ...usuario, peso: lista.at(-1)?.kg });
  };

  const abrir = (registro) => {
    setErrorForm('');
    if (registro) setForm({ registro, dia: null, fecha: textoDia(registro.fecha), kg: formatKg(registro.kg) });
    else setForm({ registro: null, dia: 'hoy', fecha: hoyLocal(), kg: formatKg(registros.at(-1)?.kg ?? PESO_INICIAL) });
  };

  const paso = (direccion) => setForm((f) => {
    const actual = kgDelTexto(f.kg);
    const base = Number.isFinite(actual) ? actual : registros.at(-1)?.kg ?? PESO_INICIAL;
    return { ...f, kg: formatKg(pasoPeso(base, direccion)) };
  });

  const elegirDia = (dia) => setForm((f) => ({ ...f, dia, fecha: dia === 'hoy' ? hoyLocal() : dia === 'ayer' ? ayerLocal() : f.fecha }));

  const guardar = async () => {
    const kg = kgDelTexto(form.kg);
    if (!Number.isFinite(kg) || kg < LIMITES_PESO.min || kg > LIMITES_PESO.max) {
      return setErrorForm(`Escribe un peso entre ${LIMITES_PESO.min} y ${LIMITES_PESO.max} kg.`);
    }
    setGuardando(true);
    setErrorForm('');
    try {
      const r = await api.pedir('/peso-corporal', { method: 'POST', body: JSON.stringify({ fecha: form.fecha, kg }) });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'No se ha podido guardar.');
      }
      await recargar();
      setForm(null);
    } catch (e) {
      setErrorForm(e.message || 'No se ha podido guardar.');
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async () => {
    const registro = form.registro;
    const ok = await preguntar({
      titulo: `¿Quitar el peso del ${fechaRegistro(registro.fecha)}?`,
      mensaje: 'Se recalcula el 1RM de los ejercicios que suman tu peso corporal, como dominadas y fondos.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Quitar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const r = await api.pedir(`/peso-corporal/${registro._id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'No se ha podido quitar.');
      }
      await recargar();
      setForm(null);
    } catch (e) {
      setErrorForm(e.message || 'No se ha podido quitar.');
    } finally {
      setGuardando(false);
    }
  };

  if (error) {
    return (
      <View style={p.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        <Text style={p.titulo} accessibilityRole="header">Peso corporal</Text>
        <Text style={p.ayuda}>{error}</Text>
      </View>
    );
  }
  if (!registros) return null;

  const ultimo = registros.at(-1);
  // Cuántos se ven contando la cifra; la lista quita el primero (el último registro).
  const cuantos = lite ? 3 : 5;
  const visibles = ultimosConVariacion(registros, todo > 0 ? todo + 1 : cuantos).slice(1);
  const grafica = lite ? [] : registrosDeSemanas(registros, SEMANAS);
  const tendencia = tendenciaPeso(registros, SEMANAS);
  // Al registrar uno nuevo en un día que ya tiene registro, guardar lo sustituye: se avisa.
  const existente = form && !form.registro && registroDelDia(registros, form.fecha);

  const panel = form ? (
    <View style={estilos.panel}>
      <Text style={estilos.panelTitulo} accessibilityRole="header">
        {form.registro ? `Cambiar el peso del ${fechaRegistro(form.registro.fecha)}` : 'Registrar peso'}
      </Text>
      <View style={estilos.paso}>
        <Pressable style={estilos.botonPaso} onPress={() => paso(-1)} accessibilityRole="button" accessibilityLabel="Restar 0,1 kg">
          <Text style={estilos.botonPasoTexto}>−</Text>
        </Pressable>
        <View style={estilos.valor}>
          <TextInput
            value={form.kg}
            onChangeText={(kg) => setForm((f) => ({ ...f, kg }))}
            keyboardType="decimal-pad"
            selectTextOnFocus
            accessibilityLabel="Peso en kg"
            style={estilos.valorInput}
          />
          <Text style={estilos.valorUnidad}>kg</Text>
        </View>
        <Pressable style={estilos.botonPaso} onPress={() => paso(1)} accessibilityRole="button" accessibilityLabel="Sumar 0,1 kg">
          <Text style={estilos.botonPasoTexto}>+</Text>
        </Pressable>
      </View>
      {!form.registro ? (
        <>
          <Segmentado etiqueta="Día" opciones={DIAS} valor={form.dia} onCambiar={elegirDia} anchoCompleto />
          {form.dia === 'otro' ? (
            <Host matchContents colorScheme="dark">
              <DatePicker
                selection={new Date(`${form.fecha}T12:00:00`)}
                range={{ end: new Date() }}
                displayedComponents={['date']}
                onDateChange={(d) => setForm((f) => ({ ...f, fecha: aTexto(d) }))}
              />
            </Host>
          ) : null}
          {existente ? (
            <Text style={p.ayuda}>
              Ya tienes un registro {form.dia === 'otro' ? `del ${fechaRegistro(existente.fecha)}` : `de ${form.dia === 'hoy' ? 'hoy' : 'ayer'}`} ({formatKg(existente.kg)} kg): guardar lo sustituye.
            </Text>
          ) : null}
        </>
      ) : null}
      {errorForm ? <Text style={p.error} accessibilityRole="alert">{errorForm}</Text> : null}
      <View style={estilos.panelPie}>
        {form.registro ? <BotonEliminar texto="Quitar" onPress={quitar} desactivado={guardando} /> : null}
        {/* GrupoBotones: Cancelar y Guardar a la derecha; se apilan si no caben. */}
        <View style={[p.botones, estilos.derecha]}>
          <Boton variante="ghost" tam="sm" texto="Cancelar" onPress={() => setForm(null)} desactivado={guardando} />
          <Boton tam="sm" texto={guardando ? 'Guardando…' : 'Guardar'} onPress={guardar} desactivado={guardando} />
        </View>
      </View>
    </View>
  ) : null;

  return (
    <View style={p.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={p.cabecera}>
        <Text style={p.titulo} accessibilityRole="header">Peso corporal</Text>
        {!form ? <Boton variante="outline" tam="sm" texto="Registrar" onPress={() => abrir(null)} /> : null}
      </View>

      {ultimo ? (
        <View style={estilos.hero}>
          <Text style={estilos.cifra}>
            {formatKg(ultimo.kg)}
            <Text style={estilos.cifraUnidad}> kg</Text>
          </Text>
          <View style={estilos.linea}>
            <Text style={estilos.lineaTexto}>
              {diaRelativo(ultimo.fecha) ? `${diaRelativo(ultimo.fecha)}, ${fechaRegistro(ultimo.fecha)}` : fechaRegistro(ultimo.fecha)}
            </Text>
            {tendencia !== null ? (
              <View
                style={estilos.tendencia}
                accessible
                accessibilityLabel={tendencia === 0 ? `Sin cambios en ${SEMANAS} semanas` : `${tendencia > 0 ? 'Sube' : 'Baja'} ${formatKg(Math.abs(tendencia))} kg en ${SEMANAS} semanas`}
              >
                {tendencia === 0 ? <Text style={estilos.tendenciaCifra}>Sin cambios</Text> : (
                  <>
                    <Flecha sube={tendencia > 0} color={tokens.color.text} />
                    <Text style={estilos.tendenciaCifra}>{formatKg(Math.abs(tendencia))} kg</Text>
                  </>
                )}
                <Text style={estilos.lineaTexto}> en {SEMANAS} semanas</Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <Text style={p.ayuda}>Sin registros todavía. Tu peso se usa en los ejercicios que lo suman, como dominadas y fondos.</Text>
      )}

      {panel}

      {grafica.length > 1 ? <GraficaPeso registros={grafica} /> : null}

      {visibles.length > 0 ? (
        <View>
          <Text style={estilos.anteriores} accessibilityRole="header">Anteriores</Text>
          {visibles.map((r, i) => {
            const editando = form?.registro?._id === r._id;
            return (
              <Pressable
                key={r._id}
                onPress={() => abrir(r)}
                accessibilityRole="button"
                accessibilityLabel={`${cuandoRegistro(r.fecha)}: ${formatKg(r.kg)} kg. Cambiar`}
                style={({ pressed }) => [estilos.fila, i > 0 && estilos.conLinea, (pressed || editando) && estilos.filaActiva]}
              >
                <Text style={estilos.fecha} numberOfLines={1}>
                  {cuandoRegistro(r.fecha)}
                  <Text style={estilos.diaSemana}>  {diaSemanaRegistro(r.fecha)}</Text>
                </Text>
                <Text style={estilos.kg}>
                  {formatKg(r.kg)}
                  <Text style={estilos.kgUnidad}> kg</Text>
                </Text>
                <View style={estilos.variacion}>
                  {r.variacion === null ? null : r.variacion === 0 ? <Text style={estilos.variacionTexto}>=</Text> : (
                    <>
                      <Flecha sube={r.variacion > 0} />
                      <Text style={estilos.variacionTexto}>{formatKg(Math.abs(r.variacion))}</Text>
                    </>
                  )}
                </View>
              </Pressable>
            );
          })}
          {registros.length > cuantos && todo === 0 ? (
            <Pressable style={[estilos.verTodo, estilos.conLinea]} onPress={() => setTodo(POR_PAGINA)} accessibilityRole="button">
              <Text style={estilos.verTodoTexto}>Ver todo · {registros.length} registros</Text>
              <Text style={estilos.verTodoTexto} accessibilityElementsHidden>›</Text>
            </Pressable>
          ) : null}
          {todo > 0 ? (
            <View style={[estilos.masMenos, estilos.conLinea]}>
              {todo < registros.length - 1 ? (
                <Pressable style={estilos.verTodo} onPress={() => setTodo((t) => t + POR_PAGINA)} accessibilityRole="button">
                  <Text style={estilos.verTodoTexto}>Ver más</Text>
                </Pressable>
              ) : null}
              <Pressable style={estilos.verTodo} onPress={() => setTodo(0)} accessibilityRole="button">
                <Text style={estilos.verTodoTexto}>Ver menos</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  hero: { gap: tokens.espacio.sm },
  // El último peso: 32 px, Geist con cifras tabulares, y "kg" en 14 px.
  cifra: { ...fuente(tokens.peso.medium), fontSize: tokens.letra['2xl'], lineHeight: 34, letterSpacing: -0.6, fontVariant: ['tabular-nums'], color: tokens.color.text },
  cifraUnidad: { ...fuente(), fontSize: tokens.letra.sm, letterSpacing: 0, color: tokens.color.textMuted },
  linea: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: tokens.espacio.md, rowGap: tokens.espacio.xs },
  lineaTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  tendencia: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.xs },
  tendenciaCifra: { ...fuente(), fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.text },
  grafica: { height: ALTO_GRAFICA },
  meses: { height: 18, marginTop: tokens.espacio.xs },
  mes: { ...fuente(), position: 'absolute', width: 40, textAlign: 'center', fontSize: 11, lineHeight: 14, color: tokens.color.textMuted },
  // Registro rápido: un panel dentro de la tarjeta.
  panel: { gap: tokens.espacio.md, padding: tokens.espacio.md, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface2 },
  panelTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  paso: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  botonPaso: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.borderStrong, backgroundColor: tokens.color.surface1 },
  botonPasoTexto: { ...fuente(), fontSize: tokens.letra.xl, lineHeight: 26, color: tokens.color.text },
  valor: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.fieldFocus, backgroundColor: tokens.color.surface1 },
  valorInput: { ...fuente(tokens.peso.medium), minWidth: 72, padding: 0, textAlign: 'right', fontSize: tokens.letra['2xl'], letterSpacing: -0.6, fontVariant: ['tabular-nums'], color: tokens.color.text },
  valorUnidad: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  panelPie: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  derecha: { flex: 1, justifyContent: 'flex-end' },
  // "Anteriores": metric-label sobre la lista, con aire encima.
  anteriores: { ...fuente(tokens.peso.medium), marginTop: tokens.espacio.sm, marginBottom: tokens.espacio.xs, fontSize: tokens.letra.xs, letterSpacing: 0.7, textTransform: 'uppercase', color: tokens.color.textMuted },
  // Cada registro, una fila de 52 px: fecha (con el día de la semana), kilos y la variación, en gris.
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 52 },
  conLinea: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  filaActiva: { backgroundColor: tokens.color.hover },
  fecha: { ...fuente(tokens.peso.medium), flex: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  diaSemana: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  kg: { ...fuente(), fontSize: tokens.letra.sm, fontVariant: ['tabular-nums'], color: tokens.color.text },
  kgUnidad: { fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  variacion: { width: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  variacionTexto: { ...fuente(), fontSize: tokens.letra.xs, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  // "Ver todo", "Ver más" y "Ver menos": filas de 48 px en gris (el verde es para datos y selección).
  verTodo: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  verTodoTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  masMenos: { flexDirection: 'row', gap: tokens.espacio.md },
});
