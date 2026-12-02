import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import {
  avisoEjerciciosBorrados,
  calcularResumen,
  construirEnvio,
  contar,
  ejerciciosBorradosConSeries,
  serieAnterior,
  sesionReducer,
} from '@compartido/sesionActiva.js';
import { formatCronometro, formatFechaRelativa } from '@compartido/formato.js';
import { seMuestra } from '@compartido/esfuerzo.js';
import { etiquetaDe } from '@compartido/opciones.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import { recordsDeSesion } from '@compartido/records.js';
import { indiceTrasMover } from '@compartido/orden.js';
import Boton from '@/componentes/Boton.jsx';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Icono from '@/componentes/Icono.jsx';
import ListaOrdenable, { Asa } from '@/componentes/ListaOrdenable.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { api } from '@/api/sesion.js';
import { descanso } from '@/descanso/index.js';
import { useOpciones } from '@/datos/opciones.js';
import { useUsuario } from '@/datos/usuario.js';
import { crearId, guardado } from '@/sesion/index.js';
import { lineaGrupoTipo, textoSiguiente } from '@/sesion/textos.js';
import { recogerAcciones } from '@/sesion/buzon.js';
import FilaSerie from '@/sesion/FilaSerie.jsx';
import EsfuerzoSerie from '@/sesion/EsfuerzoSerie.jsx';
import Reloj from '@/sesion/Reloj.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';
import { FondoLuz } from '@/componentes/Cristal.jsx';

// Sesión activa (bloque 12): la de la web (pages/ActiveSession) en el móvil.
//
// Qué viene de compartido/ (lo mismo que la web, con sus pruebas): el reducer con todo lo que le
// puede pasar a la sesión (marcar, rellenar con la vez anterior, añadir y quitar series, notas…),
// el resumen, lo que se envía al guardar, los formatos y el esfuerzo.
// Qué es propio del móvil:
//   - la sesión se escribe en un archivo con cada cambio (src/sesion/index.js): cerrar la app no
//     la pierde, y al abrirla se vuelve aquí;
//   - el descanso lo lleva el sistema (src/descanso): Live Activity en la pantalla bloqueada y aviso
//     al terminar, aunque la app esté cerrada. Aquí solo se enseña la barra con la cuenta atrás;
//   - guardar sin cobertura deja la sesión pendiente y se reintenta sola (src/sesion/guardado.js).

const MAX_NOTAS = 500; // el mismo límite que el modelo Session del servidor

// Salir de la sesión sin apilar otra pantalla encima: si se llegó desde las pestañas, se vuelve a
// ellas (dismissTo); si la app se abrió directamente en la sesión, se sustituye.
//   - Guardada: al Historial con los récords, como la web (bloque 12c).
//   - Pendiente (sin cobertura) o descartada: a Entrenar, que enseña la pendiente y la reintenta.
const salirA = (pathname, params) => {
  const destino = params ? { pathname, params } : pathname;
  if (router.canDismiss()) router.dismissTo(destino);
  else router.replace(destino);
};
const irARutinas = (params) => salirA('/rutinas', params);

// "+ Añadir serie", "Reemplazar ejercicio" y "+ Añadir ejercicio": borde discontinuo y texto gris,
// que se ponen verdes al pulsar (en la web, al pasar el ratón). El texto no se parte.
function AccionDiscontinua({ texto, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [estilos.anadir, pressed && estilos.anadirPulsado]}>
      {({ pressed }) => <Text style={[estilos.anadirTexto, pressed && estilos.anadirTextoPulsado]} numberOfLines={1}>{texto}</Text>}
    </Pressable>
  );
}

