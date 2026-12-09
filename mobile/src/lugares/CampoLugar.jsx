import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import { MAX_NOMBRE_LUGAR, errorNombreLugar } from '@compartido/lugares.js';
import { tokens, fuente } from '@/tema/index.js';

// El campo para nombrar un lugar (bloque 19), como components/SelectorLugar/CampoLugar.jsx en la
// web: "+ Nuevo lugar" de la hoja, "+ Añadir lugar" y renombrar en Perfil. El campo y su botón en
// una fila; valida antes de enviar con compartido/lugares.js, y lo que solo sabe el servidor
// (repetido, el límite de 20) llega como error y se enseña debajo.
// Props: inicial, boton ("Añadir" o "Guardar") y onGuardar(nombre) → promesa.
export default function CampoLugar({ inicial = '', boton = 'Añadir', onGuardar }) {
  const [texto, setTexto] = useState(inicial);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    const invalido = errorNombreLugar(texto);
    if (invalido) return setError(invalido);
    setOcupado(true);
    try {
      await onGuardar(texto.trim());
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  };

  return (
    <View style={estilos.alta}>
      <View style={estilos.fila}>
        <TextInput
          style={estilos.campo}
          value={texto}
          onChangeText={(t) => {
            setTexto(t);
            setError('');
          }}
          onSubmitEditing={enviar}
          maxLength={MAX_NOMBRE_LUGAR}
          autoFocus
          returnKeyType="done"
          placeholder="Nombre del lugar"
          placeholderTextColor={tokens.color.textMuted}
          selectionColor={tokens.color.accent}
          accessibilityLabel="Nombre del lugar"
        />
        <Boton texto={boton} tam="sm" onPress={enviar} desactivado={ocupado} />
      </View>
      {error ? (
        <Text style={estilos.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  alta: { gap: tokens.espacio.xs, paddingVertical: tokens.espacio.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  // Como el foco de Campo: el borde verde suave (siempre, porque se abre ya con el teclado).
  campo: {
    ...fuente(),
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.fieldFocus,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
