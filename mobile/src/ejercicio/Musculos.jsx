import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { LIMITES_MUSCULOS, alternarMusculo, estadoMusculo, etiquetaCorta, mapaLleno, mismosMusculos } from '@compartido/musculos.js';
import { e } from './estilos.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

const TEXTO_ESTADO = { primario: 'primario', secundario: 'secundario' };

// Un chip P/S de 36 px (zona táctil de 48 con hitSlop): la letra dentro, nunca solo el color. P
// rellena sobre color-accent-medium; S con contorno sobre color-accent-soft. Con onPress es un botón
// (el editor); sin él, de solo lectura (el mapa).
function ChipMusculo({ label, estado, onPress, bloqueado }) {
  const marca = (
    <View style={[estilos.marca, estado === 'primario' && estilos.marcaP, estado === 'secundario' && estilos.marcaS]}>
      <Text style={[estilos.marcaTexto, estado === 'primario' && estilos.marcaTextoP, estado === 'secundario' && estilos.textoS]}>
        {estado === 'primario' ? 'P' : estado === 'secundario' ? 'S' : ''}
      </Text>
    </View>
  );
  const estilo = [estilos.chip, estado === 'primario' && estilos.chipP, estado === 'secundario' && estilos.chipS, bloqueado && estilos.bloqueado];
  const texto = <Text style={[estilos.chipTexto, estado === 'secundario' && estilos.textoS]}>{etiquetaCorta(label)}</Text>;
  if (!onPress) {
    return <View style={estilo} accessible accessibilityLabel={`${TEXTO_ESTADO[estado]}: ${label}`}>{marca}{texto}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${TEXTO_ESTADO[estado] ?? 'sin marcar'}`}
      accessibilityState={{ disabled: Boolean(bloqueado) }}
      style={({ pressed }) => [...estilo, pressed && estilos.pulsado]}
    >
      {marca}
      {texto}
    </Pressable>
  );
}

// El mapa: los propios chips de los músculos marcados, en Primarios y Secundarios (v3.1).
function Mapa({ musculos, opciones }) {
  const fila = (titulo, estado) => {
    const de = opciones.filter((o) => estadoMusculo(musculos, o.value) === estado);
    if (de.length === 0) return null;
    return (
      <View>
        <Text style={e.metrica} accessibilityRole="header">{titulo}</Text>
        <View style={estilos.chips}>{de.map((o) => <ChipMusculo key={o.value} label={o.label} estado={estado} />)}</View>
      </View>
    );
  };
  return <View style={estilos.mapa}>{fila('Primarios', 'primario')}{fila('Secundarios', 'secundario')}</View>;
}

const Contador = ({ musculos }) => (
  <Text style={[e.contador, mapaLleno(musculos) && estilos.tope]}>{musculos.length}/{LIMITES_MUSCULOS.totalMax}</Text>
);

// Músculos (bloque 13b, D2; v3.1), como SeccionMusculos en la web. El mapa son los chips marcados;
// en Pro, "Editar" abre todos por zonas (abiertos de entrada al crear). El toque cíclico (sin
// marcar → P → S → sin marcar), con sus límites y avisos, es de compartido/musculos.js. Lite: solo
// el mapa. `conMovimiento` añade la línea que lleva a "Qué trabaja", en la Ficha.
export default function Musculos({ musculos, opciones, onChange, musculosPreset, grupo, lite, editarDeEntrada = false, conMovimiento = false }) {
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(editarDeEntrada);
  const delPreset = musculosPreset !== null && musculosPreset !== undefined;
  const cambiados = delPreset && !mismosMusculos(musculos, musculosPreset);
  const vacio = musculos.length === 0 ? (
    <Text style={e.nota}>Sin músculos, sus series cuentan en su grupo muscular ({grupo}). Añádelos para ver el volumen por músculo.</Text>
  ) : null;

  if (lite) {
    return (
      <View style={e.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        <View style={e.cabecera}>
          <Text style={e.titulo} accessibilityRole="header">Músculos</Text>
          <Contador musculos={musculos} />
        </View>
        {vacio ?? <Mapa musculos={musculos} opciones={opciones} />}
        <Text style={e.ayuda}>{delPreset && !cambiados ? 'Los del preset. ' : ''}En Pro puedes cambiarlos y ver de qué movimiento salen.</Text>
      </View>
    );
  }

  const tocar = (musculo) => {
    const r = alternarMusculo(musculos, musculo);
    setAviso(r.aviso ?? '');
    if (!r.aviso) onChange(r.musculos);
  };

  // Los chips por zona, en el orden de la lista del servidor.
  const zonas = [];
  for (const o of opciones) {
    const zona = zonas.find((z) => z.nombre === o.zona);
    if (zona) zona.musculos.push(o);
    else zonas.push({ nombre: o.zona, musculos: [o] });
  }
  const lleno = mapaLleno(musculos);

  return (
    <View style={e.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={e.cabecera}>
        <Text style={e.titulo} accessibilityRole="header">Músculos</Text>
        <View style={e.acciones}>
          <Contador musculos={musculos} />
          {!editarDeEntrada ? (
            <Boton variante="ghost" tam="sm" texto={editando ? 'Listo' : 'Editar'} onPress={() => { setEditando((x) => !x); setAviso(''); }} />
          ) : null}
        </View>
      </View>

      {editando ? (
        <View style={estilos.editor}>
          {zonas.map((zona) => (
            <View key={zona.nombre}>
              <Text style={e.metrica} accessibilityRole="header">{zona.nombre}</Text>
              <View style={estilos.chips}>
                {zona.musculos.map((o) => {
                  const estado = estadoMusculo(musculos, o.value);
                  return <ChipMusculo key={o.value} label={o.label} estado={estado} bloqueado={lleno && !estado} onPress={() => tocar(o.value)} />;
                })}
              </View>
            </View>
          ))}
          <Text style={e.ayuda}>Toca un músculo: P primario (cada serie cuenta 1); otra vez, S secundario (0,5); otra, lo quitas.</Text>
        </View>
      ) : (
        vacio ?? <Mapa musculos={musculos} opciones={opciones} />
      )}

      {aviso ? <Text style={estilos.aviso} accessibilityRole="alert" accessibilityLiveRegion="polite">{aviso}</Text> : null}
      {editando ? vacio : null}

      {cambiados ? (
        <View style={e.filaEntre}>
          <Text style={e.ayuda}>Cambiados respecto al preset</Text>
          <Boton variante="ghost" tam="sm" texto="Volver a los del preset" onPress={() => { setAviso(''); onChange(musculosPreset); }} />
        </View>
      ) : null}
      {conMovimiento ? <Text style={e.ayuda}>De qué movimiento salen los del preset: en la Ficha, «Qué trabaja».</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  mapa: { gap: tokens.espacio.md },
  editor: { gap: tokens.espacio.md, paddingTop: tokens.espacio.md, borderTopWidth: 1, borderTopColor: tokens.color.border },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingLeft: tokens.espacio.sm, paddingRight: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  chipP: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentMedium },
  chipS: { borderColor: tokens.color.borderAccent, backgroundColor: tokens.color.accentSoft },
  bloqueado: { opacity: 0.45 },
  pulsado: { transform: [{ scale: 0.98 }] },
  chipTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  textoS: { color: tokens.color.accent },
  marca: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong },
  marcaP: { borderWidth: 0, backgroundColor: tokens.color.accent },
  marcaS: { borderStyle: 'solid', borderColor: tokens.color.accent },
  marcaTexto: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.text },
  marcaTextoP: { color: tokens.color.surface0 },
  tope: { color: tokens.color.accent },
  aviso: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
