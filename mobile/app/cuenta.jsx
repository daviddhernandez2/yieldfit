import { useState } from 'react';
import { KeyboardAvoidingView, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Campo from '@/componentes/Campo.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import { api } from '@/api/sesion.js';
import { ponerUsuario, useUsuario } from '@/datos/usuario.js';
import { guardado } from '@/sesion/index.js';
import { descanso } from '@/descanso/index.js';
import { vaciarWidget } from '@/widget/index.js';
import { URL_PRIVACIDAD, URL_SOPORTE } from '@/datos/enlaces.js';
import { tokens, fuente } from '@/tema/index.js';

// Cuenta (bloque 12): quién tiene la sesión abierta, cerrar sesión y eliminar la cuenta. El resto
// del perfil (datos, contraseña, preferencias) sigue en la web de momento.
//
// Eliminar la cuenta, como en la web (Profile/EliminarCuenta.jsx) y como pide Apple a las apps que
// dejan crear cuentas: dos pasos a propósito (un botón discreto abre el panel; el panel dice qué se
// borra y pide la contraseña). DELETE /api/auth/me ya existe y cierra la sesión en todos los
// dispositivos. Después se limpia también lo que queda en el móvil: el token, la sesión a medias,
// el descanso y el widget.

// Al salir (cerrar sesión o cuenta eliminada), nada del usuario se queda en el móvil.
const limpiarMovil = async () => {
  await guardado.olvidar();
  await descanso.terminar();
  vaciarWidget();
  ponerUsuario(null);
};

// Al inicio de sesión sin nada detrás: que "volver" no lleve a pantallas de la cuenta que ya no está.
const alLogin = () => {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/login');
};

export default function Cuenta() {
  const usuario = useUsuario();
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState('');

  const salir = async () => {
    await api.cerrarSesion().catch(() => {});
    await limpiarMovil();
    alLogin();
  };

  const eliminar = async () => {
    if (!password) return setError('Escribe tu contraseña.');
    setBorrando(true);
    setError('');
    try {
      const r = await api.pedir('/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) });
      if (r.status !== 204) {
        const datos = await r.json().catch(() => null);
        setError(datos?.message ?? 'No se ha podido eliminar la cuenta. Inténtalo de nuevo.');
        return setBorrando(false);
      }
      await api.olvidarSesion();
      await limpiarMovil();
      alLogin();
    } catch {
      setError('No se puede conectar con el servidor. Inténtalo cuando tengas conexión.');
      setBorrando(false);
    }
  };

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />
        <Text style={estilos.titulo} accessibilityRole="header">Cuenta</Text>
      </View>
      <KeyboardAvoidingView style={estilos.pantalla} behavior="padding">
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <View style={estilos.tarjeta}>
            {usuario?.nombreCompleto ? <Text style={estilos.nombre}>{usuario.nombreCompleto}</Text> : null}
            {usuario?.email ? <Text style={estilos.email}>{usuario.email}</Text> : null}
            <Text style={estilos.ayuda}>Tus datos, la contraseña y las preferencias se cambian en la web, en Perfil.</Text>
          </View>

          <Boton variante="outline" texto="Cerrar sesión" onPress={salir} anchoCompleto />
          {/* Enlaces a la web: acciones terciarias (ghost). */}
          <View style={estilos.enlaces}>
            <Boton variante="ghost" tam="sm" texto="Ayuda" onPress={() => Linking.openURL(URL_SOPORTE)} />
            <Boton variante="ghost" tam="sm" texto="Privacidad" onPress={() => Linking.openURL(URL_PRIVACIDAD)} />
          </View>

          {!abierto ? (
            <View style={estilos.eliminarCerrado}>
              <BotonEliminar texto="Eliminar mi cuenta" onPress={() => setAbierto(true)} />
            </View>
          ) : (
            <View style={estilos.panel}>
              <Text style={estilos.panelTitulo} accessibilityRole="header">Eliminar mi cuenta</Text>
              <Text style={estilos.panelTexto}>
                Se borrarán para siempre tu cuenta, tus ejercicios, rutinas, sesiones y grupos, y los fallos que hayas reportado.
                También se cerrará la sesión en todos tus dispositivos. <Text style={estilos.fuerte}>No se puede deshacer.</Text>
              </Text>
              <Campo etiqueta="Escribe tu contraseña para confirmar" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" autoFocus />
              {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
              <View style={estilos.fila}>
                <Boton
                  variante="outline"
                  texto="Cancelar"
                  estilo={estilos.crece}
                  onPress={() => {
                    setAbierto(false);
                    setPassword('');
                    setError('');
                  }}
                  desactivado={borrando}
                />
                <Boton variante="danger" texto={borrando ? 'Eliminando…' : 'Eliminar definitivamente'} onPress={eliminar} desactivado={borrando} estilo={estilos.crece} />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, color: tokens.color.text },
  contenido: { padding: tokens.espacio.md, gap: tokens.espacio.md },
  tarjeta: { padding: tokens.espacio.md, gap: tokens.espacio.xs, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.lg, color: tokens.color.text },
  email: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  ayuda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: tokens.espacio.sm },
  // Varios botones juntos: se apilan si no caben, con la acción principal arriba (GrupoBotones).
  fila: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm },
  crece: { flexGrow: 1 },
  enlaces: { flexDirection: 'row', justifyContent: 'center', gap: tokens.espacio.sm },
  eliminarCerrado: { alignItems: 'flex-end', marginTop: tokens.espacio.xl },
  panel: { gap: tokens.espacio.md, padding: tokens.espacio.md, marginTop: tokens.espacio.xl, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.dangerBorder, backgroundColor: tokens.color.surface1 },
  panelTitulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.error },
  panelTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  fuerte: { ...fuente(tokens.peso.bold) },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
