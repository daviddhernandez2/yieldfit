import { Text, View } from 'react-native';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import Variacion from '../Variacion.jsx';
import { e } from '../estilos.js';

// "Progreso total" y "Sesiones totales" (P), como WidgetCifra en la web: salen del progreso de todo
// el historial, que el Inicio pide una sola vez. Cabecera, cifra de 32 px y pie 8 px por debajo.
export default function WidgetCifra({ tipo, progreso, error, atenuado }) {
  const esProgreso = tipo === 'progresoTotal';
  const etiqueta = esProgreso ? 'Progreso total' : 'Sesiones totales';
  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (!progreso) cuerpo = <Cargando que={etiqueta.toLowerCase()} alto={58} />;
  else if (esProgreso) {
    cuerpo = (
      <>
        <View style={e.cifra}>{progreso.porcentaje === null ? <Text style={e.textoCifra}>—</Text> : <Variacion valor={progreso.porcentaje} tamano="grande" />}</View>
        <Text style={e.pie}>{progreso.porcentaje === null ? 'aún sin datos' : 'desde el inicio'}</Text>
      </>
    );
  } else {
    cuerpo = (
      <>
        <View style={e.cifra}>
          <Text style={e.textoCifra}>{progreso.sesiones.toLocaleString('es-ES')}</Text>
        </View>
        <Text style={e.pie}>en total</Text>
      </>
    );
  }
  return <MarcoWidget etiqueta={etiqueta} atenuado={atenuado}>{cuerpo}</MarcoWidget>;
}
