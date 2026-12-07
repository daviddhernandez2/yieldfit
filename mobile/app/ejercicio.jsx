import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { camposCambiados, hayCambios } from '@compartido/cambios.js';
import { LARGO_DESCRIPCION, MENSAJE_BORRAR_EJERCICIO, ofreceMarca, tiposParaElegir, tituloBorrarEjercicio } from '@compartido/ejercicios.js';
import { tipoDisponible } from '@compartido/opciones.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Campo from '@/componentes/Campo.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Segmentado from '@/componentes/Segmentado.jsx';
import Selector from '@/componentes/Selector.jsx';
import { ContornoCristal, FondoLuz, sombraCristal } from '@/componentes/Cristal.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { useUsuario } from '@/datos/usuario.js';
import { useAvisoSalir } from '@/formularios/avisoSalir.js';
import Cabecera from '@/ejercicio/Cabecera.jsx';
import Ficha from '@/ejercicio/Ficha.jsx';
import QueTrabaja from '@/ejercicio/QueTrabaja.jsx';
import Musculos from '@/ejercicio/Musculos.jsx';
import Carga from '@/ejercicio/Carga.jsx';
import PerfilResistencia from '@/ejercicio/PerfilResistencia.jsx';
import Marca from '@/ejercicio/Marca.jsx';
import { e } from '@/ejercicio/estilos.js';
import { tokens, MAQUETA, fuente, fuenteMono } from '@/tema/index.js';

// Crear y editar un ejercicio (bloque 12c; desde el 13b, el ExerciseForm v3.1 de la web, con las
// mismas funciones de compartido/). /ejercicio para uno nuevo y /ejercicio?id=… para editarlo.
//   - Editar en Pro: cabecera con sus cifras y tres pestañas. Ficha (cómo se hace, "Qué trabaja" y
//     tus notas), Músculos (ver y editar el mapa) y Ajustes (datos, cómo se apunta el peso, perfil
//     de resistencia y Eliminar). Son UN formulario: cambiar de pestaña no pierde nada.
//   - Editar en Lite: la misma cabecera y una sola columna corta, sin pestañas.
//   - Crear: una sola columna (datos, músculos con los chips abiertos, peso, perfil y notas).
// Guardar va en una barra de cristal abajo: al editar solo sale con cambios ("2 cambios",
// Descartar y Guardar), y al editar solo se envía lo que ha cambiado (DECISIONS 0072). Salir con
// cambios sin guardar pregunta antes.
const NUEVO = {
  nombre: '',
  grupoMuscular: 'Pecho',
  tipo: 'Pesas libres',
  descripcion: '',
  marca: '',
  musculos: [],
  cargaPorLado: false,
  sumaPesoCorporal: false,
  perfilResistencia: null,
  fichaOculta: false,
};

// El formulario a partir del ejercicio del servidor (los músculos, solo { musculo, factor }).
const formDe = (ex) => ({
  nombre: ex.nombre,
  grupoMuscular: ex.grupoMuscular,
  tipo: ex.tipo,
  descripcion: ex.descripcion ?? '',
  marca: ex.marca ?? '',
  musculos: (ex.musculos ?? []).map(({ musculo, factor }) => ({ musculo, factor })),
  cargaPorLado: Boolean(ex.cargaPorLado),
  sumaPesoCorporal: Boolean(ex.sumaPesoCorporal),
  perfilResistencia: ex.perfilResistencia ?? null,
  fichaOculta: Boolean(ex.fichaOculta),
});

const PESTANAS = [
  { value: 'ficha', label: 'Ficha' },
  { value: 'musculos', label: 'Músculos' },
  { value: 'ajustes', label: 'Ajustes' },
];

