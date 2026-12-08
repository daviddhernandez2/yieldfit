import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { diasRepetidos, fraseDias, MAX_NOTA_PLAN, SEMANAS_REPETIR } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import Boton from '@/componentes/Boton.jsx';
import Campo from '@/componentes/Campo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Interruptor from '@/componentes/Interruptor.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import SelectorPasos from '@/componentes/SelectorPasos.jsx';
import { api } from '@/api/sesion.js';
import { crearPlanificado } from '@/api/planificados.js';
import { tokens, fuente } from '@/tema/index.js';

// Planificar un día (bloque 8c), como FormPlanificar en la web: qué rutina (una lista de opciones),
// si se repite cada semana y durante cuántas, y una nota. Antes de crear dice las fechas exactas
// ("Los jueves 10, 17, 24 y 31 de diciembre").
// Props: dia ('AAAA-MM-DD', de hoy en adelante) y onPlanificado().
export default function FormPlanificar({ dia, onPlanificado }) {
  const [rutinas, setRutinas] = useState(null);
  const [errorRutinas, setErrorRutinas] = useState('');
  const [workoutId, setWorkoutId] = useState('');
  const [repetir, setRepetir] = useState(false);
  const [semanas, setSemanas] = useState(SEMANAS_REPETIR.porDefecto);
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let montado = true;
    (async () => {
      try {
        const r = await api.pedir('/workouts');
        if (!r.ok) throw new Error();
        const { workouts } = await r.json();
        if (!montado) return;
        setRutinas(workouts);
        // La primera, elegida: casi siempre hay pocas y así el botón ya sirve.
        setWorkoutId((actual) => actual || workouts[0]?._id || '');
      } catch {
        if (montado) setErrorRutinas('No se han podido cargar tus rutinas.');
      }
    })();
    return () => {
      montado = false;
    };
  }, []);

  const dias = diasRepetidos(dia, repetir ? semanas : 1);

  const planificar = async () => {
    setError('');
    setGuardando(true);
    try {
      await crearPlanificado({ fecha: dia, workoutId, nota: nota.trim() || undefined, semanas: dias.length });
      onPlanificado();
    } catch (e) {
      setError(e.message || 'No se ha podido planificar.');
      setGuardando(false);
    }
  };

  if (errorRutinas) return <Text style={estilos.error}>{errorRutinas}</Text>;
  if (!rutinas) {
    return (
      <ZonaCarga etiqueta="Cargando tus rutinas" estilo={estilos.form}>
        <Esqueleto alto={56} />
        <Esqueleto alto={56} />
      </ZonaCarga>
    );
  }
  if (rutinas.length === 0) return <Text style={estilos.vacio}>Crea una rutina en Entrenar para poder planificarla.</Text>;

  return (
    <View style={estilos.form}>
      <View style={estilos.opciones} accessibilityRole="radiogroup" accessibilityLabel="Rutina">
        {rutinas.map((r) => {
          const elegida = r._id === workoutId;
          return (
            <Pressable
              key={r._id}
              onPress={() => setWorkoutId(r._id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida }}
              accessibilityLabel={`${r.nombre}, ${contar(r.ejercicios.length, 'ejercicio', 'ejercicios')}`}
              style={[estilos.opcion, elegida && estilos.opcionElegida]}
            >
              <Miniatura id={pictogramaDeRutina(r.icono)} tam={32} />
              <View style={estilos.opcionTexto}>
                <Text style={estilos.nombre} numberOfLines={1}>{r.nombre}</Text>
                <Text style={estilos.dato}>{contar(r.ejercicios.length, 'ejercicio', 'ejercicios')}</Text>
              </View>
              <View style={[estilos.radio, elegida && estilos.radioElegido]} />
            </Pressable>
          );
        })}
      </View>

      <Interruptor titulo="Repetir cada semana" activo={repetir} onCambiar={setRepetir} primero />
      {repetir ? (
        <SelectorPasos
          etiqueta="Durante"
          valor={semanas}
          onCambiar={setSemanas}
          min={SEMANAS_REPETIR.min}
          max={SEMANAS_REPETIR.max}
          formato={(n) => `${n} semanas`}
          textoAccesible={(n) => `${n} semanas`}
          textoMenos="Una semana menos"
          textoMas="Una semana más"
        />
      ) : null}
      <Text style={estilos.fechas}>
        {fraseDias(dias)}
        {repetir ? ' Luego, cada uno se mueve o se quita por separado.' : ''}
      </Text>

      <Campo placeholder="Nota (opcional)" accessibilityLabel="Nota (opcional)" value={nota} onChangeText={setNota} maxLength={MAX_NOTA_PLAN} />

      {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
      <Boton
        texto={guardando ? 'Planificando…' : dias.length > 1 ? `Planificar ${dias.length} días` : 'Planificar'}
        onPress={planificar}
        desactivado={guardando || !workoutId}
        anchoCompleto
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  form: { gap: tokens.espacio.md },
  opciones: { gap: tokens.espacio.sm },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    minHeight: 56,
    paddingHorizontal: tokens.espacio.sm,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
    backgroundColor: tokens.color.surface1,
  },
  opcionElegida: { borderColor: tokens.color.accent, backgroundColor: tokens.color.accentSoft },
  opcionTexto: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  dato: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  radio: { width: 20, height: 20, borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: tokens.color.textMuted },
  radioElegido: { borderWidth: 6, borderColor: tokens.color.accent },
  fechas: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  vacio: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
