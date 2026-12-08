import { StyleSheet, Text, View } from 'react-native';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { explicarMusculos } from '@compartido/acciones.js';
import { etiquetaCorta, mismosMusculos } from '@compartido/musculos.js';
import { e } from './estilos.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// "Qué trabaja" (13b; v3.1), como QueTrabaja en la web: los músculos del preset por acciones
// articulares, en la Ficha, solo en Pro y con preset. Una fila por acción (nombre, papel y plano) y
// los músculos que da con su letra P/S en Mono gris, sin pastillas. Qué da cada acción lo calcula
// explicarMusculos, de compartido/, con las mismas reglas que el mapa.
export default function QueTrabaja({ acciones, musculos, musculosPreset, opciones }) {
  const { acciones: lista, quitados, excepciones } = explicarMusculos(acciones);
  const nombre = new Map(opciones.map((o) => [o.value, etiquetaCorta(o.label)]));
  const de = (m) => nombre.get(m) ?? m;
  const cambiados = !mismosMusculos(musculos, musculosPreset);

  return (
    <View style={e.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={e.cabecera}>
        <Text style={e.titulo} accessibilityRole="header">Qué trabaja</Text>
        <Text style={e.ayuda}>por acciones articulares</Text>
      </View>
      <View>
        {lista.map((a, i) => (
          <View key={a.id} style={[estilos.accion, i === 0 ? estilos.primera : estilos.conLinea]}>
            <Text style={estilos.nombre}>{a.nombre}</Text>
            <Text style={estilos.meta}>{a.rol === 'principal' ? 'Principal' : 'Secundaria'} · plano {a.plano}</Text>
            {a.da.length > 0 ? (
              <View style={estilos.musculos}>
                {a.da.map((m) => (
                  <Text key={m.musculo} style={estilos.musculo} accessibilityLabel={`${m.factor === 1 ? 'Primario' : 'Secundario'}: ${de(m.musculo)}`}>
                    <Text style={estilos.letra}>{m.factor === 1 ? 'P' : 'S'}  </Text>
                    {de(m.musculo)}
                  </Text>
                ))}
              </View>
            ) : (
              <Text style={estilos.meta}>La hacen músculos que la app no cuenta por separado.</Text>
            )}
          </View>
        ))}
      </View>
      {quitados.map((m) => (
        <Text key={m} style={e.ayuda}>
          Fuera del mapa, {de(m)}: se acorta en una articulación mientras se alarga en la otra, así que apenas cambia de longitud.
        </Text>
      ))}
      {excepciones.map((x) => (
        <Text key={x.musculo} style={e.ayuda}>{de(x.musculo)}: {x.factor === 1 ? 'primario' : 'secundario'} por un estudio ({x.ref}).</Text>
      ))}
      <Text style={e.ayuda}>
        El primario es el motor de las acciones principales; los secundarios, sus ayudantes y el motor de las secundarias. Lo que solo sujeta no cuenta.
      </Text>
      {cambiados ? <Text style={e.nota}>Has cambiado los músculos: esto es lo que da el movimiento del preset, como referencia.</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  accion: { paddingVertical: tokens.espacio.md },
  primera: { paddingTop: 0 },
  conLinea: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  meta: { ...fuente(), marginTop: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  musculos: { flexDirection: 'row', flexWrap: 'wrap', columnGap: tokens.espacio.md, rowGap: tokens.espacio.xs, marginTop: tokens.espacio.sm },
  musculo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  letra: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
});