export default function Sesion() {
  const [sesion, dispatch] = useReducer(sesionReducer, null);
  const opciones = useOpciones();
  const usuario = useUsuario();
  const modoEsfuerzo = usuario?.preferencias?.esfuerzo ?? 'no';
  const rangoEsfuerzo = opciones?.esfuerzo?.rpe ?? null;
  const conEsfuerzo = seMuestra(modoEsfuerzo) && rangoEsfuerzo !== null;

  const [abierto, setAbierto] = useState(0);
  const [esfuerzoAbierto, setEsfuerzoAbierto] = useState(null);
  const [notaAbierta, setNotaAbierta] = useState(false);
  // Descanso en curso: { fin, exerciseIndex?, setIndex? }. El sistema guarda la hora de fin; la
  // serie solo sirve para pintar su pastilla en verde.
  const [enDescanso, setEnDescanso] = useState(null);
  const [avisos, setAvisos] = useState({ sinSonido: false, conRetraso: false });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const cargada = useRef(false);
  // Al terminar o descartar, ya no se escribe la sesión: una respuesta que llegue tarde (la vez
  // anterior) no debe pisar lo que deja el guardado (pendiente o nada).
  const cerrando = useRef(false);

  // Al abrir: la sesión del archivo. Sin sesión (o pendiente de guardar), a la lista.
  useEffect(() => {
    guardado.leer().then((g) => {
      if (!g?.sesion || g.pendiente) return irARutinas();
      dispatch({ type: 'cargar', sesion: g.sesion });
    });
  }, []);

  // Cada cambio, al archivo (menos la carga, que ya viene de él).
  useEffect(() => {
    if (!sesion || cerrando.current) return;
    if (!cargada.current) {
      cargada.current = true;
      return;
    }
    guardado.escribirSesion(sesion);
  }, [sesion]);

  // Al volver de elegir ejercicios (app/elegir.jsx): se aplican aquí, con el reducer de la sesión,
  // las acciones que dejó (reemplazar o añadir y su vez anterior). Al añadir, se abre el primero.
  useFocusEffect(
    useCallback(() => {
      if (!sesion) return;
      const acciones = recogerAcciones();
      if (acciones.length === 0) return;
      acciones.forEach(dispatch);
      const añadir = acciones.find((a) => a.type === 'añadirEjercicios');
      if (añadir) setAbierto(sesion.ejercicios.length);
    }, [sesion])
  );

  // El descanso que siga en curso (p. ej. tras cerrar la app con él contando), al abrir y al volver.
  const sincronizarDescanso = useCallback(async () => {
    const d = await descanso.alVolver();
    setEnDescanso((actual) => (d ? { ...actual, fin: d.fin } : null));
  }, []);
  useEffect(() => {
    sincronizarDescanso();
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && sincronizarDescanso());
    return () => sub.remove();
  }, [sincronizarDescanso]);

  // La vez anterior y la nota de la última vez: una vez por sesión y guardadas en ella, como en la
  // web (así siguen al reabrir sin cobertura). Si fallan, se reintenta la próxima vez que se abra.
  const faltanAnteriores = Boolean(sesion) && !sesion.anteriores;
  useEffect(() => {
    if (!faltanAnteriores) return;
    const ids = [...new Set(sesion.ejercicios.filter((ej) => !ej.bloqueado).map((ej) => ej.exerciseId))];
    if (ids.length === 0) return;
    api
      .pedir(`/sessions/previous-sets?exerciseIds=${ids.join(',')}`)
      .then(async (r) => r.ok && dispatch({ type: 'guardarAnteriores', anteriores: (await r.json()).anteriores }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltanAnteriores]);
  const faltaNota = Boolean(sesion?.workoutId) && sesion.notaAnterior === undefined;
  useEffect(() => {
    if (!faltaNota) return;
    api
      .pedir(`/sessions/previous-note?workoutId=${sesion.workoutId}`)
      .then(async (r) => r.ok && dispatch({ type: 'guardarNotaAnterior', notaAnterior: (await r.json()).notaAnterior }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaNota]);

  if (!sesion) return <View style={estilos.pantalla} />;

  const empezarDescanso = async (exerciseIndex, setIndex, sesionTrasMarcar) => {
    const segundos = sesion.ejercicios[exerciseIndex].descansoSegundos;
    if (!(segundos > 0)) return;
    const r = await descanso.empezar({ segundos, rutina: sesion.nombre, siguiente: textoSiguiente(sesionTrasMarcar, exerciseIndex, setIndex) });
    setAvisos({ sinSonido: !r.sonara, conRetraso: r.sonara && r.puntual === false });
    setEnDescanso({ fin: r.fin, exerciseIndex, setIndex });
  };

  const alternar = (exerciseIndex, setIndex) => {
    const marcando = !sesion.ejercicios[exerciseIndex].sets[setIndex].completada;
    const accion = { type: 'alternarCompletada', exerciseIndex, setIndex };
    dispatch(accion);
    if (marcando) empezarDescanso(exerciseIndex, setIndex, sesionReducer(sesion, accion));
    else if (enDescanso?.exerciseIndex === exerciseIndex && enDescanso?.setIndex === setIndex) saltarDescanso();
  };

  const quitarSerie = (exerciseIndex, setIndex) => {
    dispatch({ type: 'quitarSerie', exerciseIndex, setIndex });
    if (enDescanso?.exerciseIndex === exerciseIndex && enDescanso?.setIndex === setIndex) saltarDescanso();
  };

  const saltarDescanso = async () => {
    await descanso.terminar();
    setEnDescanso(null);
  };
  const cambiarDescanso = async (segundos) => {
    const r = await descanso.cambiar(segundos);
    if (r) setEnDescanso((d) => d && { ...d, fin: r.fin });
  };

  // Arrastrar un ejercicio (como la web, bloque 9b): el reducer cambia el orden; el ejercicio
  // abierto y el descanso señalan por posición, así que se recolocan para seguir al mismo.
  const moverEjercicio = (desde, hasta) => {
    dispatch({ type: 'moverEjercicio', desde, hasta });
    setAbierto((i) => indiceTrasMover(i, desde, hasta));
    setEnDescanso((d) => (d && d.exerciseIndex !== undefined ? { ...d, exerciseIndex: indiceTrasMover(d.exerciseIndex, desde, hasta) } : d));
  };

  const resumen = calcularResumen(sesion);

  // Terminar: como en la web, antes se mira qué ejercicios ya no existen para avisar de lo que no
  // se guardará. Sin cobertura no se puede mirar: se guarda igual (queda pendiente) y, si al final
  // alguno no existe, el servidor lo dirá y la sesión vuelve aquí sin perder nada.
  const terminar = async () => {
    setError('');
    if (resumen.setsCompletados === 0) {
      setError('No has completado ninguna serie. Marca alguna antes de terminar.');
      return;
    }
    let borrados = [];
    try {
      const r = await api.pedir('/exercises');
      if (r.ok) borrados = ejerciciosBorradosConSeries(sesion, new Set((await r.json()).exercises.map((e) => e._id)));
    } catch {
      // Sin red: se sigue.
    }
    const idsBorrados = new Set(borrados.map((ej) => ej.exerciseId));
    const aGuardar = calcularResumen({ ...sesion, ejercicios: sesion.ejercicios.filter((ej) => !idsBorrados.has(ej.exerciseId)) });
    if (aGuardar.setsCompletados === 0) {
      setError(`${avisoEjerciciosBorrados(borrados)} No queda ninguna serie que guardar: descarta la sesión.`);
      return;
    }
    const duracion = formatCronometro((Date.now() - sesion.startTime) / 1000);
    // Los mismos textos que el diálogo de terminar de la web.
    const ok = await preguntar({
      titulo: '¿Terminar la sesión?',
      mensaje:
        `Resumen: ${contar(aGuardar.ejerciciosCompletados, 'ejercicio', 'ejercicios')} · ${contar(aGuardar.setsCompletados, 'serie', 'series')} · ${duracion}. Se guardará y no podrás editarla.` +
        (borrados.length > 0 ? ` ${avisoEjerciciosBorrados(borrados)}` : ''),
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Terminar y guardar', variante: 'primary', valor: true },
      ],
    });
    if (ok) guardar(idsBorrados);
  };

  const guardar = async (idsBorrados) => {
    setGuardando(true);
    cerrando.current = true;
    const r = await guardado.terminar(sesion, construirEnvio(sesion, { idsBorrados, ahora: Date.now() }));
    setGuardando(false);
    if (r.estado === 'error') {
      cerrando.current = false;
      return setError(r.mensaje);
    }
    await descanso.terminar();
    setEnDescanso(null);
    if (r.estado === 'guardada') {
      actualizarWidget(api);
      return salirA('/historial', { actualizado: String(Date.now()), records: JSON.stringify(recordsDeSesion(r.sesionGuardada)) });
    }
    irARutinas({ pendiente: String(Date.now()) });
  };

  const descartar = async () => {
    const ok = await preguntar({
      titulo: '¿Descartar esta sesión?',
      mensaje: 'Se perderá todo lo que hayas registrado en este entrenamiento. Esta acción no se puede deshacer.',
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Descartar', variante: 'danger', valor: true },
      ],
    });
    if (!ok) return;
    cerrando.current = true;
    await guardado.olvidar();
    await descanso.terminar();
    irARutinas();
  };

  const verPictograma = (ej) =>
    router.push({
      pathname: '/pictograma',
      params: {
        id: elegirPictograma(ej) ?? '',
        nombre: ej.exerciseNombre,
        grupo: ej.grupoMuscular && opciones ? etiquetaDe(opciones.gruposMusculares, ej.grupoMuscular) : (ej.grupoMuscular ?? ''),
        tipo: ej.tipo && opciones ? etiquetaDe(opciones.tipos, ej.tipo) : (ej.tipo ?? ''),
      },
    });

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      {/* El fondo de luz detrás del cristal (paso 10). */}
      <FondoLuz />
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver a las rutinas (la sesión sigue)" onPress={() => irARutinas()} />
        <View style={estilos.cabeceraTexto}>
          <Text style={estilos.titulo} numberOfLines={1} accessibilityRole="header">{sesion.nombre}</Text>
          {/* Con el año (como la web) no cabe en una línea al lado del crono: hasta dos. */}
          <Text style={estilos.subtitulo} numberOfLines={2}>
            {new Date(sesion.startTime).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>
        <Reloj>
          {(ahora) => (
            <Text style={estilos.crono} numberOfLines={1} accessibilityLabel={`Tiempo de sesión ${formatCronometro((ahora - sesion.startTime) / 1000)}`}>
              {formatCronometro((ahora - sesion.startTime) / 1000)}
            </Text>
          )}
        </Reloj>
      </View>

      <KeyboardAvoidingView style={estilos.flex} behavior="padding">
        <ScrollView scrollEnabled={!arrastrando} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {sesion.notaAnterior ? (
            <Pressable onPress={() => setNotaAbierta((a) => !a)} accessibilityRole="button" accessibilityState={{ expanded: notaAbierta }} style={estilos.notaAnterior}>
              <Text style={estilos.notaAnteriorTexto} numberOfLines={notaAbierta ? undefined : 2}>
                <Text style={estilos.notaAnteriorCuando}>La última vez ({formatFechaRelativa(sesion.notaAnterior.fecha)}): </Text>
                «{sesion.notaAnterior.texto}»
              </Text>
            </Pressable>
          ) : null}

          {/* Los ejercicios se reordenan arrastrando desde el asa ⋮⋮, como en la web. */}
          <ListaOrdenable ids={sesion.ejercicios.map((ej) => ej.exerciseId)} onMover={moverEjercicio} onArrastrando={setArrastrando}>
          {(id, asa) => {
            const exerciseIndex = sesion.ejercicios.findIndex((e) => e.exerciseId === id);
            const ej = sesion.ejercicios[exerciseIndex];
            const hechas = ej.sets.filter((s) => s.completada).length;
            const completo = ej.sets.length > 0 && hechas === ej.sets.length;
            const estaAbierto = abierto === exerciseIndex && !ej.bloqueado;
            const linea = lineaGrupoTipo(ej, opciones, etiquetaDe);
            return (
              <View style={[estilos.tarjeta, completo && estilos.tarjetaCompleta, ej.bloqueado && estilos.tarjetaBloqueada]}>
                <View style={estilos.tarjetaCabecera}>
                  <Asa {...asa} accessibilityLabel={`Mover ${ej.exerciseNombre}`} />
                  <Pressable onPress={() => verPictograma(ej)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Ver «${ej.exerciseNombre}» en grande`}>
                    <Miniatura id={elegirPictograma(ej)} tam={40} />
                  </Pressable>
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
                        <Text style={estilos.cuenta}>{hechas}/{ej.sets.length}</Text>
                        <Icono nombre={estaAbierto ? 'arriba' : 'abajo'} tam={20} />
                      </>
                    )}
                  </Pressable>
                </View>

                {estaAbierto ? (
                  <View style={estilos.series}>
                    <View style={estilos.columnas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <Text style={[estilos.columna, { width: 28 }]}>#</Text>
                      <Text style={[estilos.columna, estilos.flex]}>Peso (kg)</Text>
                      <Text style={[estilos.columna, estilos.flex]}>Reps</Text>
                      <View style={{ width: 52 + 44 + 48 + 12 }} />
                    </View>
                    {ej.sets.map((serie, setIndex) => {
                      const anterior = serieAnterior(sesion, exerciseIndex, setIndex);
                      const activa = enDescanso && enDescanso.exerciseIndex === exerciseIndex && enDescanso.setIndex === setIndex;
                      const fila = (restante) => (
                        <FilaSerie
                          numero={setIndex + 1}
                          serie={serie}
                          anterior={anterior}
                          descansoSegundos={ej.descansoSegundos}
                          restante={restante}
                          onCambiar={(cambios) => dispatch({ type: 'actualizarSerie', exerciseIndex, setIndex, cambios })}
                          onAlternar={() => alternar(exerciseIndex, setIndex)}
                          onDescanso={() => empezarDescanso(exerciseIndex, setIndex, sesion)}
                          onQuitar={() => quitarSerie(exerciseIndex, setIndex)}
                        />
                      );
                      return (
                        <View key={serie.id}>
                          {activa ? <Reloj cada={500}>{(ahora) => fila(Math.max(0, (enDescanso.fin - ahora) / 1000))}</Reloj> : fila(null)}
                          {conEsfuerzo ? (
                            <EsfuerzoSerie
                              rpe={serie.rpe ?? null}
                              rpeAnterior={anterior?.rpe ?? null}
                              modo={modoEsfuerzo}
                              rango={rangoEsfuerzo}
                              numeroSerie={setIndex + 1}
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
                      <AccionDiscontinua texto="+ Añadir serie" onPress={() => dispatch({ type: 'añadirSerie', exerciseIndex, id: crearId() })} />
                      <AccionDiscontinua texto="Reemplazar ejercicio" onPress={() => router.push({ pathname: '/elegir', params: { indice: String(exerciseIndex) } })} />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          }}
          </ListaOrdenable>

          <AccionDiscontinua texto="+ Añadir ejercicio" onPress={() => router.push('/elegir')} />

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

          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}
          <View style={estilos.terminar}>
            <Boton texto={guardando ? 'Guardando…' : 'Terminar sesión'} onPress={terminar} desactivado={guardando} tam="lg" estilo={estilos.botonTerminar} />
          </View>
          <View style={estilos.descartar}>
            <BotonEliminar texto="Descartar sesión" onPress={descartar} desactivado={guardando} />
          </View>
        </ScrollView>

        {enDescanso ? (
          <Reloj cada={500}>
            {(ahora) => {
              const restante = Math.max(0, (enDescanso.fin - ahora) / 1000);
              return (
                <View style={estilos.barra} accessibilityLiveRegion="polite">
                  <View style={estilos.barraFila}>
                    <View style={estilos.flex}>
                      <Text style={estilos.barraEtiqueta}>{restante > 0 ? 'Descanso' : 'Descanso terminado'}</Text>
                      <Text style={estilos.barraCuenta}>{formatCronometro(Math.ceil(restante))}</Text>
                    </View>
                    <Boton variante="outline" tam="sm" texto="−15 s" etiqueta="Quitar 15 segundos" onPress={() => cambiarDescanso(-15)} />
                    <Boton variante="outline" tam="sm" texto="+15 s" etiqueta="Añadir 15 segundos" onPress={() => cambiarDescanso(15)} />
                    <Boton variante="ghost" tam="sm" texto={restante > 0 ? 'Saltar' : 'Cerrar'} etiqueta={restante > 0 ? 'Saltar el descanso' : 'Cerrar'} onPress={saltarDescanso} />
                  </View>
                  {avisos.sinSonido ? <Text style={estilos.barraAviso}>No sonará al terminar: las notificaciones de Yield Fit están desactivadas en Ajustes.</Text> : null}
                  {avisos.conRetraso ? <Text style={estilos.barraAviso}>El aviso puede llegar con algo de retraso.</Text> : null}
                </View>
              );
            }}
          </Reloj>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, paddingHorizontal: tokens.espacio.md, paddingVertical: tokens.espacio.sm },
  cabeceraTexto: { flex: 1, minWidth: 0 },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.xl, letterSpacing: -0.3, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  // El crono, en una píldora con el borde verde (como la web).
  crono: {
    ...fuenteMono,
    fontSize: tokens.letra.lg,
    color: tokens.color.accent,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    minWidth: 110,
    paddingVertical: tokens.espacio.xs,
    paddingHorizontal: tokens.espacio.md,
    borderWidth: 1.5,
    borderColor: tokens.color.borderAccent,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
  },
  contenido: { padding: tokens.espacio.md, paddingBottom: tokens.espacio['2xl'], gap: tokens.espacio.sm },
  notaAnterior: { padding: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.surface1, borderWidth: 1, borderColor: tokens.color.border },
  notaAnteriorTexto: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  notaAnteriorCuando: { color: tokens.color.textMuted },
  tarjeta: { padding: tokens.espacio.md, gap: tokens.espacio.sm, borderRadius: tokens.radio.lg, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface1 },
  tarjetaCompleta: { borderColor: tokens.color.accentMedium },
  tarjetaBloqueada: { opacity: 0.6 },
  tarjetaCabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, marginLeft: -tokens.espacio.sm },
  tarjetaTitulo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 48 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  linea: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, marginTop: 2 },
  cuenta: { ...fuenteMono, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  proximamente: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  // Abierto: una línea separa la cabecera de las series.
  series: { gap: tokens.espacio.xs, paddingTop: tokens.espacio.sm, borderTopWidth: 1, borderTopColor: tokens.color.border },
  columnas: { flexDirection: 'row', gap: tokens.espacio.xs, paddingLeft: tokens.espacio.sm },
  columna: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted, textAlign: 'center' },
  // Si no caben en una fila, se apilan (como GrupoBotones).
  accionesEjercicio: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.espacio.sm },
  anadir: { flexGrow: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.border, marginTop: tokens.espacio.xs },
  anadirPulsado: { borderColor: tokens.color.borderAccent },
  anadirTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  anadirTextoPulsado: { color: tokens.color.accent },
  notas: { gap: tokens.espacio.xs, marginTop: tokens.espacio.sm },
  // Como la etiqueta de Campo, para que todas se vean iguales.
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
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
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error, padding: tokens.espacio.md, borderRadius: tokens.radio.md, backgroundColor: tokens.color.dangerFill },
  // Como en la web: la acción destructiva, discreta y a la derecha, al final.
  // "Terminar sesión", centrado y a su ancho (a todo el ancho competía con el resto), como la web.
  terminar: { alignItems: 'center', paddingTop: tokens.espacio.md },
  botonTerminar: { minWidth: 200, maxWidth: 280 },
  // Separada del botón principal por una línea.
  descartar: { alignItems: 'flex-end', marginTop: tokens.espacio.md, paddingTop: tokens.espacio.md, borderTopWidth: 1, borderTopColor: tokens.color.border },
  // Flota sobre la sesión: cristal (color-bg-glass), como las barras de la web.
  barra: { padding: tokens.espacio.md, paddingBottom: tokens.espacio.lg, gap: tokens.espacio.xs, borderTopWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.bgGlass },
  barraFila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  barraEtiqueta: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  barraCuenta: { ...fuenteMono, fontSize: tokens.letra.xl, color: tokens.color.accent, fontVariant: ['tabular-nums'] },
  barraAviso: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
});
