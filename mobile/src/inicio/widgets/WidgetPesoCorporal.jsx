import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { router } from 'expo-router';
import { formatKg } from '@compartido/formato.js';
import { PERIODOS, PERSONALIZADO, diasDePeriodo, primerDiaDeRango, textoRango } from '@compartido/periodos.js';
import {
  cambioPeso, cuandoRegistro, mediaMovil, mesesDeRegistros, mesesQueCaben, registrosEntre,
} from '@compartido/pesoCorporal.js';
import { tokens, fuente } from '@/tema/index.js';
import Icono from '@/componentes/Icono.jsx';
import MenuOpciones from '@/componentes/MenuOpciones.jsx';
import HojaPeriodo from '../HojaPeriodo.jsx';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { e } from '../estilos.js';
import { MEDIDAS } from '../medidas.js';

// Alto de la gráfica, el de la web: M como Frecuencia semanal (68 + meses); G, lo que queda de 312.
const ALTO_GRAFICA = { M: 68, G: 162 };
const IZQUIERDA = 4; // márgenes a los lados: el último punto es más grande y necesita algo más
const DERECHA = 8;
const ANCHO_RESUMEN_M = 132;

// Flecha diagonal de la tendencia, en gris (la de Perfil, sin color).
const Flecha = ({ sube }) => (
  <Svg width={11} height={11} viewBox="0 0 12 12">
    <Path d={sube ? 'M3 9 9 3M4.5 3H9v4.5' : 'M3 3l6 6M9 4.5V9H4.5'} fill="none" stroke={tokens.color.textMuted} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// "↘ 1,2 kg en 3 meses" o "Sin cambios en 3 meses"; null con menos de dos registros. En una fila:
// la flecha es un Svg y no cabe dentro de un Text.
function Tendencia({ kg, enRango, style }) {
  if (kg === null) return null;
  return (
    <View style={[estilos.tendencia, style]}>
      {kg === 0 ? null : <Flecha sube={kg > 0} />}
      <Text style={estilos.textoPie} numberOfLines={1}>
        {kg === 0 ? 'Sin cambios' : `${formatKg(Math.abs(kg))} kg`} {enRango}
      </Text>
    </View>
  );
}

// La gráfica, como en la web: cada registro, un punto gris; la media móvil de 7 registros, la línea
// blanca; el último, un punto blanco más grande; los meses debajo (se omite uno si no cabe).
function GraficaPeso({ registros, media, alto }) {
  const [ancho, setAncho] = useState(0);
  const n = registros.length;
  const valores = registros.map((r) => r.kg);
  // 0,2 kg de aire arriba y abajo: con el peso casi plano, la línea no pega con los bordes.
  const suelo = Math.min(...valores) - 0.2;
  const techo = Math.max(...valores) + 0.2;
  const x = (i) => (n === 1 ? ancho - DERECHA : IZQUIERDA + (i / (n - 1)) * (ancho - IZQUIERDA - DERECHA));
  const y = (kg) => alto - 3 - ((kg - suelo) / (techo - suelo)) * (alto - 6);
  const trazo = media.map((kg, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(kg).toFixed(1)}`).join(' ');
  const meses = mesesQueCaben(mesesDeRegistros(registros), x);

  return (
    <View style={estilos.grafica} onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ancho > 0 ? (
        <>
          <Svg width={ancho} height={alto}>
            {[1 / 3, 2 / 3].map((f) => <Line key={f} x1={0} x2={ancho} y1={alto * f} y2={alto * f} stroke={tokens.color.chartGrid} />)}
            {registros.map((r, i) => (
              <Circle key={r._id} cx={x(i)} cy={y(r.kg)} r={1.5} fill={tokens.color.chartNeutral} opacity={0.6} />
            ))}
            <Path d={trazo} fill="none" stroke={tokens.color.text} strokeWidth={1.5} strokeLinejoin="round" />
            <Circle cx={x(n - 1)} cy={y(valores.at(-1))} r={3} fill={tokens.color.text} />
          </Svg>
          <View style={estilos.meses}>
            {meses.map((m) => (
              // El primero, desde su punto; el del último registro, hasta su punto; el resto, centrado.
              <Text
                key={m.indice}
                style={[
                  estilos.mes,
                  m.indice === 0 ? { left: x(0) } : m.indice === n - 1 ? { right: ancho - x(n - 1) } : { left: x(m.indice) - 20, width: 40, textAlign: 'center' },
                ]}
              >
                {m.mes}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

// Peso corporal (13e), como en la web: el último registro del rango, cuándo fue y la tendencia del
// rango. En Lite y en Pro, y todo en gris y blanco. Tocarlo lleva a la tarjeta de Perfil. Bloque 20:
// el rango (antes, 12 semanas fijas) se elige en el menú de la cabecera, con "Personalizado…".
//   - P: la cifra y un pie de dos líneas: cuándo y la tendencia.
//   - M: ese resumen a la izquierda (132 px) y la gráfica a la derecha.
//   - G: la cifra, el pie en una línea con la media, la gráfica a todo el ancho y la leyenda.
// Props: tamano, registros (desde el primer día que necesite el rango; undefined mientras carga),
// error, atenuado, rango, dias ({ desde, hasta } de Personalizado), rangos (la lista común) y
// onCambiarRango(valor, dias).
export default function WidgetPesoCorporal({ tamano, registros, error, atenuado, rango, dias, rangos = [], onCambiarRango }) {
  const [hoja, setHoja] = useState(false);
  const irAPerfil = atenuado ? undefined : () => router.push({ pathname: '/perfil', params: { ir: 'peso' } });
  const personalizado = rango === PERSONALIZADO && Boolean(dias?.desde && dias?.hasta);
  const periodo = PERIODOS.find((p) => p.valor === rango) ?? PERIODOS[1];
  const enRango = personalizado ? 'en el periodo' : periodo.valor === 'TOTAL' ? 'en total' : `en ${periodo.titulo}`;

  // El menú: en P, la etiqueta corta ("3M") y, con Personalizado, el calendario; si no, "3 meses" o
  // los días. En el modo edición no se cambia (el widget está atenuado).
  const textoMenu = personalizado
    ? tamano === 'P'
      ? <Icono nombre="calendario" tam={14} />
      : textoRango(PERSONALIZADO, dias)
    : textoRango(periodo.valor, {}, { corto: tamano === 'P' });
  const menu = atenuado ? null : (
    <MenuOpciones
      texto={textoMenu}
      etiqueta={`Rango del peso corporal: ${personalizado ? textoRango(PERSONALIZADO, dias) : periodo.titulo}`}
      opciones={rangos.map((r) => ({ valor: r.valor, texto: r.titulo }))}
      valor={personalizado ? PERSONALIZADO : periodo.valor}
      onElegir={(valor) => onCambiarRango?.(valor)}
      alinear="fin"
      extra={{ texto: 'Personalizado…', elegida: personalizado, onElegir: () => setHoja(true) }}
    />
  );
  const hojaPeriodo = (
    <HojaPeriodo
      visible={hoja}
      inicial={personalizado ? dias : diasDePeriodo(periodo.valor)}
      onCerrar={() => setHoja(false)}
      onAplicar={(elegidos) => {
        setHoja(false);
        onCambiarRango?.(PERSONALIZADO, elegidos);
      }}
    />
  );

  const lista = registros
    ? registrosEntre(registros, primerDiaDeRango(personalizado ? PERSONALIZADO : periodo.valor, dias ?? {}), personalizado ? dias.hasta : undefined)
    : [];

  if (error || registros === undefined || lista.length === 0) {
    const sinNinguno = registros?.length === 0;
    // La hoja va fuera del marco: su contenido no recibe toques (pointerEvents) en esta tarjeta.
    return (
      <>
      <MarcoWidget
        etiqueta="Peso corporal"
        menu={menu}
        etiquetaAccesible={sinNinguno ? 'Peso corporal: sin registros. Registrar tu peso' : 'Peso corporal: sin registros en este periodo. Ver en Perfil'}
        onPress={irAPerfil}
        atenuado={atenuado}
      >
        {error ? (
          <Text style={e.error}>No se ha podido cargar.</Text>
        ) : registros === undefined ? (
          <Cargando que="el peso" alto={tamano === 'G' ? 160 : 88} />
        ) : (
          <>
            <Text style={estilos.vacio}>Sin registros</Text>
            <Text style={e.pie}>{sinNinguno ? 'Toca para registrar tu peso' : 'Ninguno en este periodo'}</Text>
          </>
        )}
      </MarcoWidget>
      {hojaPeriodo}
      </>
    );
  }

  const ultimo = lista.at(-1);
  const media = mediaMovil(lista);
  const tendencia = cambioPeso(lista);
  const cuando = cuandoRegistro(ultimo.fecha);
  const cifra = (
    <View style={e.cifra}>
      <Text style={e.textoCifra}>
        {formatKg(ultimo.kg)}
        <Text style={e.unidad}> kg</Text>
      </Text>
    </View>
  );
  const accesible = `Peso corporal: ${formatKg(ultimo.kg)} kg, ${cuando}${
    tendencia ? `, ${tendencia > 0 ? 'sube' : 'baja'} ${formatKg(Math.abs(tendencia))} kg ${enRango}` : ''
  }. Ver en Perfil`;

  let cuerpo;
  if (tamano === 'G') {
    cuerpo = (
      <>
        {cifra}
        <View style={estilos.pieG}>
          <Text style={estilos.textoPie}>{cuando}</Text>
          {tendencia !== null ? <Text style={estilos.textoPie}> · </Text> : null}
          <Tendencia kg={tendencia} enRango={enRango} />
          <Text style={estilos.textoPie} numberOfLines={1}> · media {formatKg(media.at(-1))} kg</Text>
        </View>
        <View style={e.separado}>
          <GraficaPeso registros={lista} media={media} alto={ALTO_GRAFICA.G} />
        </View>
        <View style={estilos.leyenda}>
          <View style={estilos.clave}><View style={estilos.clavePunto} /><Text style={estilos.textoLeyenda}>Registros</Text></View>
          <View style={estilos.clave}><View style={estilos.claveLinea} /><Text style={estilos.textoLeyenda}>Media de 7 registros</Text></View>
        </View>
      </>
    );
  } else {
    const resumen = (
      <View style={tamano === 'M' ? estilos.resumenM : null}>
        {cifra}
        <Text style={e.pie} numberOfLines={1}>{cuando}</Text>
        <Tendencia kg={tendencia} enRango={enRango} />
      </View>
    );
    cuerpo = tamano === 'M' ? (
      <View style={estilos.medio}>
        {resumen}
        <GraficaPeso registros={lista} media={media} alto={ALTO_GRAFICA.M} />
      </View>
    ) : resumen;
  }

  return (
    <>
      <MarcoWidget etiqueta="Peso corporal" menu={menu} etiquetaAccesible={accesible} onPress={irAPerfil} atenuado={atenuado}>
        {cuerpo}
      </MarcoWidget>
      {hojaPeriodo}
    </>
  );
}

const estilos = StyleSheet.create({
  // Sin registros: un texto en el lugar de la cifra, del mismo alto (como "Sin récord").
  vacio: { ...fuente(tokens.peso.medium), height: MEDIDAS.cifra, lineHeight: MEDIDAS.cifra, fontSize: tokens.letra.base, color: tokens.color.text },
  medio: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.md },
  resumenM: { width: ANCHO_RESUMEN_M },
  // La tendencia, la segunda línea del pie (pegada a la primera).
  tendencia: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 18, minWidth: 0 },
  textoPie: { ...fuente(), flexShrink: 1, fontSize: 13, lineHeight: 18, color: tokens.color.textMuted },
  // G: el pie en una línea (cuándo · tendencia · media), 8 px bajo la cifra.
  pieG: { flexDirection: 'row', alignItems: 'center', marginTop: tokens.espacio.sm, height: 18, minWidth: 0, overflow: 'hidden' },
  grafica: { flex: 1, minWidth: 0 },
  // Los meses, bajo su primer registro: 4 px por debajo, 11 px.
  meses: { height: 12, marginTop: tokens.espacio.xs },
  mes: { ...fuente(), position: 'absolute', fontSize: 11, lineHeight: 12, color: tokens.color.textMuted },
  leyenda: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 16, marginTop: MEDIDAS.separacion },
  clave: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clavePunto: { width: 6, height: 6, borderRadius: tokens.radio.pill, backgroundColor: tokens.color.chartNeutral, opacity: 0.55 },
  claveLinea: { width: 14, height: 1.5, backgroundColor: tokens.color.text },
  textoLeyenda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
});
