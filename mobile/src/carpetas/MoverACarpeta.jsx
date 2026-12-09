import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Hoja from '@/componentes/Hoja.jsx';
import Icono from '@/componentes/Icono.jsx';
import CampoCarpeta from '@/carpetas/CampoCarpeta.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// "Mover a…" (bloque 16, tarjeta Carpetas), como components/Carpetas/MoverACarpeta.jsx en la web:
// la hoja de la tarjeta Lugar con tus carpetas (check en la actual y cuántas rutinas tiene cada
// una), "Sin carpeta" y "+ Nueva carpeta", que se convierte ahí mismo en un campo: "Crear" crea la
// carpeta y mueve la rutina allí. Cada opción es un botón de radio para VoiceOver.
// La hoja no se cierra hasta que el servidor confirma el cambio: si falla, el error se ve aquí.
// Props: rutina (null = cerrada), carpetas, cuantas(id), onMover(carpetaId | null) → promesa,
// onCrear(nombre) → promesa con la carpeta, onCerrar.
export default function MoverACarpeta({ rutina, carpetas, cuantas, onMover, onCrear, onCerrar }) {
  const [alta, setAlta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  // Cada vez que se abre, desde cero.
  useEffect(() => {
    if (!rutina) return;
    setAlta(false);
    setOcupado(false);
    setError('');
  }, [rutina]);

  // Una carpeta que ya no está en la lista (quitada en otro dispositivo) cuenta como ninguna.
  const actual = rutina && carpetas.some((c) => c._id === rutina.carpetaId) ? rutina.carpetaId : null;

  const mover = async (id) => {
    if (id === actual) return onCerrar();
    setOcupado(true);
    setError('');
    try {
      await onMover(id);
      onCerrar();
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  };

  // Si falla crear, el error sale bajo el campo (CampoNombre); si falla mover, aquí abajo.
  const crearYMover = async (nombre) => {
    const carpeta = await onCrear(nombre);
    setAlta(false);
    await mover(carpeta._id);
  };

  const opciones = [...carpetas.map((c) => ({ id: c._id, nombre: c.nombre, cuantas: cuantas(c._id) })), { id: null, nombre: 'Sin carpeta', sin: true }];

  return (
    <Hoja visible={Boolean(rutina)} titulo={rutina ? `Mover «${rutina.nombre}» a` : ''} onCerrar={onCerrar}>
      <View accessibilityRole="radiogroup">
        {opciones.map((o, i) => {
          const elegida = o.id === actual;
          return (
            <Pressable
              key={o.id ?? 'ninguna'}
              onPress={() => mover(o.id)}
              disabled={ocupado}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida, disabled: ocupado }}
              accessibilityLabel={o.cuantas === undefined ? o.nombre : `${o.nombre}, ${o.cuantas} ${o.cuantas === 1 ? 'rutina' : 'rutinas'}`}
              style={({ pressed }) => [estilos.opcion, i > 0 && estilos.conLinea, pressed && estilos.pulsada]}
            >
              <Text style={[estilos.nombre, o.sin && estilos.apagado]} numberOfLines={1}>
                {o.nombre}
              </Text>
              {o.cuantas !== undefined ? <Text style={estilos.cuenta}>{o.cuantas}</Text> : null}
              {elegida ? <Icono nombre="hecho" tam={20} color={tokens.color.accent} /> : null}
            </Pressable>
          );
        })}
        {alta ? (
          <View style={estilos.conLinea}>
            <CampoCarpeta onGuardar={crearYMover} />
          </View>
        ) : (
          <Pressable onPress={() => setAlta(true)} disabled={ocupado} accessibilityRole="button" style={({ pressed }) => [estilos.opcion, estilos.conLinea, pressed && estilos.pulsada]}>
            <Text style={estilos.nueva}>+ Nueva carpeta</Text>
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={estilos.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Hoja>
  );
}

const estilos = StyleSheet.create({
  // Filas de 52 separadas por una línea fina, como las del lugar.
  opcion: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 52 },
  conLinea: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tokens.color.border },
  pulsada: { opacity: 0.6 },
  nombre: { ...fuente(), flex: 1, minWidth: 0, fontSize: tokens.letra.base, color: tokens.color.text },
  apagado: { color: tokens.color.textMuted },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  nueva: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
