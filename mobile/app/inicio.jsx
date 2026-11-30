import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import BotonPrimario from '@/componentes/BotonPrimario.jsx';
import { api } from '@/api/sesion.js';
import { tokens, fuente } from '@/tema/index.js';

// Pantalla provisional tras iniciar sesión (bloque 12a, paso 2): demuestra que la sesión funciona
// (pide /auth/me con el token de acceso, renovándolo si caducó) y deja cerrarla. En el paso 3 la
// sustituye la lista de rutinas.
export default function Inicio() {
  const [nombre, setNombre] = useState(null);

  useEffect(() => {
    api
      .pedir('/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => (datos ? setNombre(datos.user.nombreCompleto) : router.replace('/login')))
      .catch(() => router.replace('/login'));
  }, []);

  const salir = async () => {
    await api.cerrarSesion().catch(() => {});
    router.replace('/login');
  };

  return (
    <SafeAreaView style={estilos.pantalla}>
      <View style={estilos.contenido}>
        <Text style={estilos.titulo}>{nombre ? `Hola, ${nombre}` : 'Cargando…'}</Text>
        <Text style={estilos.texto}>Sesión iniciada. La lista de rutinas llega en el paso 3.</Text>
        <BotonPrimario texto="Cerrar sesión" onPress={salir} />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { flex: 1, justifyContent: 'center', padding: tokens.espacio.lg, gap: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, color: tokens.color.text },
  texto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
});
