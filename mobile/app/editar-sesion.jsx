import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { contar, numerosDeSerie, seriesVisibles, sesionReducer } from '@compartido/sesionActiva.js';
import { construirEdicion, horasYMinutos, leerDuracion, leerFecha, partesDeFecha, sesionDesdeGuardada } from '@compartido/edicionSesion.js';
import { esCalentamiento } from '@compartido/series.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { seMuestra } from '@compartido/esfuerzo.js';
import { etiquetaDe } from '@compartido/opciones.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import { indiceTrasMover } from '@compartido/orden.js';
import Boton from '@/componentes/Boton.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Icono from '@/componentes/Icono.jsx';
import ListaOrdenable, { Asa } from '@/componentes/ListaOrdenable.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import { api } from '@/api/sesion.js';
import { useOpciones } from '@/datos/opciones.js';
import { useUsuario } from '@/datos/usuario.js';
import SelectorLugar from '@/lugares/SelectorLugar.jsx';
import { useLugares } from '@/lugares/lugares.js';
import { useAvisoSalir } from '@/formularios/avisoSalir.js';
import { borradorEdicion, crearId } from '@/sesion/index.js';
import { recogerAcciones } from '@/sesion/buzon.js';
import { marcarEditada, prestarSesion } from '@/sesion/edicion.js';
import { lineaGrupoTipo } from '@/sesion/textos.js';
import FilaEdicion, { ANCHO_TIPO } from '@/sesion/FilaEdicion.jsx';
import EsfuerzoSerie from '@/sesion/EsfuerzoSerie.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { tokens, MAQUETA, fuente, fuenteMono } from '@/tema/index.js';

// Editar una sesión del historial (bloque 13-4c, D8; tarjeta EditarSesion), en /editar-sesion?id=…
// Es la sesión activa (app/sesion.jsx) en "modo edición", con el mismo reducer (compartido/) y lo
// propio de editar en compartido/edicionSesion.js (lo mismo que la web):
//   - sin crono, sin check ni descanso: en el historial todo está hecho;
//   - fecha, hora y duración se escriben (texto: la app no tiene selector de fecha y no merece una
//     dependencia nativa para esto);
//   - la píldora Tipo (solo Pro) cambia serie ↔ calentamiento;
//   - reemplazar y añadir, en app/elegir.jsx, que deja las acciones en el buzón como en la sesión.
// Sin cobertura no se guarda (D8): se avisa y lo editado sigue en pantalla (la cola es el bloque 14).
// Con cada cambio, el borrador va a un archivo (borradorEdicion): si la app se cierra a medias, al
// volver a pulsar el lápiz de ESA sesión se recupera (decisión de David). Se borra al guardar, al
// salir sin guardar y cuando ya no hay cambios.

const MAX_NOTAS = 500;

// Los campos de cuándo y cuánto, desde la sesión.
const camposDe = (sesion) => {
  const { fecha, hora } = partesDeFecha(sesion.startTime);
  const { horas, minutos } = horasYMinutos(sesion.duracionSegundos);
  return { fecha, hora, horas: String(horas), minutos: String(minutos) };
};

// "+ Serie", "+ Calentamiento" y "Reemplazar", como en la sesión activa.
function AccionTexto({ texto, etiqueta, onPress, estilo }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta ?? texto} hitSlop={4} style={[estilos.accionTexto, estilo]}>
      {({ pressed }) => <Text style={[estilos.anadirTexto, pressed && estilos.anadirTextoPulsado]} numberOfLines={1}>{texto}</Text>}
    </Pressable>
  );
}

