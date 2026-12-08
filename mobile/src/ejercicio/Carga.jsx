import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Interruptor from '@/componentes/Interruptor.jsx';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { e } from './estilos.js';
import { tokens, fuente } from '@/tema/index.js';

const AYUDA_POR_LADO = 'Apuntas una mancuerna o un lado de la máquina. El volumen cuenta el doble; el 1RM sigue siendo por lado.';
const AYUDA_SUMA = 'Apuntas solo el lastre; el 1RM usa tu peso + lastre. Para dominadas, fondos y similares.';

// "Cómo se apunta el peso" (bloque 13b, D3), como SeccionCarga en la web. Pro: dos interruptores.
// Lite: los valores en texto. Cambiar "Suma tu peso corporal" en un ejercicio con historial
// recalcula, al guardar, el 1RM y los récords de sus sesiones: el aviso dice cuántas. Sin ningún
// registro de peso, el 1RM queda vacío hasta que registres uno: el aviso lo dice y lleva al Perfil.
export default function Carga({ cargaPorLado, sumaPesoCorporal, sumaInicial, numSesiones, sinPeso, onChange, lite }) {
  const cabecera = (
    <View style={e.cabecera}>
      <Text style={e.titulo} accessibilityRole="header">Cómo se apunta el peso</Text>
    </View>
  );

  if (lite) {
    return (
      <View style={e.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        {cabecera}
        <View>
          {[['Peso por lado', cargaPorLado], ['Suma tu peso corporal', sumaPesoCorporal]].map(([texto, si], i) => (
            <View key={texto} style={[estilos.fijo, i > 0 && estilos.conLinea]}>
              <Text style={estilos.fijoTexto}>{texto}</Text>
              <Text style={e.ayuda}>{si ? 'Sí' : 'No'}</Text>
            </View>
          ))}
        </View>
        <Text style={e.ayuda}>En Pro puedes cambiarlo.</Text>
      </View>
    );
  }

  const cambiaSuma = sumaPesoCorporal !== sumaInicial;
  const sesiones = numSesiones === 1 ? 'su sesión' : `sus ${numSesiones.toLocaleString('es-ES')} sesiones`;
  return (
    <View style={e.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      {cabecera}
      <View>
        <Interruptor primero titulo="Peso por lado" ayuda={AYUDA_POR_LADO} activo={cargaPorLado} onCambiar={(v) => onChange('cargaPorLado', v)} />
        <Interruptor titulo="Suma tu peso corporal" ayuda={AYUDA_SUMA} activo={sumaPesoCorporal} onCambiar={(v) => onChange('sumaPesoCorporal', v)} />
      </View>
      {(cambiaSuma && numSesiones > 0) || (sumaPesoCorporal && sinPeso) ? (
        <View style={estilos.aviso}>
          {cambiaSuma && numSesiones > 0 ? <Text style={e.ayuda}>Al guardar se recalculan el 1RM y los récords de {sesiones}.</Text> : null}
          {sumaPesoCorporal && sinPeso ? (
            <Text style={e.ayuda}>
              No tienes ningún registro de peso: hasta que registres uno, su 1RM queda vacío.{' '}
              <Text style={e.enlace} onPress={() => router.navigate('/perfil')} accessibilityRole="link">Registrar mi peso</Text>
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fijo: { flexDirection: 'row', justifyContent: 'space-between', gap: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  conLinea: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  fijoTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  aviso: { gap: tokens.espacio.xs, paddingVertical: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.surface2 },
});
