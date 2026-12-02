import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { formatKg } from '@compartido/formato.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { e } from '../estilos.js';

const EN_M = 2; // filas de 40 px
const EN_G = 6; // filas de 44 px

// Nuevos récords (M y G), como en la web: los récords más recientes con el 1RM estimado anterior y
// el nuevo ("100 → 105 kg"); la cabecera dice que es una estimación. Cada fila abre la sesión.
export default function WidgetNuevosRecords({ tamano, records, error, atenuado }) {
  const grande = tamano === 'G';
  const visibles = (records ?? []).slice(0, grande ? EN_G : EN_M);
  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (!records) cuerpo = <Cargando que="los récords" alto={grande ? 260 : 80} />;
  else if (records.length === 0) cuerpo = <Text style={e.mensaje}>Aún no hay récords: supera tu mejor 1RM estimado en un ejercicio.</Text>;
  else {
    cuerpo = (
      <View>
        {visibles.map((r, i) => (
          <Pressable
            key={`${r.sessionId}-${r.exerciseId}`}
            disabled={atenuado}
            onPress={() => router.push(`/historial/${r.sessionId}`)}
            accessibilityRole="button"
            accessibilityLabel={`${r.nombre}: 1RM estimado de ${formatKg(r.anterior)} a ${formatKg(r.nuevo)} kg. Ver la sesión`}
            style={[e.fila, { height: grande ? 44 : 40 }, i === 0 && e.primeraFila]}
          >
            <Text style={e.nombre} numberOfLines={1}>{r.nombre}</Text>
            <Text style={e.secundario}>
              {formatKg(r.anterior)} → <Text style={e.fuerte}>{formatKg(r.nuevo)} kg</Text>
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <MarcoWidget etiqueta="Nuevos récords" dato="1RM estimado" atenuado={atenuado}>
      {cuerpo}
    </MarcoWidget>
  );
}

