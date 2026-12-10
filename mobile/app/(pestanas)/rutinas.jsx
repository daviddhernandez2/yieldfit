import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { pictogramaDeRutina } from '@compartido/trazosPictograma.js';
import { agruparPorCarpeta, alternarPlegada, nombrePlantilla, textoCabeceraCarpeta } from '@compartido/carpetas.js';
import Miniatura from '@/componentes/Miniatura.jsx';
import Icono from '@/componentes/Icono.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Boton from '@/componentes/Boton.jsx';
import Cabecera from '@/componentes/Cabecera.jsx';
import PantallaPestana from '@/componentes/CabeceraApp.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { api } from '@/api/sesion.js';
import { enviar } from '@/api/enviar.js';
import { useCarpetas } from '@/carpetas/carpetas.js';
import { precargarRutinas } from '@/sesion/precargar.js';
import { plegadas as almacenPlegadas } from '@/carpetas/plegadas.js';
import MoverACarpeta from '@/carpetas/MoverACarpeta.jsx';
import GestionarCarpetas from '@/carpetas/GestionarCarpetas.jsx';
import { empezarConPregunta } from '@/sesion/empezarConPregunta.js';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { actualizarWidget } from '@/widget/index.js';
import { tokens, MAQUETA, fuente, fuenteMono } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Entrenamiento (bloque 12; pestaña Entrenar desde el 12c): la lista de rutinas con su Miniatura.
// Tocar una la empieza.
//   - Si ya hay una sesión en curso, se continúa desde MiniSesion (encima de la barra, en todas las
//     pestañas; paso 10), y empezar otra pregunta antes de descartarla.
//   - Al terminar una sesión se va al Historial, con los récords (12c). Sin cobertura también: la
//     sesión espera en la bandeja de salida ("Por subir", bloque 14) y aquí ya no bloquea empezar otra.
// La racha del widget se pone al día al abrir y al volver a primer plano.
//
// Carpetas (bloque 16, tarjeta Carpetas), como en la web: con alguna, la lista va en secciones, una
// por carpeta en su orden y "Sin carpeta" al final (agruparPorCarpeta, en compartido/). Cada
// cabecera pliega su sección y el móvil lo recuerda. Sin ninguna carpeta, la lista es la de siempre.
// Al tocar una rutina, además de Editar e Iniciar: Duplicar y "Mover a…"; al final de la lista,
// "Gestionar carpetas".

// "Sin carpeta" también se puede plegar; se recuerda con este id, que nunca es el de una carpeta.
const ID_SIN_CARPETA = 'sin-carpeta';
// Abrir una hoja justo cuando se cierra el diálogo de la rutina: en iOS, una ventana modal que se
// presenta mientras la otra aún se va puede no aparecer. Se espera lo que dura su salida.
const esperarDialogo = () => new Promise((resolver) => setTimeout(resolver, tokens.movimiento.overlay + 50));


