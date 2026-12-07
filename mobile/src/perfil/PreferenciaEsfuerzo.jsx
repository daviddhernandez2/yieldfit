import { Text, View } from 'react-native';
import RadioGrupo from '@/componentes/RadioGrupo.jsx';
import Interruptor from '@/componentes/Interruptor.jsx';
import { useOpciones } from '@/datos/opciones.js';
import { useUsuario } from '@/datos/usuario.js';
import { PREFERENCIAS_POR_DEFECTO, preferenciasEfectivas } from '@compartido/preferencias.js';
import { useGuardarPreferencia } from './guardarPreferencia.js';
import { p } from './estilos.js';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { tokens } from '@/tema/index.js';

// Tarjeta "Entrenamiento" del Perfil (bloque 12c; desde el 13b, D7), como PreferenciaEsfuerzo en la
// web. Todo se guarda al tocar.
//   - Pro: el esfuerzo por serie (no mostrar, RPE o RIR) y dos interruptores: "Marcar
//     calentamientos" (se recoge en el 13c) y "Perfil de resistencia" (el campo del ejercicio).
//     Desactivar solo oculta: lo ya apuntado no se borra.
//   - Lite: un texto. Lo elegido en Pro se conserva y vuelve al pasar a Pro.
// Las opciones del esfuerzo las manda el servidor; aquí no se copian.
export default function PreferenciaEsfuerzo() {
  const usuario = useUsuario();
  const opciones = useOpciones();
  const esfuerzo = useGuardarPreferencia('esfuerzo', PREFERENCIAS_POR_DEFECTO.esfuerzo);
  const tipoSerie = useGuardarPreferencia('tipoSerie', PREFERENCIAS_POR_DEFECTO.tipoSerie);
  const perfil = useGuardarPreferencia('perfilResistencia', PREFERENCIAS_POR_DEFECTO.perfilResistencia);
  const lite = preferenciasEfectivas(usuario?.preferencias).modo === 'lite';

  // Sin opciones (sin cobertura) no se pinta: no hay con qué elegir.
  if (!opciones?.esfuerzo) return null;
  const errorInterruptores = tipoSerie.error || perfil.error;

  return (
    <View style={p.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={p.cabecera}>
        <Text style={p.titulo} accessibilityRole="header">Entrenamiento</Text>
      </View>
      {lite ? (
        <Text style={p.ayuda}>
          El esfuerzo por serie (RPE o RIR) y el perfil de resistencia están en Pro. Lo que elegiste allí se conserva.
        </Text>
      ) : (
        <>
          <RadioGrupo etiqueta="Esfuerzo por serie" opciones={opciones.esfuerzo.opciones} valor={esfuerzo.valor} onCambiar={esfuerzo.cambiar} error={esfuerzo.error} />
          <Text style={p.ayuda}>
            RPE: de {opciones.esfuerzo.rpe.min} a {opciones.esfuerzo.rpe.max}, cuánto esfuerzo te costó la serie. RIR: repeticiones que te quedaban (10 − RPE). Es opcional en cada serie.
          </Text>
          <View>
            <Interruptor
              primero
              titulo="Marcar calentamientos"
              ayuda="En la sesión, marcar una serie como calentamiento: no cuenta para el volumen, el 1RM ni los récords."
              activo={tipoSerie.valor}
              onCambiar={tipoSerie.cambiar}
            />
            <Interruptor
              titulo="Perfil de resistencia"
              ayuda="En cada ejercicio, en qué parte del recorrido pesa más la carga."
              activo={perfil.valor}
              onCambiar={perfil.cambiar}
            />
          </View>
          {errorInterruptores ? <Text style={p.error} accessibilityRole="alert">{errorInterruptores}</Text> : null}
          <Text style={p.ayuda}>Desactivar solo oculta: lo que ya has apuntado no se borra.</Text>
        </>
      )}
    </View>
  );
}
