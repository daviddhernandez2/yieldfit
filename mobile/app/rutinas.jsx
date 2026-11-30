import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import Miniatura from '@/componentes/Miniatura.jsx';
import Icono from '@/componentes/Icono.jsx';
import { api } from '@/api/sesion.js';
import { actualizarWidget, vaciarWidget } from '@/widget/index.js';
import { tokens, fuente } from '@/tema/index.js';

// Lista de rutinas (bloque 12a, paso 3): la de la web (pages/Workouts) con la Miniatura de cada
// rutina. Prueba que la app lee la API con la sesión del paso 2 y dibuja los pictogramas con los
// mismos datos de compartido/. Tocar una rutina (empezar a entrenar) llega en el 12; en el 12a, abre
// la pantalla de prueba del descanso con el móvil bloqueado (paso 4).
//
// Tarjeta como en la web y la tarjeta Miniatura: radius-lg con relleno space-md, así la Miniatura
// de 48 (radius-sm) es concéntrica con ella. Sin icono, la Miniatura vacía (icono "entrenar").

export default function Rutinas() {
  const [rutinas, setRutinas] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const r = await api.pedir('/workouts');
      if (r.status === 401) return router.replace('/login');
      if (!r.ok) throw new Error();
      setRutinas((await r.json()).workouts);
    } catch {
      setError('No se pudieron cargar las rutinas.');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // El widget de la racha se pone al día al abrir la app y cada vez que vuelve a primer plano.
  useEffect(() => {
    actualizarWidget(api);
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && actualizarWidget(api));
    return () => sub.remove();
  }, []);

  const salir = async () => {
    await api.cerrarSesion().catch(() => {});
    vaciarWidget();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.cabecera}>
        <Text style={estilos.titulo} accessibilityRole="header">Entrenamiento</Text>
        <Pressable onPress={salir} accessibilityRole="button" style={estilos.salir} hitSlop={8}>
          <Text style={estilos.salirTexto}>Cerrar sesión</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={estilos.aviso}>
          <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
          <Pressable onPress={cargar} accessibilityRole="button" style={estilos.salir}>
            <Text style={estilos.salirTexto}>Reintentar</Text>
          </Pressable>
        </View>
      ) : rutinas === null ? (
        <ActivityIndicator style={estilos.cargando} color={tokens.color.accent} accessibilityLabel="Cargando tus rutinas" />
      ) : (
        <FlatList
          data={rutinas}
          keyExtractor={(r) => r._id}
          contentContainerStyle={estilos.lista}
          ListEmptyComponent={<Text style={estilos.vacio}>Aún no tienes rutinas. Créalas en la web.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [estilos.tarjeta, pressed && estilos.pulsada]}
              onPress={() => router.push({ pathname: '/descanso', params: { rutina: item.nombre } })}
              accessibilityRole="button"
              accessibilityLabel={`${item.nombre}: probar el descanso`}
            >
              <Miniatura id={pictogramaDeRutina(item.icono)} tam={48} />
              <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
              <Icono nombre="adelante" tam={20} />
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  salir: { minHeight: 48, justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border },
  salirTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  lista: { paddingHorizontal: tokens.espacio.md, paddingBottom: tokens.espacio.xl, gap: tokens.espacio.sm },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    // space-md con radius-lg: la Miniatura (radius-sm) queda concéntrica.
    padding: tokens.espacio.md,
    paddingRight: tokens.espacio.lg,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
  },
  pulsada: { backgroundColor: tokens.color.surface2 },
  nombre: { ...fuente(tokens.peso.medium), flex: 1, fontSize: tokens.letra.base, color: tokens.color.text },
  aviso: { padding: tokens.espacio.md, gap: tokens.espacio.md, alignItems: 'flex-start' },
  error: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.error },
  cargando: { marginTop: tokens.espacio.xl },
  vacio: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted, padding: tokens.espacio.md },
});
