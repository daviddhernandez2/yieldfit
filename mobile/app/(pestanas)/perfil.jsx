import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import PantallaPestana from '@/componentes/CabeceraApp.jsx';
import { router, useLocalSearchParams } from 'expo-router';
import Campo from '@/componentes/Campo.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import { api } from '@/api/sesion.js';
import { ponerUsuario, useUsuario } from '@/datos/usuario.js';
import { guardado } from '@/sesion/index.js';
import { descanso } from '@/descanso/index.js';
import { panelAbierto } from '@/sesion/panelAbierto.js';
import { plegadas } from '@/carpetas/plegadas.js';
import { vaciarWidget } from '@/widget/index.js';
import { URL_PRIVACIDAD, URL_SOPORTE } from '@/datos/enlaces.js';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { formatFechaNacimiento, handleDe, inicialesDe, textoGenero } from '@compartido/perfil.js';
import CambiarContrasena from '@/perfil/CambiarContrasena.jsx';
import PreferenciaEsfuerzo from '@/perfil/PreferenciaEsfuerzo.jsx';
import PreferenciaModo from '@/perfil/PreferenciaModo.jsx';
import PesoCorporal from '@/perfil/PesoCorporal.jsx';
import { p } from '@/perfil/estilos.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { ContornoCristal } from '@/componentes/Cristal.jsx';

// Perfil (bloque 12, "Cuenta"; desde el 12c, la página Profile de la web): arriba, el avatar con las
// iniciales, el nombre, el @usuario y el modo, Lite o Pro (13b); los datos personales con "Cerrar
// sesión"; el peso corporal con su historial (13b, D4); el entrenamiento; cambiar la contraseña; ayuda, reportar un fallo y privacidad; y, al final, eliminar la
// cuenta. Las cuentas del avatar y los datos, en compartido/perfil.js.
//
// Reportar un fallo: en la cabecera de la app (CabeceraApp), en todas las pestañas.
//
// Eliminar la cuenta, como en la web (Profile/EliminarCuenta.jsx) y como pide Apple a las apps que
// dejan crear cuentas: dos pasos a propósito (un botón discreto abre el panel; el panel dice qué se
// borra y pide la contraseña). DELETE /api/auth/me ya existe y cierra la sesión en todos los
// dispositivos. Después se limpia también lo que queda en el móvil: el token, la sesión a medias,
// el descanso y el widget.

// Al salir (cerrar sesión o cuenta eliminada), nada del usuario se queda en el móvil.
const limpiarMovil = async () => {
  await guardado.olvidarBandeja(); // antes de ponerUsuario(null): borra lo de este usuario
  await guardado.olvidar();
  await descanso.terminar();
  await panelAbierto.olvidar();
  await plegadas.olvidar();
  vaciarWidget();
  ponerUsuario(null);
};

// A la portada sin nada detrás (como la web, que vuelve a la de inicio): que "volver" no lleve a
// pantallas de la cuenta que ya no está.
const alLogin = () => {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/portada');
};

