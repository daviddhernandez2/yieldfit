import { StyleSheet, Text, View } from 'react-native';
import { contar } from '@compartido/sesionActiva.js';
import { diaConSemana, textoCuando, textoDespues } from '@compartido/planificador.js';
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

const EN_G = 4; // ejercicios en filas de 36 px; si hay más, "+N ejercicios"

// Próximo entrenamiento (bloque 8c, tarjeta Widget; antes "Empezar rutina"), como en la web: el
// siguiente entrenamiento del Calendario. La rutina va en la pastilla y cuándo toca, en el dato
// ("Hoy" en verde o "Jue 10").
//   - P: "7 ejercicios" (o "· el jueves 10" si no es hoy) y el botón.
//   - M: los ejercicios en línea (dos líneas como mucho), el botón y, a su lado, lo que viene después.
//   - G: los ejercicios en filas con sus series (cuatro y "+N"), el botón y los dos siguientes.
//   - En curso (la sesión activa es de esa rutina): "Continuar" con contorno y el estado en verde.
//   - Sin nada planificado: "Nada planificado" y Planificar, que abre el Calendario en hoy.
// Empezar lo hace el Inicio con el mismo flujo que Entrenar (src/sesion/empezarConPregunta.js) y, si
// el próximo no es hoy, lo adelanta a hoy.
// Props: tamano, datos ({ hoy, lista, resumen }; undefined mientras carga), error, enCurso (minutos
// o null), onEmpezar, onContinuar, onPlanificar, atenuado.
export default function WidgetProximoEntrenamiento({ tamano, datos, error, enCurso, onEmpezar, onContinuar, onPlanificar, atenuado }) {
  const plan = datos?.lista[0];
  const resumen = datos?.resumen;
  const enMarcha = enCurso !== null && enCurso !== undefined;

  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (datos === undefined) cuerpo = <Cargando que="el próximo entrenamiento" alto={tamano === 'G' ? 260 : 80} />;
  else if (!plan) {
    cuerpo = (
      <>
        <Text style={[e.pie, estilos.sinMargen]} numberOfLines={2}>
          {tamano === 'P' ? 'Nada planificado' : 'Nada planificado. Elige qué entrenas y qué día en el Calendario.'}
        </Text>
        <View style={estilos.accion}>
          <Boton variante="outline" tam="sm" texto="Planificar" onPress={onPlanificar} desactivado={atenuado} />
        </View>
      </>
    );
  } else if (!resumen) cuerpo = <Text style={e.mensaje}>Esta rutina ya no existe.</Text>;
  else {
    const { ejercicios } = resumen;
    const esHoy = plan.fecha === datos.hoy;
    const despues = textoDespues(datos.lista.slice(1, tamano === 'G' ? 3 : 2));
    const boton = enMarcha ? (
      <Boton variante="outline" tam="sm" texto="Continuar" onPress={onContinuar} desactivado={atenuado} />
    ) : (
      <Boton
        tam="sm"
        texto="Empezar"
        etiqueta={esHoy ? `Empezar ${plan.nombre}` : `Empezar ${plan.nombre} hoy (estaba el ${diaConSemana(plan.fecha)})`}
        onPress={onEmpezar}
        desactivado={atenuado}
        delante={(color) => <Play color={color} />}
      />
    );
    cuerpo = (
      <>
        {tamano === 'P' ? (
          <Text style={[e.pie, estilos.sinMargen]} numberOfLines={2}>
            {contar(ejercicios.length, 'ejercicio', 'ejercicios')}
            {esHoy ? '' : ` · el ${diaConSemana(plan.fecha)}`}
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
        {/* En M, lo que viene después va al lado del botón; en G, debajo. */}
        <View style={estilos.accion}>
          {boton}
          {tamano === 'M' && despues ? <Text style={[estilos.despues, estilos.despuesAlLado]} numberOfLines={1}>{despues}</Text> : null}
        </View>
        {tamano === 'G' && despues ? <Text style={[estilos.despues, estilos.despuesDebajo]} numberOfLines={1}>{despues}</Text> : null}
      </>
    );
  }

  // El dato: "En curso · 24 min" o cuándo toca ("Hoy" en verde, "Jue 10").
  let dato = null;
  if (plan && resumen) {
    if (enMarcha) dato = <Text style={[estilos.dato, estilos.verde]} numberOfLines={1}>En curso · {enCurso} min</Text>;
    else if (plan.fecha === datos.hoy) dato = <Text style={[estilos.dato, estilos.verde]}>Hoy</Text>;
    else dato = <Text style={estilos.dato}>{textoCuando(plan.fecha, datos.hoy)}</Text>;
  }
  return (
    <MarcoWidget
      etiqueta={plan && resumen ? plan.nombre : 'Próximo entrenamiento'}
      dato={dato}
      etiquetaAccesible={plan ? `Próximo entrenamiento: ${plan.nombre}` : 'Próximo entrenamiento'}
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
  accion: { flexDirection: 'row', alignItems: 'center', marginTop: MEDIDAS.separacion },
  despues: { ...fuente(), fontSize: 13, lineHeight: 20, color: tokens.color.textMuted },
  despuesAlLado: { flex: 1, marginLeft: tokens.espacio.md },
  despuesDebajo: { marginTop: tokens.espacio.sm },
});
