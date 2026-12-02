import { StyleSheet, Text, View } from 'react-native';
import { alturasBarras, mediaPorSemana } from '@compartido/actividad.js';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';

const FECHA_CORTA = { day: 'numeric', month: 'short' };
const SEMANAS = 12; // las que se muestran (el servidor manda más, para la Racha)
const ALTO_BARRAS = { M: 60, G: 236 }; // lo que cabe en el contenido de cada tamaño
const fecha = (inicio) => new Date(`${inicio}T00:00:00`).toLocaleDateString('es-ES', FECHA_CORTA);

// Frecuencia semanal (M y G), como en la web: barras con las sesiones de las últimas 12 semanas y la
// media en la cabecera. Barras de 14 px con 6 px de hueco, alineadas a la izquierda: no se estiran.
// La semana actual en el verde de los datos (también con 0). En G, el número encima de cada barra.
export default function WidgetFrecuencia({ tamano, actividad, error, atenuado }) {
  const semanas = (actividad?.semanas ?? []).slice(-SEMANAS);
  const alturas = alturasBarras(semanas);
  const alto = ALTO_BARRAS[tamano] ?? ALTO_BARRAS.M;
  const anchoBarras = semanas.length * 20 - 6;

  let cuerpo;
  if (error) cuerpo = <Text style={estilos.error}>No se ha podido cargar.</Text>;
  else if (!actividad) cuerpo = <Cargando que="la frecuencia" alto={alto} />;
  else {
    cuerpo = (
      <>
        <View
          style={estilos.barras}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Sesiones por semana en las últimas ${semanas.length} semanas, de la más antigua a esta: ${semanas.map((s) => s.sesiones).join(', ')}`}
        >
          {semanas.map((s, i) => {
            const actual = i === semanas.length - 1;
            return (
              <View key={s.inicio} style={estilos.columna}>
                {tamano === 'G' ? <Text style={estilos.numero}>{s.sesiones}</Text> : null}
                <View style={[estilos.barra, { height: Math.max(2, Math.round((alturas[i] / 100) * alto)) }, s.sesiones === 0 && estilos.vacia, actual && estilos.actual]} />
              </View>
            );
          })}
        </View>
        <View style={[estilos.fechas, { width: anchoBarras }]} accessibilityElementsHidden>
          <Text style={estilos.fecha}>{semanas.length > 0 ? fecha(semanas[0].inicio) : ''}</Text>
          <Text style={estilos.fecha}>esta semana</Text>
        </View>
      </>
    );
  }
  return (
    <MarcoWidget etiqueta="Frecuencia semanal" dato={actividad ? `${mediaPorSemana(semanas).toLocaleString('es-ES')} por semana` : null} atenuado={atenuado}>
      {cuerpo}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  columna: { width: 14, alignItems: 'center', justifyContent: 'flex-end', gap: tokens.espacio.xs },
  barra: { width: 14, backgroundColor: tokens.color.accentMedium, borderTopLeftRadius: tokens.radio.xs, borderTopRightRadius: tokens.radio.xs },
  vacia: { backgroundColor: tokens.color.border },
  actual: { backgroundColor: tokens.color.chartGain },
  numero: { ...fuente(), height: 14, fontSize: 11, lineHeight: 14, fontVariant: ['tabular-nums'], color: tokens.color.textMuted },
  fechas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: tokens.espacio.xs },
  fecha: { ...fuente(), fontSize: 11, lineHeight: 12, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
