import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { moverMes, nombreDelMes, rejillaDelMes } from '@compartido/calendario.js';
import { fechaLarga } from '@compartido/planificador.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import { tokens, fuente } from '@/tema/index.js';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

// El mes para elegir a qué día se mueve un plan (bloque 8c), como ElegirDia en la web. Solo se pueden
// elegir días de hoy en adelante; los pasados salen atenuados, y el día que tiene ahora, con el aro
// discontinuo.
// Props: hoy y desde ('AAAA-MM-DD'), elegido, onElegir(dia).
export default function ElegirDia({ hoy, desde, elegido, onElegir }) {
  const inicio = desde > hoy ? desde : hoy;
  const [mes, setMes] = useState({ anio: Number(inicio.slice(0, 4)), mes: Number(inicio.slice(5, 7)) - 1 });
  const enElMesDeHoy = mes.anio === Number(hoy.slice(0, 4)) && mes.mes === Number(hoy.slice(5, 7)) - 1;
  const semanas = rejillaDelMes(mes.anio, mes.mes);

  return (
    <View style={estilos.elegir}>
      <View style={estilos.nav}>
        <BotonIcono icono="atras" etiqueta="Mes anterior" onPress={() => setMes((m) => moverMes(m, -1))} desactivado={enElMesDeHoy} />
        <Text style={estilos.mes}>{conMayuscula(nombreDelMes(mes.anio, mes.mes))}</Text>
        <BotonIcono icono="adelante" etiqueta="Mes siguiente" onPress={() => setMes((m) => moverMes(m, 1))} />
      </View>
      <View style={estilos.fila}>
        {DIAS_SEMANA.map((d) => (
          <Text key={d} style={[estilos.celda, estilos.semana]} accessibilityElementsHidden>{d}</Text>
        ))}
      </View>
      {semanas.map((semana, s) => (
        <View key={s} style={estilos.fila}>
          {semana.map((c, i) => {
            if (!c) return <View key={`h-${i}`} style={estilos.celda} />;
            const bloqueado = c.dia < hoy || c.dia === desde;
            const esElegido = c.dia === elegido;
            return (
              <Pressable
                key={c.dia}
                onPress={() => onElegir(c.dia)}
                disabled={bloqueado}
                accessibilityRole="button"
                accessibilityLabel={fechaLarga(c.dia)}
                accessibilityState={{ disabled: bloqueado, selected: esElegido }}
                style={estilos.celda}
              >
                <View style={[estilos.circulo, c.dia === desde && estilos.actual, esElegido && estilos.elegido]}>
                  <Text style={[estilos.numero, c.dia < hoy && estilos.pasado]}>{c.numero}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  elegir: { gap: tokens.espacio.xs },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: tokens.espacio.xs },
  mes: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  fila: { flexDirection: 'row' },
  celda: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  semana: { ...fuente(tokens.peso.medium), height: 24, textAlign: 'center', fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  circulo: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', borderRadius: tokens.radio.pill },
  actual: { borderStyle: 'dashed', borderColor: tokens.color.textMuted },
  elegido: { borderStyle: 'solid', borderWidth: 2, borderColor: tokens.color.text },
  numero: { ...fuente(), fontSize: tokens.letra.base, fontVariant: ['tabular-nums'], color: tokens.color.text },
  pasado: { opacity: 0.3 },
});
