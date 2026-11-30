import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { api } from '@/api/sesion.js';
import { tokens } from '@/tema/index.js';

// Entrada de la app (bloque 12a). Si hay un token de renovación guardado, intenta entrar sin
// pedir la contraseña (restaurarSesion); si no hay o ha caducado, al inicio de sesión.
export default function Entrada() {
  const [destino, setDestino] = useState(null);

  useEffect(() => {
    api
      .restaurarSesion()
      .then((user) => setDestino(user ? '/rutinas' : '/login'))
      .catch(() => setDestino('/login'));
  }, []);

  if (!destino) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.color.bg }}>
        <ActivityIndicator color={tokens.color.accent} />
      </View>
    );
  }
  return <Redirect href={destino} />;
}