export default function EditarSesion() {
  const { id } = useLocalSearchParams();
  const [sesion, dispatch] = useReducer(sesionReducer, null);
  // Lo que llegó del servidor, para saber si hay cambios.
  const [inicial, setInicial] = useState(null);
  const [errorCarga, setErrorCarga] = useState('');
  // Si se abrió con el borrador de un cierre a medias: lo dice una línea bajo el título.
  const [recuperado, setRecuperado] = useState(false);
  const opciones = useOpciones();
  const usuario = useUsuario();
  const prefs = preferenciasEfectivas(usuario?.preferencias);
  // En Lite no hay columna Tipo ni calentamientos a la vista; se conservan al guardar.
  const conCalentamiento = prefs.tipoSerie;
  const rangoEsfuerzo = opciones?.esfuerzo?.rpe ?? null;
  const conEsfuerzo = seMuestra(prefs.esfuerzo) && rangoEsfuerzo !== null;
  const [esfuerzoAbierto, setEsfuerzoAbierto] = useState(null);
  const [abierto, setAbierto] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);
  // El lugar (bloque 19): el mismo chip que en la sesión en curso, con la preferencia encendida.
  // Apagada no se ve, y al guardar se envía el que ya tenía (construirEdicion), sin cambiarlo.
  const { lugares, crear: crearLugar } = useLugares(prefs.lugar);
  const [campos, setCampos] = useState(null);
  const [errorCampos, setErrorCampos] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const enviando = useRef(false); // un solo guardado aunque se toque dos veces

  const conCambios = Boolean(sesion && inicial) && (JSON.stringify(sesion) !== JSON.stringify(inicial) || errorCampos !== '');
  const aviso = useAvisoSalir(conCambios, { alDescartar: () => borradorEdicion.borrar() });

  useEffect(() => {
    (async () => {
      // Primero, el borrador de esta sesión, si quedó uno.
      const borrador = await borradorEdicion.leer();
      if (borrador?.sesionId === id) {
        dispatch({ type: 'cargar', sesion: borrador.sesion });
        setInicial(borrador.inicial);
        setCampos(borrador.campos);
        // Si quedaron a medio escribir, vuelve también su aviso.
        const { fecha, hora, horas, minutos } = borrador.campos;
        setErrorCampos(leerFecha(fecha, hora).error ?? leerDuracion(horas, minutos).error ?? '');
        setRecuperado(true);
        return;
      }
      try {
        const r = await api.pedir(`/sessions/${id}`);
        if (r.status === 401) return router.replace('/login');
        const datos = await r.json().catch(() => null);
        if (!r.ok) throw new Error(datos?.message ?? 'No se pudo cargar la sesión.');
        const editable = sesionDesdeGuardada(datos.session, crearId);
        dispatch({ type: 'cargar', sesion: editable });
        setInicial(editable);
        setCampos(camposDe(editable));
      } catch (e) {
        setErrorCarga(e.message || 'No se pudo cargar la sesión. Revisa la conexión.');
      }
    })();
  }, [id]);

  // El borrador, al archivo con cada cambio; sin cambios no hace falta (y se quita el que hubiera).
  useEffect(() => {
    if (!sesion || !inicial || !campos) return;
    if (conCambios) borradorEdicion.guardar({ sesionId: id, inicial, sesion, campos });
    else borradorEdicion.borrar();
  }, [id, sesion, inicial, campos, conCambios]);

  // app/elegir.jsx lee la sesión que se edita (para no ofrecer los ejercicios que ya están).
  useEffect(() => {
    prestarSesion(sesion);
  }, [sesion]);

  // Al volver de elegir: sus acciones (reemplazar o añadir), con el reducer de aquí.
  useFocusEffect(
    useCallback(() => {
      if (!sesion) return;
      const acciones = recogerAcciones();
      if (acciones.length === 0) return;
      acciones.forEach(dispatch);
      if (acciones.some((a) => a.type === 'añadirEjercicios')) setAbierto(sesion.ejercicios.length);
    }, [sesion])
  );

  // Lo escrito en fecha, hora o duración pasa a la sesión solo si se lee bien; si no, el aviso.
  const cambiarCampo = (nombre, valor) => {
    const nuevos = { ...campos, [nombre]: valor };
    setCampos(nuevos);
    const fecha = leerFecha(nuevos.fecha, nuevos.hora);
    const duracion = leerDuracion(nuevos.horas, nuevos.minutos);
    setErrorCampos(fecha.error ?? duracion.error ?? '');
    if (!fecha.error && !duracion.error) dispatch({ type: 'editarDatos', startTime: fecha.ms, duracionSegundos: duracion.segundos });
  };

  const moverEjercicio = (desde, hasta) => {
    dispatch({ type: 'moverEjercicio', desde, hasta });
    setAbierto((i) => indiceTrasMover(i, desde, hasta));
  };

  const guardar = async () => {
    setError('');
    if (errorCampos) return;
    const datos = construirEdicion(sesion);
    if (datos.ejercicios.length === 0) return setError('Deja al menos una serie con repeticiones.');
    if (enviando.current) return;
    enviando.current = true;
    setGuardando(true);
    let r;
    try {
      r = await api.pedir(`/sessions/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
    } catch {
      // Sin red (D8): no se guarda ni se deja pendiente; lo editado sigue aquí.
      enviando.current = false;
      setGuardando(false);
      return setError('Sin conexión: no se ha guardado. Tus cambios siguen aquí.');
    }
    if (!r.ok) {
      const respuesta = await r.json().catch(() => null);
      enviando.current = false;
      setGuardando(false);
      // El 409 trae su texto ("ha cambiado en otro dispositivo…").
      return setError(respuesta?.details?.[0] ?? respuesta?.message ?? 'No se ha podido guardar. Inténtalo de nuevo.');
    }
    // La racha del widget depende de las fechas; el detalle y la lista se piden de nuevo al volver.
    actualizarWidget(api);
    borradorEdicion.borrar();
    marcarEditada();
    aviso.permitirSalida();
    router.back();
  };

  const cabecera = (
    <View style={estilos.cabecera}>
      {/* Cancelar: con cambios, pregunta (useAvisoSalir), como los formularios. */}
      <BotonIcono icono="cerrar" etiqueta="Cancelar" onPress={() => router.back()} />
      <Text style={estilos.cabeceraTitulo}>Editar sesión</Text>
    </View>
  );

  if (!sesion || !campos) {
    return (
      <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
        {cabecera}
        {errorCarga ? <Text style={[estilos.error, estilos.errorCarga]} accessibilityRole="alert">{errorCarga}</Text> : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      {cabecera}
      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        <ScrollView scrollEnabled={!arrastrando} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={estilos.titulos}>
            <Text style={estilos.titulo} numberOfLines={2} accessibilityRole="header">{sesion.nombre}</Text>
            {recuperado ? <Text style={estilos.recuperado}>Recuperados los cambios sin guardar.</Text> : null}
            {prefs.lugar && lugares ? (
              <View style={estilos.lugar}>
                <SelectorLugar
                  lugares={lugares}
                  valor={sesion.lugarId}
                  titulo="¿Dónde entrenaste?"
                  onElegir={(lugarId) => dispatch({ type: 'elegirLugar', lugarId })}
                  onCrear={crearLugar}
                />
              </View>
            ) : null}
          </View>

          {/* Cuándo y cuánto: Fecha y Hora en una fila; Duración debajo, en horas y minutos. */}
          <View style={estilos.cuando}>
            <View style={estilos.fila}>
              <CampoTexto etiqueta="Fecha" valor={campos.fecha} onCambiar={(v) => cambiarCampo('fecha', v)} teclado="numbers-and-punctuation" pista="30/11/2026" estilo={estilos.campoFecha} />
              <CampoTexto etiqueta="Hora" valor={campos.hora} onCambiar={(v) => cambiarCampo('hora', v)} teclado="numbers-and-punctuation" pista="18:05" estilo={estilos.flex} />
            </View>
            <View style={estilos.duracion}>
              <Text style={estilos.etiqueta}>Duración</Text>
              <View style={estilos.fila}>
                <CampoTexto sufijo="h" etiqueta="Duración: horas" valor={campos.horas} onCambiar={(v) => cambiarCampo('horas', v.replace(/\D/g, ''))} teclado="number-pad" estilo={estilos.flex} />
                <CampoTexto sufijo="min" etiqueta="Duración: minutos" valor={campos.minutos} onCambiar={(v) => cambiarCampo('minutos', v.replace(/\D/g, ''))} teclado="number-pad" estilo={estilos.flex} />
              </View>
            </View>
            {errorCampos ? <Text style={estilos.aviso} accessibilityRole="alert">{errorCampos}</Text> : null}
          </View>

          <ListaOrdenable ids={sesion.ejercicios.map((ej) => ej.exerciseId)} onMover={moverEjercicio} onArrastrando={setArrastrando}>
            {(eid, asa) => {
              const exerciseIndex = sesion.ejercicios.findIndex((e) => e.exerciseId === eid);
              const ej = sesion.ejercicios[exerciseIndex];
              const visibles = seriesVisibles(ej, conCalentamiento);
              const estaAbierto = abierto === exerciseIndex && !ej.bloqueado;
              const linea = lineaGrupoTipo(ej, opciones, etiquetaDe);
              const numeros = numerosDeSerie(visibles.map((v) => v.set));
              const conGrupos = visibles.some((v) => esCalentamiento(v.set));
              return (
                <View style={[estilos.tarjeta, ej.bloqueado && estilos.tarjetaBloqueada]}>
                  <ContornoCristal radio={tokens.radio.lg} activo={estaAbierto} />
                  <View style={estilos.tarjetaCabecera}>
                    <Asa {...asa} accessibilityLabel={`Mover ${ej.exerciseNombre}`} />
                    <Miniatura id={elegirPictograma(ej)} tam={40} />
                    <Pressable
                      onPress={() => !ej.bloqueado && setAbierto(exerciseIndex)}
                      disabled={ej.bloqueado}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: estaAbierto, disabled: ej.bloqueado }}
                      style={estilos.tarjetaTitulo}
                    >
                      <View style={estilos.flex}>
                        <Text style={estilos.nombre} numberOfLines={2}>{ej.exerciseNombre}</Text>
                        {linea ? <Text style={estilos.linea} numberOfLines={1}>{linea}</Text> : null}
                      </View>
                      {ej.bloqueado ? (
                        <Text style={estilos.proximamente}>Próximamente</Text>
                      ) : (
                        <>
                          <Text style={estilos.cuenta}>{contar(visibles.length, 'serie', 'series')}</Text>
                          <Icono nombre={estaAbierto ? 'arriba' : 'abajo'} tam={20} />
                        </>
                      )}
                    </Pressable>
                  </View>

                  {estaAbierto ? (
                    <View style={estilos.series}>
                      <View style={estilos.columnas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                        <Text style={[estilos.columna, { width: 24 }]}>#</Text>
                        <Text style={[estilos.columna, estilos.flex]}>Peso (kg)</Text>
                        <Text style={[estilos.columna, estilos.flex]}>Reps</Text>
                        {conCalentamiento ? <Text style={[estilos.columna, { width: ANCHO_TIPO }]}>Tipo</Text> : null}
                      </View>
                      {visibles.map(({ set: serie, setIndex }, posicion) => {
                        const calentamiento = esCalentamiento(serie);
                        const numero = numeros[posicion];
                        const rotulo = !conGrupos
                          ? null
                          : posicion === 0
                            ? 'Calentamiento'
                            : !calentamiento && esCalentamiento(visibles[posicion - 1].set)
                              ? 'Series'
                              : null;
                        return (
                          <View key={serie.id}>
                            {rotulo ? <Text style={estilos.grupo} accessibilityRole="header">{rotulo}</Text> : null}
                            <FilaEdicion
                              numero={numero}
                              calentamiento={calentamiento}
                              serie={serie}
                              conTipo={conCalentamiento}
                              onCambiar={(cambios) => dispatch({ type: 'actualizarSerie', exerciseIndex, setIndex, cambios })}
                              onCambiarTipo={() => dispatch({ type: 'cambiarTipoSerie', exerciseIndex, setIndex })}
                              onQuitar={() => dispatch({ type: 'quitarSerie', exerciseIndex, setIndex })}
                            />
                            {conEsfuerzo ? (
                              <EsfuerzoSerie
                                rpe={serie.rpe ?? null}
                                rpeAnterior={null}
                                modo={prefs.esfuerzo}
                                rango={rangoEsfuerzo}
                                numeroSerie={calentamiento ? `${numero} de calentamiento` : numero}
                                abierta={esfuerzoAbierto === serie.id}
                                onAbrir={() => setEsfuerzoAbierto(serie.id)}
                                onCerrar={() => setEsfuerzoAbierto(null)}
                                onElegir={(rpe) => dispatch({ type: 'actualizarSerie', exerciseIndex, setIndex, cambios: { rpe } })}
                              />
                            ) : null}
                          </View>
                        );
                      })}
                      <View style={estilos.accionesEjercicio}>
                        <AccionTexto texto="+ Serie" etiqueta="Añadir serie" onPress={() => dispatch({ type: 'añadirSerie', exerciseIndex, id: crearId() })} />
                        {conCalentamiento ? (
                          <AccionTexto texto="+ Calentamiento" etiqueta="Añadir calentamiento" onPress={() => dispatch({ type: 'añadirSerie', exerciseIndex, id: crearId(), calentamiento: true })} />
                        ) : null}
                        <AccionTexto
                          texto={conCalentamiento ? 'Reemplazar' : 'Reemplazar ejercicio'}
                          etiqueta="Reemplazar ejercicio"
                          estilo={estilos.accionDerecha}
                          onPress={() => router.push({ pathname: '/elegir', params: { indice: String(exerciseIndex), edicion: '1' } })}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            }}
          </ListaOrdenable>

          <Pressable onPress={() => router.push({ pathname: '/elegir', params: { edicion: '1' } })} accessibilityRole="button" style={({ pressed }) => [estilos.anadir, pressed && estilos.anadirPulsado]}>
            {({ pressed }) => <Text style={[estilos.anadirTexto, pressed && estilos.anadirTextoPulsado]} numberOfLines={1}>+ Añadir ejercicio</Text>}
          </Pressable>

          <View style={estilos.notas}>
            <Text style={estilos.etiqueta}>
              Notas <Text style={estilos.opcional}>(opcional)</Text>
            </Text>
            <TextInput
              style={estilos.areaNotas}
              value={sesion.notas ?? ''}
              onChangeText={(texto) => dispatch({ type: 'escribirNotas', texto })}
              multiline
              maxLength={MAX_NOTAS}
              placeholder="Cómo ha ido, qué cambiar la próxima vez…"
              placeholderTextColor={tokens.color.textMuted}
              accessibilityLabel="Notas de la sesión"
              selectionColor={tokens.color.accent}
            />
            <Text style={estilos.contador}>{(sesion.notas ?? '').length}/{MAX_NOTAS}</Text>
          </View>

          {error ? <Text style={estilos.aviso} accessibilityRole="alert">{error}</Text> : null}
          <View style={estilos.guardar}>
            <Boton texto={guardando ? 'Guardando…' : 'Guardar cambios'} onPress={guardar} desactivado={guardando || Boolean(errorCampos)} tam="lg" estilo={estilos.botonGuardar} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Un campo de 48 con su etiqueta encima (como Campo) o, en la duración, con la unidad en gris dentro.
function CampoTexto({ etiqueta, valor, onCambiar, teclado, pista, sufijo, estilo }) {
  const [foco, setFoco] = useState(false);
  return (
    <View style={[estilos.campoEnvoltorio, estilo]}>
      {sufijo ? null : <Text style={estilos.etiqueta}>{etiqueta}</Text>}
      <View>
        <TextInput
          style={[estilos.campo, sufijo && estilos.campoConSufijo, foco && estilos.campoFoco]}
          value={valor}
          onChangeText={onCambiar}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          keyboardType={teclado}
          placeholder={pista}
          placeholderTextColor={tokens.color.textMuted}
          accessibilityLabel={etiqueta}
          selectionColor={tokens.color.accent}
        />
        {sufijo ? <Text style={estilos.sufijo} importantForAccessibility="no" accessibilityElementsHidden>{sufijo}</Text> : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, height: 56, paddingHorizontal: MAQUETA.margen },
  cabeceraTitulo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  titulos: { gap: tokens.espacio.xs },
  lugar: { marginTop: tokens.espacio.xs }, // el chip del lugar (bloque 19); con el gap, 8 como en la sesión
  recuperado: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  contenido: { paddingHorizontal: MAQUETA.margen, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio['2xl'], gap: MAQUETA.tarjetas },
  cuando: { gap: tokens.espacio.md, marginBottom: tokens.espacio.sm },
  fila: { flexDirection: 'row', gap: tokens.espacio.sm },
  campoFecha: { flex: 1.4 },
  duracion: { gap: tokens.espacio.xs },
  campoEnvoltorio: { gap: tokens.espacio.xs, minWidth: 0 },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  campo: {
    ...fuenteMono,
    minHeight: 48,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
  },
  campoConSufijo: { paddingRight: 48 },
  campoFoco: { borderColor: tokens.color.fieldFocus },
  sufijo: { ...fuente(), position: 'absolute', right: tokens.espacio.md, top: 0, bottom: 0, textAlignVertical: 'center', lineHeight: 48, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  tarjeta: { padding: tokens.espacio.md, gap: tokens.espacio.sm, borderRadius: tokens.radio.lg, ...estiloCristal() },
  tarjetaBloqueada: { opacity: 0.6 },
  tarjetaCabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, marginLeft: -tokens.espacio.sm },
  tarjetaTitulo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 48 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: 2 },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  series: { gap: tokens.espacio.xs, marginTop: tokens.espacio.xs, paddingTop: tokens.espacio.md, borderTopWidth: 1, borderTopColor: tokens.color.border },
  columnas: { flexDirection: 'row', gap: tokens.espacio.sm, paddingHorizontal: 6, paddingBottom: tokens.espacio.xs },
  columna: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: tokens.color.textMuted, textAlign: 'center' },
  grupo: { ...fuente(tokens.peso.medium), fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: tokens.color.textMuted, paddingHorizontal: 6, paddingTop: tokens.espacio.sm, paddingBottom: tokens.espacio.xs },
  accionesEjercicio: { flexDirection: 'row', flexWrap: 'wrap', marginTop: tokens.espacio.sm },
  accionDerecha: { marginLeft: 'auto' },
  accionTexto: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.espacio.sm },
  anadir: { flexGrow: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.border, marginTop: tokens.espacio.sm },
  anadirPulsado: { borderColor: tokens.color.borderAccent },
  anadirTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  anadirTextoPulsado: { color: tokens.color.accent },
  notas: { gap: tokens.espacio.xs, marginTop: tokens.espacio.sm },
  opcional: { color: tokens.color.textMuted, fontWeight: 'normal' },
  contador: { ...fuenteMono, alignSelf: 'flex-end', fontSize: tokens.letra.sm, color: tokens.color.textMuted, fontVariant: ['tabular-nums'] },
  areaNotas: {
    ...fuente(),
    minHeight: 88,
    padding: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface1,
    color: tokens.color.text,
    fontSize: tokens.letra.base,
    textAlignVertical: 'top',
  },
  // Avisos (sin conexión, 409, campos mal escritos): texto pequeño en rojo, sobre el botón.
  aviso: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
  errorCarga: { paddingHorizontal: MAQUETA.margen },
  guardar: { alignItems: 'center', paddingTop: tokens.espacio.lg },
  botonGuardar: { minWidth: 200, maxWidth: 280 },
});
