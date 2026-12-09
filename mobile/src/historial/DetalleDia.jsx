import { StyleSheet, Text, View } from 'react-native';
import { estadoPlan } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import Boton from '@/componentes/Boton.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import Play from '@/historial/Play.jsx';
import { tokens, fuente } from '@/tema/index.js';

const ESTADO = { planificado: 'Planificado', nohecho: 'No hecho', hecho: 'Hecho' };

// Lo planificado de un día (bloque 8c), como DetalleDia en la web: cada plan con su estado y lo que se
// puede hacer con él: empezar (solo hoy), mover o quitar. Un plan ya hecho solo se ve. Solo presenta;
// las acciones las hace quien lo usa.
// Props: dia, hoy, planes, sesiones (las de ese día), ocupado, onEmpezar, onMover, onQuitar.
export default function DetalleDia({ dia, hoy, planes, sesiones, ocupado = false, onEmpezar, onMover, onQuitar }) {
  return (
    <View style={estilos.planes}>
      {planes.map((plan) => {
        const estado = estadoPlan(plan, sesiones, hoy);
        return (
          <View key={plan._id} style={estilos.plan}>
            <View style={estilos.fila}>
              <Miniatura id={null} tam={40} />
              <View style={estilos.texto}>
                <Text style={[estilos.nombre, estado === 'nohecho' && estilos.atenuado]} numberOfLines={1}>{plan.nombre}</Text>
                <Text style={estilos.dato}>{contar(plan.numEjercicios, 'ejercicio', 'ejercicios')}</Text>
              </View>
              <Text style={[estilos.estado, estilos[estado]]}>{ESTADO[estado]}</Text>
            </View>
            {plan.nota ? <Text style={estilos.nota}>{plan.nota}</Text> : null}
            {estado !== 'hecho' ? (
              <View style={estilos.acciones}>
                {dia === hoy ? (
                  <Boton texto="Empezar" etiqueta={`Empezar ${plan.nombre}`} onPress={() => onEmpezar(plan)} desactivado={ocupado} anchoCompleto delante={(color) => <Play color={color} />} />
                ) : null}
                <View style={estilos.grupo}>
                  <View style={estilos.mitad}>
                    <Boton variante="outline" texto="Mover" onPress={() => onMover(plan)} desactivado={ocupado} anchoCompleto />
                  </View>
                  <View style={estilos.mitad}>
                    <Boton variante="danger" texto="Quitar" onPress={() => onQuitar(plan)} desactivado={ocupado} anchoCompleto />
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  planes: { gap: tokens.espacio.lg },
  plan: { gap: tokens.espacio.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    padding: tokens.espacio.sm,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
    backgroundColor: tokens.color.surface1,
  },
  texto: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  atenuado: { color: tokens.color.textMuted },
  dato: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  // Estado: planificado con borde discontinuo y neutro; no hecho, gris; hecho, verde. Nunca rojo.
  estado: { ...fuente(tokens.peso.medium), overflow: 'hidden', paddingHorizontal: tokens.espacio.sm, paddingVertical: 2, borderRadius: tokens.radio.pill, fontSize: tokens.letra.xs },
  planificado: { borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.textMuted, color: tokens.color.text },
  nohecho: { backgroundColor: tokens.color.surface3, color: tokens.color.textMuted },
  hecho: { borderWidth: 1, borderColor: tokens.color.accentMedium, backgroundColor: tokens.color.accentSoft, color: tokens.color.accent },
  nota: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  acciones: { gap: tokens.espacio.sm },
  grupo: { flexDirection: 'row', gap: tokens.espacio.sm },
  mitad: { flex: 1 },
});