export default function Perfil() {
  const usuario = useUsuario();
  const hueco = useHuecoBarra();

  // Desde el widget Peso corporal de Inicio (13e) se llega con ?ir=peso: se baja hasta la tarjeta,
  // dejándola justo bajo la cabecera (que tapa `arriba` px). La posición la da su onLayout; puede
  // llegar antes o después del parámetro, así que se intenta en los dos momentos. Luego se quita el
  // parámetro, para que volver a Perfil desde la barra no baje otra vez.
  const { ir } = useLocalSearchParams();
  const scroll = useRef(null);
  const yPeso = useRef(null);
  const arribaRef = useRef(0);
  const bajarAPeso = useCallback(() => {
    if (ir !== 'peso' || yPeso.current === null) return;
    scroll.current?.scrollTo({ y: Math.max(0, yPeso.current - arribaRef.current - tokens.espacio.md), animated: true });
    router.setParams({ ir: undefined });
  }, [ir]);
  useEffect(bajarAPeso, [bajarAPeso]);
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState('');

  // Cerrar sesión borra lo guardado en el móvil, también el entreno a medias y los que esperan en la
  // bandeja: si los hay, se pregunta antes (como en la web).
  const pedirSalir = async () => {
    const g = await guardado.leer();
    if (g?.sesion) {
      const ok = await preguntar({
        titulo: 'Entreno sin terminar',
        mensaje: 'Tienes un entreno sin terminar. Si cierras sesión se perderá. ¿Cerrar sesión igualmente?',
        botones: [
          { texto: 'Cancelar', variante: 'outline', valor: false },
          { texto: 'Cerrar sesión', variante: 'danger', valor: true },
        ],
      });
      if (!ok) return;
    }
    // Entrenos sin subir (bloque 14): cerrar sesión los borra del móvil, así que también se pregunta.
    const n = guardado.estado().porSubir.length;
    if (n > 0) {
      const ok = await preguntar({
        titulo: n === 1 ? 'Un entreno sin subir' : `${n} entrenos sin subir`,
        mensaje: `${n === 1 ? 'Tienes un entreno que aún no se ha subido' : `Tienes ${n} entrenos que aún no se han subido`}. Si cierras sesión ahora, se borrarán del móvil. Espera a tener conexión para no perderlos. ¿Cerrar sesión igualmente?`,
        botones: [
          { texto: 'Cancelar', variante: 'outline', valor: false },
          { texto: 'Cerrar sesión', variante: 'danger', valor: true },
        ],
      });
      if (!ok) return;
    }
    salir();
  };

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
    // La cabecera de la app (CabeceraApp): en Perfil no hay acción a la izquierda.
    <PantallaPestana ruta="/perfil">
      {({ arriba, alDesplazar }) => {
        arribaRef.current = arriba; // lo que tapa la cabecera, para bajar hasta el peso
        return (
      <KeyboardAvoidingView style={estilos.pantalla} behavior="padding">
        <ScrollView ref={scroll} onScroll={alDesplazar} scrollEventThrottle={16} contentContainerStyle={[estilos.contenido, { paddingTop: arriba, paddingBottom: hueco }]} keyboardShouldPersistTaps="handled">
          {/* Identidad: avatar con las iniciales, nombre y @usuario. */}
          <View style={estilos.identidad}>
            <View style={estilos.avatar}>
              <Text style={estilos.iniciales}>{inicialesDe(usuario?.nombreCompleto)}</Text>
            </View>
            <Text style={estilos.nombre} accessibilityRole="header">{usuario?.nombreCompleto}</Text>
            <Text style={estilos.handle}>{handleDe(usuario?.email)}</Text>
            <PreferenciaModo />
          </View>

          <View style={p.seccion}>
            <ContornoCristal radio={tokens.radio.lg} />
            <View style={p.cabecera}>
              <Text style={p.titulo} accessibilityRole="header">Datos personales</Text>
            </View>
            <View style={estilos.datos}>
              {[
                ['Email', usuario?.email ?? '—'],
                ['Fecha de nacimiento', formatFechaNacimiento(usuario?.fechaNacimiento)],
                ['Género', textoGenero(usuario?.genero)],
                ['Altura', usuario?.altura ? `${usuario.altura} cm` : '—'],
              ].map(([clave, valor], i, filas) => (
                <View key={clave} style={[estilos.dato, i === filas.length - 1 && estilos.ultimo]}>
                  <Text style={estilos.clave}>{clave}</Text>
                  <Text style={estilos.valor} numberOfLines={1}>{valor}</Text>
                </View>
              ))}
            </View>
            <View style={estilos.derecha}>
              <BotonEliminar texto="Cerrar sesión" onPress={pedirSalir} />
            </View>
          </View>

          {/* El peso sale de "Datos personales" y tiene su tarjeta (13b). */}
          <View
            onLayout={(ev) => {
              yPeso.current = ev.nativeEvent.layout.y;
              bajarAPeso();
            }}
          >
            <PesoCorporal />
          </View>
          <PreferenciaEsfuerzo />
          <CambiarContrasena />

          {/* Ayuda y privacidad: acciones terciarias (ghost). Reportar un fallo, en la cabecera. */}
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
        );
      }}
    </PantallaPestana>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  contenido: { paddingVertical: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, gap: MAQUETA.secciones },
  identidad: { alignItems: 'center', gap: tokens.espacio.sm, paddingTop: tokens.espacio.md, paddingBottom: tokens.espacio.md },
  // El avatar: 100 px, verde al 12 % con las iniciales en verde (como en la web).
  avatar: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, backgroundColor: 'rgba(62, 248, 126, 0.12)' },
  iniciales: { ...fuente(tokens.peso.bold), fontSize: 32, color: tokens.color.accent },
  nombre: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, color: tokens.color.text },
  handle: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
  // 8 entre filas, como .detailsList de la web.
  datos: { gap: tokens.espacio.sm },
  dato: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.md, paddingVertical: tokens.espacio.sm, borderBottomWidth: 1, borderBottomColor: tokens.color.border },
  ultimo: { borderBottomWidth: 0 },
  clave: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  valor: { ...fuente(tokens.peso.medium), flexShrink: 1, textAlign: 'right', fontSize: tokens.letra.base, color: tokens.color.text },
  derecha: { alignItems: 'flex-end' },
  // Varios botones juntos: se apilan si no caben, con la acción principal arriba (GrupoBotones).
  fila: { flexDirection: 'row', flexWrap: 'wrap-reverse', gap: tokens.espacio.sm },
  crece: { flexGrow: 1 },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: tokens.espacio.xs },
  eliminarCerrado: { alignItems: 'flex-end', marginTop: tokens.espacio.xl },
  panel: { gap: tokens.espacio.md, padding: tokens.espacio.md, marginTop: tokens.espacio.xl, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.dangerBorder, backgroundColor: tokens.color.surface1 },
  panelTitulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.error },
  panelTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  fuerte: { ...fuente(tokens.peso.bold) },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
