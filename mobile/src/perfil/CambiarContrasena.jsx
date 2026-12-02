import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CONTRASENA_MINIMO, errorCambioContrasena } from '@compartido/registro.js';
import Boton from '@/componentes/Boton.jsx';
import Campo from '@/componentes/Campo.jsx';
import { api } from '@/api/sesion.js';
import { ponerUsuario } from '@/datos/usuario.js';
import { p } from './estilos.js';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { tokens } from '@/tema/index.js';

// "Cambiar contraseña" en Perfil (bloque 12c), como CambiarContrasena en la web. Pide la actual y la
// nueva dos veces, con las comprobaciones de la web (compartido/registro.js). Al cambiarla, el
// servidor cierra la sesión en los demás dispositivos y este sigue dentro con su token nuevo
// (api.cambiarContrasena lo guarda en el Keychain).
export default function CambiarContrasena() {
  const [abierto, setAbierto] = useState(false);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState(false);

  const cerrar = () => {
    setAbierto(false);
    setActual('');
    setNueva('');
    setRepetida('');
    setError('');
  };

  const guardar = async () => {
    const fallo = errorCambioContrasena({ actual, nueva, repetida });
    if (fallo) return setError(fallo);
    setGuardando(true);
    setError('');
    try {
      const r = await api.cambiarContrasena(actual, nueva);
      if (!r.ok) throw new Error(r.mensaje);
      if (r.user) ponerUsuario(r.user);
      cerrar();
      setHecho(true);
    } catch (e) {
      setError(e.message || 'No se ha podido cambiar la contraseña. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
    return undefined;
  };

  return (
    <View style={p.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <View style={p.cabecera}>
        <Text style={p.titulo} accessibilityRole="header">Contraseña</Text>
        {!abierto ? (
          <Pressable
            onPress={() => {
              setHecho(false);
              setAbierto(true);
            }}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Text style={p.enlace}>Cambiar contraseña</Text>
          </Pressable>
        ) : null}
      </View>
      {hecho ? <Text style={p.ayuda} accessibilityLiveRegion="polite">Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.</Text> : null}
      {abierto ? (
        <>
          <Campo etiqueta="Contraseña actual" value={actual} onChangeText={setActual} secureTextEntry autoComplete="current-password" textContentType="password" autoFocus />
          <Campo etiqueta={`Contraseña nueva (mínimo ${CONTRASENA_MINIMO} caracteres)`} value={nueva} onChangeText={setNueva} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          <Campo etiqueta="Repite la contraseña nueva" value={repetida} onChangeText={setRepetida} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          {error ? <Text style={p.error} accessibilityRole="alert">{error}</Text> : null}
          <View style={p.botones}>
            <Boton variante="outline" texto="Cancelar" onPress={cerrar} desactivado={guardando} estilo={p.crece} />
            <Boton texto={guardando ? 'Guardando…' : 'Guardar'} onPress={guardar} desactivado={guardando} estilo={p.crece} />
          </View>
        </>
      ) : null}
    </View>
  );
}