export default function Rutinas() {
  const hueco = useHuecoBarra();
  const [rutinas, setRutinas] = useState(null);
  const [error, setError] = useState('');
  const [empezando, setEmpezando] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');
  const [version, setVersion] = useState(0);
  const { carpetas, crear, renombrar, ordenar, quitar } = useCarpetas(version);
  const [plegadas, setPlegadas] = useState([]);
  const [moviendo, setMoviendo] = useState(null);
  const [gestionando, setGestionando] = useState(false);
  useEffect(() => {
    almacenPlegadas.leer().then(setPlegadas);
  }, []);

  const cargar = useCallback(async () => {
    setError('');
    try {
      const r = await api.pedir('/workouts');
      if (r.status === 401) return router.replace('/login');
      if (!r.ok) throw new Error();
      const { workouts } = await r.json();
      setRutinas(workouts);
      // Con red, lo que cada rutina pide al empezar, para poder entrenar sin red (bloque 14).
      if (!r.desdeCache) precargarRutinas(workouts);
    } catch {
      setError('No se pudieron cargar las rutinas.');
    }
  }, []);

  // Al entrar en la pestaña (también al volver de crear o editar una rutina): las rutinas.
  useFocusEffect(
    useCallback(() => {
      cargar();
      // Las carpetas también: se pueden haber cambiado en la web.
      setVersion((v) => v + 1);
    }, [cargar])
  );

  useEffect(() => {
    actualizarWidget(api);
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      actualizarWidget(api);
    });
    return () => sub.remove();
  }, []);

  // Tocar una rutina, como en la web (WorkoutActionsModal): ¿editarla o iniciarla? Iniciar sigue el
  // mismo flujo que el widget "Empezar rutina" del Inicio (src/sesion/empezarConPregunta.js).
  const tocarRutina = async (rutina) => {
    setErrorAccion('');
    const accion = await preguntar({
      titulo: rutina.nombre,
      mensaje: '¿Qué quieres hacer?',
      botones: [
        { texto: 'Editar', variante: 'outline', valor: 'editar' },
        { texto: 'Iniciar', variante: 'primary', valor: 'iniciar' },
      ],
      // "Mover a…" solo con las carpetas cargadas: sin ellas, la hoja saldría vacía.
      secundarias: [{ texto: 'Duplicar', valor: 'duplicar' }, ...(carpetas ? [{ texto: 'Mover a…', valor: 'mover' }] : [])],
    });
    if (accion === 'editar') return router.push({ pathname: '/rutina', params: { id: rutina._id } });
    if (accion === 'duplicar') return duplicar(rutina);
    if (accion === 'mover') {
      await esperarDialogo();
      return setMoviendo(rutina);
    }
    if (accion !== 'iniciar') return undefined;
    return empezarConPregunta(rutina, { marcarEmpezando: setEmpezando });
  };

  // Duplicar: el servidor hace la copia entera y se abre su formulario para cambiarle el nombre.
  const duplicar = async (rutina) => {
    try {
      const { workout } = await enviar(`/workouts/${rutina._id}/copia`, 'POST');
      router.push({ pathname: '/rutina', params: { id: workout._id } });
    } catch (e) {
      setErrorAccion(e.message);
    }
  };

  // Mover solo manda la carpeta (null = "Sin carpeta"); el servidor devuelve la rutina entera.
  const mover = async (carpetaId) => {
    const { workout } = await enviar(`/workouts/${moviendo._id}`, 'PUT', { carpetaId });
    setRutinas((lista) => lista.map((r) => (r._id === workout._id ? workout : r)));
  };

  // Al quitar una carpeta, sus rutinas se quedan sin carpeta (el servidor las desmarca); aquí igual.
  const quitarCarpeta = async (id) => {
    await quitar(id);
    setRutinas((lista) => lista.map((r) => (r.carpetaId === id ? { ...r, carpetaId: undefined } : r)));
  };

  const plegar = (id) => {
    const nuevas = alternarPlegada(plegadas, id);
    setPlegadas(nuevas);
    almacenPlegadas.guardar(nuevas);
  };

  const cuantas = (id) => (rutinas ?? []).filter((r) => r.carpetaId === id).length;
  const listaCarpetas = carpetas ?? [];

  // La lista plana para la FlatList: cabeceras de carpeta, tarjetas y "Sin rutinas".
  const elementos = [];
  if (rutinas) {
    for (const { carpeta, rutinas: suyas } of agruparPorCarpeta(rutinas, listaCarpetas)) {
      if (listaCarpetas.length === 0) {
        suyas.forEach((r) => elementos.push({ tipo: 'rutina', clave: r._id, rutina: r }));
        continue;
      }
      const id = carpeta?._id ?? ID_SIN_CARPETA;
      const plegada = plegadas.includes(String(id));
      elementos.push({ tipo: 'cabecera', clave: `c-${id}`, id, nombre: carpeta?.nombre ?? 'Sin carpeta', cuantas: suyas.length, plegada });
      if (plegada) continue;
      if (suyas.length === 0) elementos.push({ tipo: 'vacia', clave: `v-${id}` });
      suyas.forEach((r) => elementos.push({ tipo: 'rutina', clave: r._id, rutina: r }));
    }
  }

  const pintar = ({ item }) => {
    if (item.tipo === 'cabecera') {
      return (
        // Toda la cabecera pliega y despliega; VoiceOver dice "Gimnasio, 3 rutinas, abierta".
        <Pressable onPress={() => plegar(item.id)} accessibilityRole="button" accessibilityLabel={textoCabeceraCarpeta(item.nombre, item.cuantas, item.plegada)} style={({ pressed }) => [estilos.cabeceraCarpeta, pressed && estilos.textoPulsado]}>
          <View style={item.plegada ? estilos.flechaPlegada : null}>
            <Icono nombre="abajo" tam={16} color={tokens.color.textMuted} />
          </View>
          <Text style={estilos.nombreCarpeta} numberOfLines={1}>{item.nombre}</Text>
          <Text style={estilos.cuentaCarpeta}>{item.cuantas}</Text>
        </Pressable>
      );
    }
    if (item.tipo === 'vacia') return <Text style={estilos.sinRutinas}>Sin rutinas</Text>;
    const r = item.rutina;
    const plantilla = nombrePlantilla(rutinas, r);
    return (
      <Pressable
        style={({ pressed }) => [estilos.tarjeta, pressed && estilos.pulsada]}
        onPress={() => tocarRutina(r)}
        disabled={empezando !== null}
        accessibilityRole="button"
        accessibilityLabel={`${r.nombre}${plantilla ? `, copia de ${plantilla}` : ''}: editar o iniciar`}
      >
        <Miniatura id={pictogramaDeRutina(r.icono)} tam={48} />
        {/* El nombre y, en una copia, de qué rutina salió (si la plantilla se borró, no sale). */}
        <View style={estilos.flex}>
          <Text style={estilos.nombre} numberOfLines={1}>{r.nombre}</Text>
          {plantilla ? <Text style={estilos.plantilla} numberOfLines={1}>de {plantilla}</Text> : null}
        </View>
        {empezando === r._id ? <ActivityIndicator color={tokens.color.accent} /> : <Icono nombre="adelante" tam={20} />}
        <ContornoCristal radio={tokens.radio.lg} />
      </Pressable>
    );
  };

  const cabecera = (
    <View style={estilos.encabezado}>
      {errorAccion ? <Text style={estilos.error} accessibilityRole="alert">{errorAccion}</Text> : null}
    </View>
  );

  // La cabecera de la app (CabeceraApp): a la izquierda, "+" para una rutina nueva.
  return (
    <PantallaPestana ruta="/rutinas" izquierda={<BotonIcono icono="mas" etiqueta="Nuevo entrenamiento" onPress={() => router.push('/rutina')} />}>
      {({ arriba, alDesplazar }) => (
        <>
          {error ? (
            <View style={[estilos.errorCaja, { paddingTop: arriba }]}>
              <Cabecera titulo="Entrenamiento" />
              <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
              <Boton variante="outline" texto="Reintentar" onPress={cargar} />
            </View>
          ) : rutinas === null ? (
            // Mientras llegan las rutinas: tres tarjetas con su Miniatura y el nombre, como en la web.
            <ZonaCarga etiqueta="Cargando tus rutinas" estilo={[estilos.lista, { paddingTop: arriba }]}>
              <Cabecera titulo="Entrenamiento" />
              {[45, 35, 52].map((ancho) => (
                <View key={ancho} style={estilos.tarjeta}>
                  <Esqueleto forma="bloque" ancho={48} alto={48} />
                  <Esqueleto ancho={`${ancho}%`} alto={16} />
                  <ContornoCristal radio={tokens.radio.lg} />
                </View>
              ))}
            </ZonaCarga>
          ) : (
            <FlatList
              data={elementos}
              keyExtractor={(e) => e.clave}
              contentContainerStyle={[estilos.lista, { paddingTop: arriba, paddingBottom: hueco }]}
              onScroll={alDesplazar}
              scrollEventThrottle={16}
              ListHeaderComponent={
                <>
                  <Cabecera titulo="Entrenamiento" />
                  {cabecera}
                </>
              }
              ListEmptyComponent={<Text style={estilos.vacio}>Aún no tienes rutinas. Crea tu primera para empezar a entrenar.</Text>}
              renderItem={pintar}
              ListFooterComponent={
                // Con las carpetas sin cargar no se ofrece gestionarlas: se vería la lista vacía.
                carpetas ? (
                  <Pressable onPress={() => setGestionando(true)} accessibilityRole="button" style={({ pressed }) => [estilos.gestionar, pressed && estilos.textoPulsado]}>
                    <Icono nombre="carpeta" tam={20} color={tokens.color.textMuted} />
                    <Text style={estilos.gestionarTexto}>Gestionar carpetas</Text>
                  </Pressable>
                ) : null
              }
            />
          )}
          {/* Las dos hojas (ventanas modales): van aquí porque PantallaPestana solo pinta lo que
              devuelve esta función. */}
          <MoverACarpeta rutina={moviendo} carpetas={listaCarpetas} cuantas={cuantas} onMover={mover} onCrear={crear} onCerrar={() => setMoviendo(null)} />
          <GestionarCarpetas
            visible={gestionando}
            carpetas={listaCarpetas}
            cuantas={cuantas}
            crear={crear}
            renombrar={renombrar}
            ordenar={ordenar}
            quitar={quitarCarpeta}
            onCerrar={() => setGestionando(false)}
          />
        </>
      )}
    </PantallaPestana>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1, minWidth: 0 },
  encabezado: { gap: tokens.espacio.sm, marginBottom: tokens.espacio.xs },
  lista: { paddingHorizontal: MAQUETA.margen, gap: MAQUETA.tarjetas },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    // space-md con radius-lg: la Miniatura (radius-sm) queda concéntrica.
    padding: tokens.espacio.md,
    paddingRight: tokens.espacio.lg,
    borderRadius: tokens.radio.lg,
    ...estiloCristal(),
  },
  pulsada: { backgroundColor: tokens.color.surface2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  plantilla: { ...fuente(), marginTop: 2, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  // Cabecera de carpeta (bloque 16): 44 de alto, la flecha, el nombre y la cuenta en Geist Mono.
  cabeceraCarpeta: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 44 },
  flechaPlegada: { transform: [{ rotate: '-90deg' }] },
  nombreCarpeta: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  cuentaCarpeta: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  sinRutinas: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  textoPulsado: { opacity: 0.6 },
  gestionar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: tokens.espacio.sm, minHeight: 44, marginTop: tokens.espacio.sm },
  gestionarTexto: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  errorCaja: { padding: tokens.espacio.md, gap: tokens.espacio.md, alignItems: 'flex-start' },
  error: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.error },
  vacio: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted, padding: tokens.espacio.md },
});