export default function Ejercicio() {
  const { id } = useLocalSearchParams();
  const editando = Boolean(id);
  const opciones = useOpciones();
  const usuario = useUsuario();
  const preferencias = preferenciasEfectivas(usuario?.preferencias);
  const lite = preferencias.modo === 'lite';
  const [form, setForm] = useState(NUEVO);
  // Lo que acompaña al ejercicio y no se edita: ficha, preset, sesiones, la última y el récord.
  const [detalle, setDetalle] = useState(null);
  const [marcas, setMarcas] = useState([]);
  const [cargado, setCargado] = useState(!editando);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [pestana, setPestana] = useState('ficha');
  const [inicial, setInicial] = useState(editando ? null : NUEVO);
  const aviso = useAvisoSalir(hayCambios(inicial, form));

  useEffect(() => {
    if (!editando) return;
    (async () => {
      try {
        const r = await api.pedir(`/exercises/${id}`);
        if (!r.ok) throw new Error();
        const { exercise: ex } = await r.json();
        const datos = formDe(ex);
        setForm(datos);
        setInicial(datos);
        setDetalle({
          presetId: ex.presetId,
          ficha: ex.ficha,
          preset: ex.preset,
          numSesiones: ex.numSesiones ?? 0,
          ultimaSesion: ex.ultimaSesion ?? null,
          tracking: ex.tracking,
          record1RM: ex.record1RM,
        });
      } catch {
        setError('Error al cargar el ejercicio.');
      } finally {
        setCargado(true);
      }
    })();
  }, [id, editando]);

  // Las marcas para el autocompletado, solo en Pro. Si falla, el campo funciona igual.
  useEffect(() => {
    if (lite) return;
    api.pedir('/exercises/marcas')
      .then(async (r) => (r.ok ? setMarcas((await r.json()).marcas) : setMarcas([])))
      .catch(() => setMarcas([]));
  }, [lite]);

  const cambiar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const poner = (campo) => (valor) => cambiar(campo, valor);

  const guardar = async () => {
    setError('');
    setGuardando(true);
    try {
      const cuerpo = editando ? camposCambiados(inicial, form) : form;
      const r = await api.pedir(editando ? `/exercises/${id}` : '/exercises', { method: editando ? 'PUT' : 'POST', body: JSON.stringify(cuerpo) });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.details?.[0] ?? d?.message ?? 'Error al guardar.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (err) {
      setError(err.message || 'Error al guardar.');
      setGuardando(false);
    }
  };

  const borrar = async () => {
    const ok = await preguntar({
      titulo: tituloBorrarEjercicio(form.nombre),
      mensaje: MENSAJE_BORRAR_EJERCICIO,
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const r = await api.pedir(`/exercises/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.message ?? 'Error al eliminar.');
      }
      aviso.permitirSalida();
      router.back();
    } catch (err) {
      setError(err.message || 'Error al eliminar.');
      setGuardando(false);
    }
  };

  const listo = cargado && opciones && (!editando || inicial);

  let contenido = null;
  let numCambios = 0;
  if (listo) {
    const etiqueta = (lista, valor) => lista.find((o) => o.value === valor)?.label ?? valor;
    const grupoLabel = etiqueta(opciones.gruposMusculares, form.grupoMuscular);
    const tipoLabel = etiqueta(opciones.tipos, form.tipo);
    const conMarca = ofreceMarca(form.tipo);
    const conPerfil = !lite && preferencias.perfilResistencia;
    const conPestanas = editando && !lite;
    const bloqueado = editando && !tipoDisponible(opciones, inicial.tipo);
    numCambios = editando ? Object.keys(camposCambiados(inicial, form)).length : 0;

    const notas = (
      <View style={e.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        <View style={estilos.notasCab}>
          <Text style={estilos.etiqueta}>Tus notas <Text style={estilos.opcional}>(opcional)</Text></Text>
          <Text style={estilos.contador}>{form.descripcion.length}/{LARGO_DESCRIPCION}</Text>
        </View>
        <TextInput
          value={form.descripcion}
          onChangeText={poner('descripcion')}
          maxLength={LARGO_DESCRIPCION}
          multiline
          placeholder="Agarre, asiento, lo que quieras recordar"
          placeholderTextColor={tokens.color.textMuted}
          selectionColor={tokens.color.accent}
          accessibilityLabel="Tus notas"
          style={estilos.area}
        />
      </View>
    );

    const ficha = detalle?.ficha ? (
      <Ficha
        ficha={detalle.ficha}
        lite={lite}
        oculta={form.fichaOculta}
        tipoDistinto={form.tipo !== detalle.preset?.tipo}
        tipoPreset={etiqueta(opciones.tipos, detalle.preset?.tipo)}
        tipoActual={tipoLabel}
        perfilPreset={detalle.preset?.perfilResistencia ?? null}
        onOcultar={poner('fichaOculta')}
      />
    ) : editando ? (
      <Text style={e.nota}>Sin ficha de Yield Fit: es un ejercicio tuyo. Tus notas son su descripción.</Text>
    ) : null;

    const queTrabaja = !lite && detalle?.preset?.acciones ? (
      <QueTrabaja acciones={detalle.preset.acciones} musculos={form.musculos} musculosPreset={detalle.preset.musculos} opciones={opciones.musculos} />
    ) : null;

    const datos = (
      <View style={e.seccion}>
        <ContornoCristal radio={tokens.radio.lg} />
        <View style={e.cabecera}>
          <Text style={e.titulo} accessibilityRole="header">Datos</Text>
        </View>
        <Campo etiqueta="Nombre" value={form.nombre} onChangeText={poner('nombre')} maxLength={40} placeholder="p.ej. Press banca con barra" autoFocus={!editando} />
        <View style={estilos.campoSolo}>
          <Selector etiqueta="Grupo muscular" valor={form.grupoMuscular} opciones={opciones.gruposMusculares} onCambiar={poner('grupoMuscular')} />
        </View>
        <View style={estilos.campoSolo}>
          <Selector etiqueta="Tipo" valor={form.tipo} opciones={tiposParaElegir(opciones)} onCambiar={poner('tipo')} />
        </View>
        {bloqueado ? (
          <Text style={e.nota} accessibilityRole="text">
            Los ejercicios de cardio estarán disponibles próximamente: todavía no se pueden registrar en una sesión. Puedes renombrarlo o cambiarle el tipo.
          </Text>
        ) : null}
        {/* La marca, solo con máquinas y poleas (D6). En Lite se ve y no se edita. */}
        {conMarca && !lite ? <Marca value={form.marca} onChange={poner('marca')} marcas={marcas} /> : null}
        {conMarca && lite && form.marca ? <Text style={e.ayuda}>Marca: {form.marca}</Text> : null}
      </View>
    );

    const musculos = (
      <Musculos
        musculos={form.musculos}
        opciones={opciones.musculos}
        onChange={poner('musculos')}
        musculosPreset={detalle?.preset?.musculos ?? null}
        grupo={grupoLabel}
        lite={lite}
        editarDeEntrada={!editando}
        conMovimiento={conPestanas && Boolean(detalle?.preset?.acciones)}
      />
    );

    const carga = (
      <Carga
        cargaPorLado={form.cargaPorLado}
        sumaPesoCorporal={form.sumaPesoCorporal}
        sumaInicial={inicial?.sumaPesoCorporal ?? false}
        numSesiones={detalle?.numSesiones ?? 0}
        sinPeso={usuario?.peso === undefined || usuario?.peso === null}
        onChange={cambiar}
        lite={lite}
      />
    );

    const perfil = conPerfil ? <PerfilResistencia valor={form.perfilResistencia} opciones={opciones.perfilesResistencia} onChange={poner('perfilResistencia')} /> : null;

    // Eliminar, al final (en Pro, al final de Ajustes), fuera de las tarjetas.
    const eliminar = editando ? (
      <View style={e.filaEntre}>
        <Text style={e.ayuda}>Tus sesiones lo conservan.</Text>
        <BotonEliminar texto="Eliminar ejercicio" onPress={borrar} desactivado={guardando} />
      </View>
    ) : null;

    const cabecera = editando ? (
      <Cabecera
        pictograma={elegirPictograma({ presetId: detalle?.presetId, grupoMuscular: form.grupoMuscular })}
        nombre={form.nombre}
        subtitulo={[grupoLabel, tipoLabel, conMarca && form.marca].filter(Boolean).join(' · ')}
        tracking={detalle?.tracking}
        record1RM={detalle?.record1RM}
        numSesiones={detalle?.numSesiones ?? 0}
        ultimaSesion={detalle?.ultimaSesion ?? null}
      />
    ) : null;

    if (conPestanas) {
      const paneles = {
        ficha: <>{ficha}{queTrabaja}{notas}</>,
        musculos,
        ajustes: <>{datos}{carga}{perfil}{eliminar}</>,
      };
      contenido = (
        <>
          {cabecera}
          <Segmentado etiqueta="Secciones del ejercicio" opciones={PESTANAS} valor={pestana} onCambiar={setPestana} anchoCompleto pestanas />
          {paneles[pestana]}
        </>
      );
    } else if (editando) {
      contenido = <>{cabecera}{ficha}{musculos}{notas}{datos}{carga}{eliminar}</>;
    } else {
      contenido = <>{datos}{musculos}{carga}{perfil}{notas}</>;
    }
  }

  const conBarra = listo && (!editando || numCambios > 0);

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right', 'bottom']}>
      {/* El fondo de luz detrás del cristal (paso 10). */}
      <FondoLuz />
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de ejercicios" onPress={() => router.back()} />
        {!editando ? <Text style={estilos.titulo} accessibilityRole="header">Nuevo ejercicio</Text> : null}
      </View>
      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        {!listo ? (
          <ZonaCarga etiqueta="Cargando el ejercicio" estilo={estilos.contenido}>
            <Esqueleto forma="bloque" alto={72} />
            <Esqueleto forma="bloque" alto={120} />
            <Esqueleto forma="bloque" alto={240} />
          </ZonaCarga>
        ) : (
          <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
            {contenido}
            {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          </ScrollView>
        )}
        {conBarra ? (
          // Barra de cristal abajo: guardar desde cualquier pestaña.
          <View style={estilos.barraZona}>
            <View style={estilos.barra}>
              <Text style={estilos.barraTexto} accessibilityLiveRegion="polite">
                {editando ? <><Text style={estilos.barraCifra}>{numCambios}</Text> {numCambios === 1 ? 'cambio' : 'cambios'}</> : 'Nombre, grupo y tipo'}
              </Text>
              {editando ? (
                <Pressable onPress={() => setForm(inicial)} disabled={guardando} accessibilityRole="button" style={estilos.descartar}>
                  <Text style={estilos.descartarTexto}>Descartar</Text>
                </Pressable>
              ) : null}
              <Boton
                texto={guardando ? 'Guardando...' : editando ? 'Guardar' : 'Crear ejercicio'}
                onPress={guardar}
                desactivado={guardando || !form.nombre.trim()}
              />
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), flex: 1, fontSize: tokens.letra.xl, color: tokens.color.text },
  // 24 entre bloques (v3.1); abajo, sitio para la barra de guardar.
  contenido: { gap: tokens.espacio.lg, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio['2xl'], paddingHorizontal: MAQUETA.margen },
  campoSolo: { flexDirection: 'row' },
  notasCab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: -tokens.espacio.sm },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  opcional: { ...fuente() },
  contador: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  area: { ...fuente(), minHeight: 96, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1, color: tokens.color.text, fontSize: tokens.letra.base, lineHeight: 22, textAlignVertical: 'top' },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  barraZona: { paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.sm },
  barra: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingVertical: 6, paddingRight: 6, paddingLeft: tokens.espacio.md, borderRadius: tokens.radio.pill, borderWidth: 1, borderColor: tokens.color.glassBorder, backgroundColor: tokens.color.bgGlass, ...sombraCristal },
  barraTexto: { ...fuente(), flex: 1, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  barraCifra: { ...fuente(tokens.peso.medium), fontVariant: ['tabular-nums'], color: tokens.color.text },
  descartar: { minHeight: 36, justifyContent: 'center', paddingHorizontal: tokens.espacio.md, borderRadius: tokens.radio.pill },
  descartarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
