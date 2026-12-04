import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { hayCambios } from '@compartido/cambios.js';
import { MENSAJE_BORRAR_EJERCICIO, tiposParaElegir, tituloBorrarEjercicio } from '@compartido/ejercicios.js';
import { tipoDisponible } from '@compartido/opciones.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Campo from '@/componentes/Campo.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Selector from '@/componentes/Selector.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { useAvisoSalir } from '@/formularios/avisoSalir.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { FondoLuz } from '@/componentes/Cristal.jsx';

// Crear y editar un ejercicio (bloque 12c, paso 6): el ExerciseForm de la web. /ejercicio para uno
// nuevo y /ejercicio?id=… para editarlo. Nombre, grupo muscular y tipo (los de cardio se ven pero no
// se eligen todavía) y, al editar, "Eliminar ejercicio" con el texto de la web. Si el ejercicio ya
// era de un tipo bloqueado, se avisa. Salir con cambios sin guardar pregunta antes.
const NUEVO = { nombre: '', grupoMuscular: 'Pecho', tipo: 'Pesas libres' };

export default function Ejercicio() {
  const { id } = useLocalSearchParams();
  const editando = Boolean(id);
  const opciones = useOpciones();
  const [form, setForm] = useState(NUEVO);
  const [cargado, setCargado] = useState(!editando);
  const [tipoOriginal, setTipoOriginal] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [inicial, setInicial] = useState(editando ? null : NUEVO);
  const aviso = useAvisoSalir(hayCambios(inicial, form));

  useEffect(() => {
    if (!editando) return;
    (async () => {
      try {
        const r = await api.pedir(`/exercises/${id}`);
        if (!r.ok) throw new Error();
        const { exercise } = await r.json();
        const datos = { nombre: exercise.nombre, grupoMuscular: exercise.grupoMuscular, tipo: exercise.tipo };
        setForm(datos);
        setInicial(datos);
        setTipoOriginal(exercise.tipo);
      } catch {
        setError('Error al cargar el ejercicio.');
      } finally {
        setCargado(true);
      }
    })();
  }, [id, editando]);

  const poner = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const guardar = async () => {
    setError('');
    setGuardando(true);
    try {
      const r = await api.pedir(editando ? `/exercises/${id}` : '/exercises', { method: editando ? 'PUT' : 'POST', body: JSON.stringify(form) });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.details?.[0] ?? d?.message ?? 'Error al guardar.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al guardar.');
      setGuardando(false);
    }
  };

  const borrar = async () => {
    const ok = await preguntar({
      titulo: tituloBorrarEjercicio(form.nombre),
      mensaje: MENSAJE_BORRAR_EJERCICIO,
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const r = await api.pedir(`/exercises/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'Error al eliminar.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (e) {
      setError(e.message || 'Error al eliminar.');
      setGuardando(false);
    }
  };

  const listo = cargado && opciones;
  const bloqueado = tipoOriginal !== null && opciones && !tipoDisponible(opciones, tipoOriginal);

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right', 'bottom']}>
      {/* El fondo de luz detrás del cristal (paso 10). */}
      <FondoLuz />
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de ejercicios" onPress={() => router.back()} />
        <Text style={estilos.titulo} accessibilityRole="header">{editando ? 'Editar ejercicio' : 'Nuevo ejercicio'}</Text>
      </View>
      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        {!listo ? (
          <ZonaCarga etiqueta="Cargando el ejercicio" estilo={estilos.contenido}>
            <Esqueleto forma="bloque" alto={72} />
            <Esqueleto forma="bloque" alto={72} />
            <Esqueleto forma="bloque" alto={72} />
          </ZonaCarga>
        ) : (
          <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
            <Campo etiqueta="Nombre" value={form.nombre} onChangeText={poner('nombre')} maxLength={40} placeholder="p.ej. Press banca con barra" autoFocus={!editando} />
            <View style={estilos.campoSolo}>
              <Selector etiqueta="Grupo muscular" valor={form.grupoMuscular} opciones={opciones.gruposMusculares} onCambiar={poner('grupoMuscular')} />
            </View>
            {bloqueado ? (
              <Text style={estilos.aviso} accessibilityRole="text">
                Los ejercicios de cardio estarán disponibles próximamente: todavía no se pueden registrar en una sesión. Puedes renombrarlo o cambiarle el tipo.
              </Text>
            ) : null}
            <View style={estilos.campoSolo}>
              <Selector etiqueta="Tipo" valor={form.tipo} opciones={tiposParaElegir(opciones)} onCambiar={poner('tipo')} />
            </View>
            {editando ? (
              <View style={estilos.eliminar}>
                <BotonEliminar texto="Eliminar ejercicio" onPress={borrar} desactivado={guardando} />
              </View>
            ) : null}
          </ScrollView>
        )}
        <View style={estilos.pie}>
          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <Boton tam="lg" anchoCompleto texto={guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear ejercicio'} onPress={guardar} desactivado={!listo || guardando || !form.nombre.trim()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.xl, color: tokens.color.text },
  contenido: { gap: tokens.espacio.lg, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen },
  campoSolo: { flexDirection: 'row' },
  aviso: { ...fuente(), padding: tokens.espacio.md, fontSize: tokens.letra.sm, lineHeight: 20, color: tokens.color.text, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  eliminar: { alignItems: 'flex-end', marginTop: tokens.espacio.xl },
  pie: { gap: tokens.espacio.sm, paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgGlass },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
