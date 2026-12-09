import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Boton from '@/componentes/Boton.jsx';
import { tokens, fuente } from '@/tema/index.js';

// El campo para nombrar algo pequeño de una lista (un lugar en el bloque 19, una carpeta en el 16),
// como components/CampoNombre en la web: el campo y su botón en una fila. CampoLugar y CampoCarpeta
// lo envuelven con sus textos y sus reglas, que viven en compartido/. Valida antes de enviar con
// `validar`; lo que solo sabe el servidor (repetido, un límite) llega como error y se enseña debajo.
// Props: etiqueta ("Nombre del lugar"), max, validar(texto) → mensaje | null, inicial, boton
// ("Añadir", "Crear", "Guardar") y onGuardar(nombre) → promesa.
export default function CampoNombre({ etiqueta, max, validar, inicial = '', boton = 'Añadir', onGuardar }) {
  const [texto, setTexto] = useState(inicial);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    const invalido = validar(texto);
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
          maxLength={max}
          autoFocus
          returnKeyType="done"
          placeholder={etiqueta}
          placeholderTextColor={tokens.color.textMuted}
          selectionColor={tokens.color.accent}
          accessibilityLabel={etiqueta}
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
