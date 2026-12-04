import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tipoPorDefecto, tiposParaElegir } from '@compartido/ejercicios.js';
import Boton from '@/componentes/Boton.jsx';
import Campo from '@/componentes/Campo.jsx';
import Selector from '@/componentes/Selector.jsx';
import { api } from '@/api/sesion.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Mini formulario para crear un ejercicio sin salir del buscador (bloque 12c), como CrearEjercicio en
// la web. Lo abre el buscador cuando lo buscado no existe: el nombre llega ya escrito y el grupo, si
// había un chip activo. Al crearlo, avisa con onCreado(ejercicio) y quien usa el buscador lo añade
// (rutina), lo marca (grupo) o lo elige (reemplazar). Tipo por defecto y tipos bloqueados, como en la
// web (compartido/ejercicios.js).
export default function CrearEjercicio({ nombreInicial, grupoInicial, opciones, onCreado, onCancelar }) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [grupoMuscular, setGrupoMuscular] = useState(grupoInicial ?? opciones.gruposMusculares[0].value);
  const [tipo, setTipo] = useState(() => tipoPorDefecto(opciones));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const crear = async () => {
    setError('');
    setGuardando(true);
    try {
      const r = await api.pedir('/exercises', { method: 'POST', body: JSON.stringify({ nombre: nombre.trim(), grupoMuscular, tipo }) });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error(d?.details?.[0] ?? d?.message ?? 'No se ha podido crear el ejercicio.');
      onCreado(d.exercise);
    } catch (e) {
      setError(e.message || 'No se ha podido crear el ejercicio.');
      setGuardando(false);
    }
  };

  return (
    <View style={estilos.caja}>
      <ContornoCristal radio={tokens.radio.lg} />
      <Text style={estilos.titulo} accessibilityRole="header">Nuevo ejercicio</Text>
      <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} maxLength={40} autoFocus returnKeyType="done" onSubmitEditing={() => nombre.trim() && !guardando && crear()} />
      <View style={estilos.fila}>
        <Selector etiqueta="Grupo muscular" valor={grupoMuscular} opciones={opciones.gruposMusculares} onCambiar={setGrupoMuscular} />
        <Selector etiqueta="Tipo" valor={tipo} opciones={tiposParaElegir(opciones)} onCambiar={setTipo} />
      </View>
      {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
      <View style={estilos.botones}>
        <Boton variante="outline" texto="Cancelar" onPress={onCancelar} desactivado={guardando} estilo={estilos.crece} />
        <Boton texto={guardando ? 'Creando...' : 'Crear y añadir'} onPress={crear} desactivado={guardando || !nombre.trim()} estilo={estilos.crece} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: tokens.espacio.md, padding: tokens.espacio.md, marginHorizontal: MAQUETA.margen, borderRadius: tokens.radio.lg, ...estiloCristal() },
  titulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  fila: { flexDirection: 'row', gap: tokens.espacio.sm },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  // GrupoBotones: se apilan si no caben, con la acción principal arriba.
  botones: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm },
  crece: { flexGrow: 1 },
});
