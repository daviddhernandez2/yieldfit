import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { formatKg } from '@compartido/formato.js';
import { api } from '@/api/sesion.js';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { e } from '../estilos.js';

const EN_G = 3;
// Fecha corta con espacio que no se parte ("12 nov").
const fechaCorta = (fecha) => new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace(' ', ' ');
let contador = 0;

// La marca en escalones, como en la web: sube en cada récord y se queda plana hasta el siguiente. De
// alto fijo y a todo el ancho de su caja; los récords separados por igual (importa cuánto subió).
function Escalones({ valores, alto }) {
  const [ancho, setAncho] = useState(0);
  const [id] = useState(() => `escalon-${(contador += 1)}`);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const y = (v) => (max === min ? alto / 2 : alto - 2 - ((v - min) / (max - min)) * (alto - 8));
  const x = (i) => (i / (valores.length - 1)) * ancho;
  let d = `M0 ${y(valores[0]).toFixed(1)}`;
  valores.forEach((v, i) => {
    if (i > 0) d += ` H${x(i).toFixed(1)} V${y(v).toFixed(1)}`;
  });
  d += ` H${ancho}`;
  return (
    <View style={{ height: alto }} onLayout={(ev) => setAncho(ev.nativeEvent.layout.width)} accessibilityElementsHidden>
      {ancho ? (
        <Svg width={ancho} height={alto}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={tokens.color.chartGain} stopOpacity={0.2} />
              <Stop offset="1" stopColor={tokens.color.chartGain} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${d} V${alto} H0 Z`} fill={`url(#${id})`} />
          <Path d={d} fill="none" stroke={tokens.color.chartGain} strokeWidth={1.5} />
        </Svg>
      ) : null}
    </View>
  );
}

// Récord de un ejercicio (P, M y G), como en la web: la marca actual (1RM estimado) del ejercicio
// elegido, con su nombre en la pastilla. P: la marca y "1RM estimado · fecha". M: además cuánto subió
// y la marca anterior, con los escalones a la derecha. G: los escalones a todo el ancho y los tres
// últimos récords. Sin récord todavía (la primera vez no cuenta): un texto. Pide sus propios datos.
export default function WidgetRecordEjercicio({ tamano, exerciseId, atenuado }) {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let montado = true;
    setRecord(null);
    setError(false);
    (async () => {
      try {
        const r = await api.pedir(`/estadisticas/record?exerciseId=${encodeURIComponent(exerciseId)}`);
        if (!r.ok) throw new Error();
        const datos = await r.json();
        if (montado) setRecord(datos.record);
      } catch {
        if (montado) setError(true);
      }
    })();
    return () => {
      montado = false;
    };
  }, [exerciseId]);

  const ultimo = record?.historia[0];
  const valores = record?.historia.length ? [record.historia.at(-1).anterior, ...[...record.historia].reverse().map((r) => r.valor)] : [];
  const subida = ultimo ? ultimo.valor - ultimo.anterior : 0;

  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (!record) cuerpo = <Cargando que="el récord" alto={tamano === 'G' ? 260 : 80} />;
  else if (!ultimo) {
    cuerpo = (
      <>
        <Text style={estilos.sinRecord}>{tamano === 'P' ? 'Sin récord' : 'Sin récord todavía'}</Text>
        <Text style={e.pie} numberOfLines={tamano === 'P' ? 2 : 1}>
          {tamano === 'P' ? 'Llegará cuando superes tu marca' : 'La primera vez no cuenta: llegará cuando superes tu marca'}
        </Text>
      </>
    );
  } else {
    const cifra = (
      <View style={e.cifra}>
        <Text style={e.textoCifra}>
          {formatKg(ultimo.valor)}
          <Text style={e.unidad}> kg</Text>
        </Text>
        {tamano !== 'P' ? <Text style={estilos.subida}>+{formatKg(subida)} kg</Text> : null}
      </View>
    );
    if (tamano === 'P') {
      cuerpo = (
        <>
          {cifra}
          <Text style={e.pie} numberOfLines={2}>1RM estimado · {fechaCorta(ultimo.fecha)}</Text>
        </>
      );
    } else if (tamano === 'M') {
      cuerpo = (
        <View style={estilos.recordM}>
          <View style={estilos.recordMCifra}>
            {cifra}
            <Text style={e.pie} numberOfLines={1}>
              {fechaCorta(ultimo.fecha)} · antes {formatKg(ultimo.anterior)} kg
            </Text>
          </View>
          <View style={estilos.recordMGrafica}>
            <Escalones valores={valores} alto={58} />
          </View>
        </View>
      );
    } else {
      cuerpo = (
        <>
          {cifra}
          <Text style={e.pie} numberOfLines={1}>
            Récord del {fechaCorta(ultimo.fecha)} · {record.total} {record.total === 1 ? 'récord' : 'récords'} en total
          </Text>
          <View style={e.zonaGrafica}>
            <Escalones valores={valores} alto={96} />
          </View>
          <View style={e.separado}>
            {record.historia.slice(0, EN_G).map((r, i) => (
              <View key={r.sessionId} style={[e.fila, i === 0 && e.primeraFila]}>
                <Text style={e.secundario}>{fechaCorta(r.fecha)}</Text>
                <Text style={e.secundario}>
                  {formatKg(r.anterior)} → <Text style={e.fuerte}>{formatKg(r.valor)} kg</Text>
                </Text>
              </View>
            ))}
          </View>
        </>
      );
    }
  }
  return (
    <MarcoWidget
      etiqueta={record?.nombre ?? 'Récord'}
      dato={tamano === 'P' ? null : '1RM estimado'}
      etiquetaAccesible={record ? `Récord de ${record.nombre}` : 'Récord de un ejercicio'}
      atenuado={atenuado}
    >
      {cuerpo}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  sinRecord: { ...fuente(tokens.peso.medium), height: 32, lineHeight: 32, fontSize: tokens.letra.base, color: tokens.color.text },
  subida: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.chartGain },
  recordM: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.md, minWidth: 0 },
  recordMCifra: { flexShrink: 0, maxWidth: '60%' },
  recordMGrafica: { flex: 1, minWidth: 0 },
});
