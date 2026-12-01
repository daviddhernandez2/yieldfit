import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Host, DatePicker } from '@expo/ui/swift-ui';
import { construirRegistro, FORMULARIO_REGISTRO_VACIO, OPCIONES_GENERO, obligatoriosRellenos, validarRegistro } from '@compartido/registro.js';
import Campo from '@/componentes/Campo.jsx';
import Boton from '@/componentes/Boton.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import { api } from '@/api/sesion.js';
import { ponerUsuario } from '@/datos/usuario.js';
import { URL_PRIVACIDAD } from '@/datos/enlaces.js';
import { tokens, fuente } from '@/tema/index.js';

// Crear cuenta (bloque 12), como el registro de la web: los mismos campos, la misma validación y
// lo mismo que se envía (compartido/registro.js). El servidor clona los ejercicios de ejemplo y
// abre la sesión en el mismo paso (modo móvil: el token de renovación va al Keychain).
//
// La fecha de nacimiento usa el selector de fechas del sistema (SwiftUI, de @expo/ui, que ya está
// instalado para la Live Activity): en el móvil es más cómodo que escribirla.
// Antes de dar sus datos, el enlace a la nota de privacidad (la de la web).

// La fecha del selector (Date) a "AAAA-MM-DD", que es lo que envía la web.
const aTexto = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HOY = new Date();

export default function Registro() {
  const [f, setF] = useState(FORMULARIO_REGISTRO_VACIO);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (nombre) => (valor) => setF((actual) => ({ ...actual, [nombre]: valor }));

  const crear = async () => {
    setError('');
    const motivo = validarRegistro(f);
    if (motivo) return setError(motivo);
    setEnviando(true);
    try {
      const r = await api.registrarse(construirRegistro(f));
      if (!r.ok) return setError(r.mensaje);
      ponerUsuario(r.user);
      router.replace('/rutinas');
    } catch {
      setError('No se puede conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al inicio de sesión" onPress={() => router.back()} />
      </View>
      <KeyboardAvoidingView style={estilos.pantalla} behavior="padding">
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <Text style={estilos.titulo} accessibilityRole="header">Crear cuenta</Text>
          <Text style={estilos.subtitulo}>Empieza a registrar tu progreso</Text>

          <Campo etiqueta="Email" value={f.email} onChangeText={campo('email')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" />
          <Campo etiqueta="Contraseña" value={f.password} onChangeText={campo('password')} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          <Campo etiqueta="Confirmar contraseña" value={f.passwordConfirm} onChangeText={campo('passwordConfirm')} secureTextEntry textContentType="newPassword" />
          <Campo etiqueta="Nombre completo" value={f.nombreCompleto} onChangeText={campo('nombreCompleto')} autoComplete="name" textContentType="name" />

          <View style={estilos.fecha}>
            <Text style={estilos.etiqueta}>Fecha de nacimiento</Text>
            {/* El selector del sistema siempre enseña una fecha: hasta que se toca "Elegir fecha" no
                se muestra, para que no parezca elegida una que no lo está. */}
            {f.fechaNacimiento ? (
              <Host matchContents colorScheme="dark">
                <DatePicker
                  selection={new Date(`${f.fechaNacimiento}T12:00:00`)}
                  range={{ end: HOY }}
                  displayedComponents={['date']}
                  onDateChange={(d) => campo('fechaNacimiento')(aTexto(d))}
                />
              </Host>
            ) : (
              <Boton variante="outline" texto="Elegir fecha" etiqueta="Elegir la fecha de nacimiento" onPress={() => campo('fechaNacimiento')(aTexto(new Date(HOY.getFullYear() - 25, 0, 1)))} />
            )}
          </View>

          <View style={estilos.fila}>
            <View style={estilos.mitad}>
              <Campo etiqueta="Peso (kg)" value={f.peso} onChangeText={campo('peso')} keyboardType="decimal-pad" placeholder="Opcional" />
            </View>
            <View style={estilos.mitad}>
              <Campo etiqueta="Altura (cm)" value={f.altura} onChangeText={campo('altura')} keyboardType="number-pad" placeholder="Opcional" />
            </View>
          </View>

          <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel="Género (opcional)">
            <Text style={estilos.etiqueta}>Género <Text style={estilos.opcional}>(opcional)</Text></Text>
            <View style={estilos.opciones}>
              {OPCIONES_GENERO.map((o) => {
                const elegida = f.genero === o.value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => campo('genero')(elegida ? '' : o.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: elegida }}
                    style={[estilos.opcion, elegida && estilos.opcionElegida]}
                  >
                    <Text style={[estilos.opcionTexto, elegida && estilos.opcionTextoElegida]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}

          <Text style={estilos.privacidad}>
            Qué datos se guardan y para qué:{' '}
            <Text style={estilos.enlace} accessibilityRole="link" onPress={() => Linking.openURL(URL_PRIVACIDAD)}>
              Privacidad
            </Text>
          </Text>

          <Boton texto={enviando ? 'Creando cuenta…' : 'Crear cuenta'} onPress={crear} desactivado={enviando || !obligatoriosRellenos(f)} anchoCompleto />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { paddingHorizontal: tokens.espacio.md, paddingTop: tokens.espacio.sm },
  contenido: { padding: tokens.espacio.lg, paddingTop: tokens.espacio.sm, gap: tokens.espacio.md },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted, marginBottom: tokens.espacio.sm },
  // Como la etiqueta de Campo, para que todas se vean iguales.
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcional: { color: tokens.color.textMuted },
  fecha: { gap: tokens.espacio.xs, alignItems: 'flex-start' },
  fila: { flexDirection: 'row', gap: tokens.espacio.md },
  mitad: { flex: 1, minWidth: 0 },
  grupo: { gap: tokens.espacio.xs },
  opciones: { flexDirection: 'row', gap: tokens.espacio.sm },
  // RadioGroup del design system: píldoras táctiles del mismo ancho, de 48 de alto.
  opcion: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.border },
  opcionElegida: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  opcionTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcionTextoElegida: { color: tokens.color.accent },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  privacidad: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  enlace: { color: tokens.color.accent, textDecorationLine: 'underline' },
});
