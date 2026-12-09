import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import DetalleDia from '@/historial/DetalleDia.jsx';
import FormPlanificar from '@/historial/FormPlanificar.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Lo planificado de un día en la hoja (bloque 8c), como SeccionPlan en la web:
//   - con planes: sus filas y, si el día no ha pasado, "Planificar otra rutina", que despliega el
//     formulario;
//   - sin planes y de hoy en adelante: directamente el formulario;
//   - sin planes y ya pasado: nada.
// Quien lo usa le pone key={dia}: al cambiar de día, el formulario vuelve a estar plegado.
export default function SeccionPlan({ dia, hoy, planes, sesiones, ocupado = false, onEmpezar, onMover, onQuitar, onPlanificado }) {
  const [conFormulario, setConFormulario] = useState(false);
  const sePuedePlanificar = dia >= hoy;

  if (planes.length === 0) return sePuedePlanificar ? <FormPlanificar dia={dia} onPlanificado={onPlanificado} /> : null;

  return (
    <View style={estilos.seccion}>
      <DetalleDia dia={dia} hoy={hoy} planes={planes} sesiones={sesiones} ocupado={ocupado} onEmpezar={onEmpezar} onMover={onMover} onQuitar={onQuitar} />
      {sePuedePlanificar ? (
        conFormulario ? (
          <FormPlanificar
            dia={dia}
            onPlanificado={() => {
              setConFormulario(false);
              onPlanificado();
            }}
          />
        ) : (
          <Pressable onPress={() => setConFormulario(true)} accessibilityRole="button" style={estilos.enlace} hitSlop={8}>
            <Text style={estilos.enlaceTexto}>+ Planificar otra rutina</Text>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { gap: tokens.espacio.md },
  enlace: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  enlaceTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.accent },
});
