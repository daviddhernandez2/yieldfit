import { useState } from 'react';
import { Text, View } from 'react-native';
import RadioGrupo from '@/componentes/RadioGrupo.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { ponerUsuario, useUsuario } from '@/datos/usuario.js';
import { p } from './estilos.js';
import { ContornoCristal } from '@/componentes/Cristal.jsx';
import { tokens } from '@/tema/index.js';

// "Esfuerzo por serie" en Perfil (bloque 12c), como PreferenciaEsfuerzo en la web (tarjeta Esfuerzo):
// no mostrar, RPE o RIR. Las opciones las manda el servidor. Se guarda al tocar, sin botón, como un
// interruptor: se ve elegido al momento y, si el servidor falla, vuelve a lo que había y lo avisa.
export default function PreferenciaEsfuerzo() {
  const usuario = useUsuario();
  const opciones = useOpciones();
  const guardado = usuario?.preferencias?.esfuerzo ?? 'no';
  const [elegido, setElegido] = useState(null);
  const [error, setError] = useState('');

  const cambiar = async (esfuerzo) => {
    if (esfuerzo === guardado) return;
    setElegido(esfuerzo);
    setError('');
    try {
      const r = await api.pedir('/auth/me/preferencias', { method: 'PUT', body: JSON.stringify({ esfuerzo }) });
      if (!r.ok) throw new Error();
      ponerUsuario((await r.json()).user);
    } catch {
      setError('No se ha podido guardar. Inténtalo de nuevo.');
    } finally {
      setElegido(null);
    }
  };

  // Sin opciones (sin cobertura) no se pinta: no hay con qué elegir.
  if (!opciones?.esfuerzo) return null;
  return (
    <View style={p.seccion}>
      <ContornoCristal radio={tokens.radio.lg} />
      <Text style={p.titulo} accessibilityRole="header">Entrenamiento</Text>
      <RadioGrupo etiqueta="Esfuerzo por serie" opciones={opciones.esfuerzo.opciones} valor={elegido ?? guardado} onCambiar={cambiar} error={error} />
      <Text style={p.ayuda}>
        RPE: de {opciones.esfuerzo.rpe.min} a {opciones.esfuerzo.rpe.max}, cuánto esfuerzo te costó la serie. RIR: repeticiones que te quedaban (10 − RPE). Es opcional en cada serie.
      </Text>
    </View>
  );
}
