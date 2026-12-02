import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { contar } from '@compartido/sesionActiva.js';
import { formatDuracion, formatFechaRelativa } from '@compartido/formato.js';
import { recordsDeSesion } from '@compartido/records.js';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { e } from '../estilos.js';

const EJERCICIOS_EN_G = 6;

// Última sesión (M y G), como en la web: la fecha en la cabecera; el nombre con la marca PR si batió
// algún récord; la duración y el número de ejercicios; y sus ejercicios, en una línea en M o en filas
// con sus series en G. Toda la tarjeta abre el detalle (en la pestaña Historial).
export default function WidgetUltimaSesion({ tamano, sesion, error, atenuado }) {
  if (error || sesion === undefined || sesion === null) {
    return (
      <MarcoWidget etiqueta="Última sesión" atenuado={atenuado}>
        {error ? (
          <Text style={e.error}>No se ha podido cargar.</Text>
        ) : sesion === undefined ? (
          <Cargando que="la última sesión" alto={tamano === 'G' ? 260 : 80} />
        ) : (
          <Text style={e.mensaje}>Aún no hay sesiones. Empieza una desde Entrenar.</Text>
        )}
      </MarcoWidget>
    );
  }
  const fecha = formatFechaRelativa(sesion.fecha);
  return (
    <MarcoWidget
      etiqueta="Última sesión"
      dato={fecha}
      etiquetaAccesible={`Última sesión: ${sesion.nombre}, ${fecha}. Ver el detalle`}
      onPress={atenuado ? undefined : () => router.push(`/historial/${sesion._id}`)}
      atenuado={atenuado}
    >
      <View style={estilos.titulo}>
        <Text style={estilos.nombre} numberOfLines={1}>{sesion.nombre}</Text>
        {recordsDeSesion(sesion).length > 0 ? <MarcaPR /> : null}
      </View>
      <Text style={e.pie} numberOfLines={1}>
        {formatDuracion(sesion.duracionSegundos)} · {contar(sesion.ejercicios.length, 'ejercicio', 'ejercicios')}
      </Text>
      {tamano === 'G' ? (
        <View style={e.separado}>
          {sesion.ejercicios.slice(0, EJERCICIOS_EN_G).map((ej, i) => (
            <View key={ej._id} style={[e.fila, estilos.fila36, i === 0 && e.primeraFila]}>
              <Text style={e.nombre} numberOfLines={1}>{ej.nombreSnapshot}</Text>
              <Text style={e.secundario}>{contar(ej.sets.length, 'serie', 'series')}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={e.pie} numberOfLines={1}>{sesion.ejercicios.map((ej) => ej.nombreSnapshot).join(' · ')}</Text>
      )}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  titulo: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, height: 22, minWidth: 0 },
  nombre: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.base, color: tokens.color.text },
  fila36: { height: 36 },
});
