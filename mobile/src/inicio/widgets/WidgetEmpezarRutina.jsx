import { StyleSheet, Text, View } from 'react-native';
import { contar } from '@compartido/sesionActiva.js';
import { formatHace } from '@compartido/formato.js';
import Svg, { Path } from 'react-native-svg';
import Boton from '@/componentes/Boton.jsx';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { MEDIDAS } from '../medidas.js';
import { e } from '../estilos.js';

// El ▶ del botón, relleno, como el IconPlay de la web.
const Play = ({ color }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24">
    <Path d="M7 4.5v15l12.5-7.5z" fill={color} />
  </Svg>
);

const EN_G = 5; // ejercicios en filas de 36 px; si hay más, "+N ejercicios"

// Empezar rutina (P, M y G), como en la web: acceso directo a la rutina que eligió el usuario, con su
// nombre en la pastilla.
//   - P: "7 ejercicios · hace 3 días" y el botón. M: los ejercicios en línea (dos líneas como mucho).
//     G: los ejercicios en filas con sus series. En M y G, "hace 3 días" en la cabecera.
//   - Si la sesión en curso es de esta rutina, "Continuar" (outline) y "En curso · N min" en verde.
// Empezar lo hace el Inicio con el mismo flujo que Entrenar (src/sesion/empezarConPregunta.js).
export default function WidgetEmpezarRutina({ tamano, resumen, error, enCurso, onEmpezar, onContinuar, atenuado }) {
  const enMarcha = enCurso !== null && enCurso !== undefined;
  const estado = enMarcha ? `En curso · ${enCurso} min` : null;
  const hace = resumen ? formatHace(resumen.ultimaSesion) : null;

  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (resumen === undefined) cuerpo = <Cargando que="la rutina" alto={tamano === 'G' ? 260 : 80} />;
  else if (resumen === null) cuerpo = <Text style={e.mensaje}>Esta rutina ya no existe.</Text>;
  else {
    const { ejercicios } = resumen;
    cuerpo = (
      <>
        {tamano === 'P' ? (
          <Text style={[e.pie, estilos.sinMargen, enMarcha && estilos.verde]} numberOfLines={2}>
            {estado ?? `${contar(ejercicios.length, 'ejercicio', 'ejercicios')} · ${hace}`}
          </Text>
        ) : null}
        {tamano === 'M' ? (
          <Text style={[e.pie, estilos.sinMargen]} numberOfLines={2}>
            {contar(ejercicios.length, 'ejercicio', 'ejercicios')}: {ejercicios.map((ej) => ej.nombre).join(' · ')}
          </Text>
        ) : null}
        {tamano === 'G' ? (
          <>
            <View>
              {ejercicios.slice(0, EN_G).map((ej, i) => (
                <View key={`${ej.nombre}-${i}`} style={[e.fila, { height: 36 }, i === 0 && e.primeraFila]}>
                  <Text style={e.nombre} numberOfLines={1}>{ej.nombre}</Text>
                  <Text style={e.secundario}>{contar(ej.numSeries, 'serie', 'series')}</Text>
                </View>
              ))}
            </View>
            {ejercicios.length > EN_G ? <Text style={estilos.mas}>+{contar(ejercicios.length - EN_G, 'ejercicio', 'ejercicios')}</Text> : null}
          </>
        ) : null}
        <View style={estilos.accion}>
          {enMarcha ? (
            <Boton variante="outline" tam="sm" texto="Continuar" onPress={onContinuar} desactivado={atenuado} />
          ) : (
            <Boton tam="sm" texto="Empezar" etiqueta={`Empezar ${resumen.nombre}`} onPress={onEmpezar} desactivado={atenuado} delante={(color) => <Play color={color} />} />
          )}
        </View>
      </>
    );
  }
  const dato = tamano === 'P' || !resumen ? null : estado ?? hace;
  return (
    <MarcoWidget
      etiqueta={resumen?.nombre ?? 'Rutina'}
      dato={dato ? <Text style={[estilos.dato, enMarcha && estilos.verde]} numberOfLines={1}>{dato}</Text> : null}
      etiquetaAccesible={resumen ? `Rutina ${resumen.nombre}` : 'Empezar rutina'}
      atenuado={atenuado}
    >
      {cuerpo}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  sinMargen: { marginTop: 0 },
  verde: { color: tokens.color.accent },
  dato: { ...fuente(), fontSize: 13, color: tokens.color.textMuted },
  mas: { ...fuente(), height: 20, marginTop: tokens.espacio.xs, fontSize: 13, lineHeight: 20, color: tokens.color.accent },
  accion: { flexDirection: 'row', marginTop: MEDIDAS.separacion },
});
