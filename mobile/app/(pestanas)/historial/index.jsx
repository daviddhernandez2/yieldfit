import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { formatDuracion } from '@compartido/formato.js';
import { formatFechaSesion, pesoTotal } from '@compartido/historial.js';
import { listarNombres, recordsDeSesion } from '@compartido/records.js';
import AvisoRecords from '@/componentes/AvisoRecords.jsx';
import Boton from '@/componentes/Boton.jsx';
import Cabecera from '@/componentes/Cabecera.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import PantallaPestana from '@/componentes/CabeceraApp.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import Icono from '@/componentes/Icono.jsx';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import Calendario from '@/historial/Calendario.jsx';
import Proximos from '@/historial/Proximos.jsx';
import PorSubir from '@/historial/PorSubir.jsx';
import { useUltimaSubida } from '@/sesion/subida.js';
import { empezarConPregunta } from '@/sesion/empezarConPregunta.js';
import { api } from '@/api/sesion.js';
import { URL_WEB } from '@/datos/enlaces.js';
import { tocaRecargar } from '@/sesion/edicion.js';
import { tokens, MAQUETA, fuente } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Calendario (antes Historial; bloque 12c, paso 2, y 8c): la página History de la web en la app.
//   - Desde el 8c, arriba lo próximo planificado (Próximos) y el calendario con lo hecho y lo
//     planificado; las sesiones hechas, debajo ("Hechos").
//   - Arriba, el aviso de récords si se acaba de guardar una sesión que batió alguno (llega en los
//     parámetros desde la sesión), y el calendario de días entrenados.
//   - Las sesiones, de la más reciente a la más antigua, de 20 en 20: "Cargar más" pide las
//     siguientes (paginación por cursor, DECISIONS 0027).
//   - Tocar una abre su detalle (/historial/<id>), dentro de esta misma pestaña.
//   - Encima de "Hechos", lo que espera en la bandeja de salida ("Por subir", bloque 14). Al
//     terminar sin red se llega aquí con los récords provisionales; al subirse, la lista se pide otra
//     vez y los récords del servidor sustituyen a esos.
//   - Importar de Strong se queda en la web (decisión de David): el botón de la cabecera la abre.
// Los cálculos (fecha, peso total, récords) son los de la web, en compartido/.

const pedirPagina = async (cursor) => {
  const r = await api.pedir(`/sessions${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
  if (r.status === 401) {
    router.replace('/login');
    return null;
  }
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message ?? 'Error al cargar el historial.');
  return datos;
};

export default function Historial() {
  const params = useLocalSearchParams();
  const hueco = useHuecoBarra();
  const [sesiones, setSesiones] = useState(null); // null mientras carga la primera página
  const [cursor, setCursor] = useState(null);
  const [error, setError] = useState('');
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState('');
  const [records, setRecords] = useState([]);
  const [provisional, setProvisional] = useState(false); // los récords son de un entreno sin subir
  const ultimaSubida = useUltimaSubida();
  // El valor de ahora para el efecto de la subida, sin que cambiarlo lo vuelva a lanzar.
  const provisionalAhora = useRef(false);
  provisionalAhora.current = provisional;
  // El calendario y Próximos se vuelven a pedir cuando cambia el historial (se guarda o se borra una
  // sesión) o lo planificado (se planifica, mueve o quita).
  const [version, setVersion] = useState(0);
  // Abrir un día del calendario desde Próximos; n cambia en cada petición.
  const [pedido, setPedido] = useState(null);
  const abrirDia = (dia) => setPedido((actual) => ({ dia, n: (actual?.n ?? 0) + 1 }));
  // Planificar en el widget Próximo entrenamiento del Inicio abre aquí el día de hoy (abrirDia y la
  // hora en vez, para que cada toque cuente).
  useEffect(() => {
    if (params.abrirDia) abrirDia(params.abrirDia);
  }, [params.abrirDia, params.vez]);
  // Empezar la rutina de un plan de hoy: el mismo flujo que en Entrenar. El plan queda hecho solo, al
  // guardar la sesión de esa rutina hoy.
  const empezar = (plan) => empezarConPregunta({ _id: plan.workoutId, nombre: plan.nombre });

  const cargar = useCallback(async () => {
    setError('');
    try {
      const datos = await pedirPagina(null);
      if (!datos) return;
      setSesiones(datos.sessions);
      setCursor(datos.siguienteCursor);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Al llegar de guardar una sesión (o de borrar una en el detalle), la lista se pide de nuevo. La
  // hora va en el parámetro para que dos guardados seguidos cuenten como cambios distintos.
  useEffect(() => {
    if (!params.actualizado) return;
    try {
      setRecords(JSON.parse(params.records ?? '[]'));
    } catch {
      setRecords([]);
    }
    setProvisional(params.provisional === '1');
    cargar();
  }, [params.actualizado, params.records, params.provisional, cargar]);

  // Se ha subido algo de la bandeja: a la lista, y sus récords (los del servidor) en el aviso. Si no
  // trae ninguno y el aviso era provisional, se va: el servidor no los ha confirmado.
  useEffect(() => {
    if (ultimaSubida.n === 0) return;
    if (ultimaSubida.records.length > 0) setRecords(ultimaSubida.records);
    else if (provisionalAhora.current) setRecords([]);
    setProvisional(false);
    cargar();
  }, [ultimaSubida, cargar]);

  // Tras editar una sesión (13-4c), al volver a la lista: la fecha, el volumen o los récords pueden
  // haber cambiado.
  useFocusEffect(
    useCallback(() => {
      if (tocaRecargar('lista')) cargar();
    }, [cargar])
  );

  const cargarMas = async () => {
    setErrorMas('');
    setCargandoMas(true);
    try {
      const datos = await pedirPagina(cursor);
      if (!datos) return;
      // Al final: son más antiguas que las que ya se ven.
      setSesiones((actuales) => [...actuales, ...datos.sessions]);
      setCursor(datos.siguienteCursor);
    } catch (e) {
      setErrorMas(e.message || 'No se han podido cargar más sesiones.');
    } finally {
      setCargandoMas(false);
    }
  };

  const cabecera = (
    <View style={estilos.encabezado}>
      {records.length > 0 ? <AvisoRecords records={records} provisional={provisional} onCerrar={() => setRecords([])} /> : null}
      {/* Se ven también sin sesiones: se puede planificar antes de haber entrenado. El mes va
          primero y Próximos debajo (decisión de David, 2026-12-09; en la web, al revés). */}
      <Calendario version={version} onCambio={() => setVersion((v) => v + 1)} onEmpezar={empezar} pedido={pedido} />
      <Proximos version={version} onEmpezar={empezar} onAbrir={abrirDia} />
      <PorSubir />
      {sesiones?.length ? <Text style={estilos.seccion} accessibilityRole="header">Hechos</Text> : null}
    </View>
  );

  const pie =
    sesiones?.length ? (
      <View style={estilos.pie}>
        {errorMas ? <Text style={estilos.error} accessibilityRole="alert">{errorMas}</Text> : null}
        {cursor ? <Boton variante="outline" texto={cargandoMas ? 'Cargando...' : 'Cargar más'} onPress={cargarMas} desactivado={cargandoMas} /> : null}
      </View>
    ) : null;

  // La cabecera de la app (CabeceraApp): a la izquierda, Importar de Strong (se abre la web).
  return (
    <PantallaPestana
      ruta="/historial"
      izquierda={<BotonIcono icono="importar" etiqueta="Importar de Strong (se abre la web)" onPress={() => Linking.openURL(`${URL_WEB}/history/importar`)} />}
    >
      {({ arriba, alDesplazar }) =>
        error ? (
          <View style={[estilos.errorCaja, { paddingTop: arriba }]}>
            <Cabecera titulo="Calendario" />
            <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
            <Boton variante="outline" texto="Reintentar" onPress={cargar} />
          </View>
        ) : sesiones === null ? (
          // Mientras llegan las sesiones: cuatro tarjetas con la forma de las de verdad, como en la web.
          <ZonaCarga etiqueta="Cargando el historial" estilo={[estilos.lista, { paddingTop: arriba }]}>
            <Cabecera titulo="Calendario" />
            {[40, 34, 46, 38].map((ancho) => (
              <View key={ancho} style={estilos.tarjeta}>
                <View style={estilos.texto}>
                  <Esqueleto ancho={`${ancho}%`} alto={16} />
                  <Esqueleto ancho="60%" alto={12} />
                </View>
                <Esqueleto ancho={64} />
                <ContornoCristal radio={tokens.radio.lg} />
              </View>
            ))}
          </ZonaCarga>
        ) : (
          <FlatList
            data={sesiones}
            keyExtractor={(s) => s._id}
            contentContainerStyle={[estilos.lista, { paddingTop: arriba, paddingBottom: hueco }]}
            onScroll={alDesplazar}
            scrollEventThrottle={16}
            ListHeaderComponent={
              <>
                <Cabecera titulo="Calendario" />
                {cabecera}
              </>
            }
            ListFooterComponent={pie}
            ListEmptyComponent={
              <View style={estilos.vacio}>
                <Text style={estilos.vacioTexto}>Aún no has terminado ninguna sesión.</Text>
                <Text style={estilos.vacioPista}>Empieza una desde la sección de Entrenamiento.</Text>
              </View>
            }
            renderItem={({ item }) => <TarjetaSesion sesion={item} />}
          />
        )
      }
    </PantallaPestana>
  );
}

// Una sesión: nombre (con la marca de récord y el icono de notas), fecha y hora; a la derecha la
// duración y el peso total en píldoras verdes; y, si batió récords, en qué ejercicios.
function TarjetaSesion({ sesion }) {
  const records = recordsDeSesion(sesion);
  const kg = `${pesoTotal(sesion).toLocaleString('es-ES')} kg`;
  return (
    <Pressable
      onPress={() => router.push(`/historial/${sesion._id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${sesion.nombre}, ${formatFechaSesion(sesion.fecha)}, ${formatDuracion(sesion.duracionSegundos)}, ${kg}${records.length ? ', con récord' : ''}${sesion.notas ? ', con notas' : ''}`}
      style={({ pressed }) => [estilos.tarjeta, estilos.columna, pressed && estilos.pulsada]}
    >
      <View style={estilos.fila}>
        <View style={estilos.texto}>
          <View style={estilos.titulo}>
            <Text style={estilos.nombre} numberOfLines={1}>{sesion.nombre}</Text>
            {records.length > 0 ? <MarcaPR /> : null}
            {sesion.notas ? <Icono nombre="nota" tam={14} /> : null}
          </View>
          <Text style={estilos.fecha}>{formatFechaSesion(sesion.fecha)}</Text>
        </View>
        <View style={estilos.cifras}>
          <Text style={estilos.cifra}>{formatDuracion(sesion.duracionSegundos)}</Text>
          <Text style={estilos.cifra}>{kg}</Text>
        </View>
        <Icono nombre="adelante" tam={20} />
      </View>
      {records.length > 0 ? (
        <Text style={estilos.records} numberOfLines={1}>
          {records.length === 1 ? 'Récord en ' : 'Récords en '}
          {listarNombres(records.map((r) => r.nombre))}
        </Text>
      ) : null}
      <ContornoCristal radio={tokens.radio.lg} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  encabezado: { gap: MAQUETA.secciones },
  lista: { paddingHorizontal: MAQUETA.margen, gap: MAQUETA.tarjetas },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    padding: tokens.espacio.md,
    borderRadius: tokens.radio.lg,
    ...estiloCristal(),
  },
  columna: { flexDirection: 'column', alignItems: 'stretch', gap: tokens.espacio.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md },
  pulsada: { backgroundColor: tokens.color.surface2 },
  texto: { flex: 1, minWidth: 0, gap: tokens.espacio.xs },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minWidth: 0 },
  nombre: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.base, color: tokens.color.text },
  fecha: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  cifras: { flexDirection: 'row', gap: tokens.espacio.sm, flexShrink: 0 },
  // Las píldoras de la web: verde sobre accent-soft con borde verde al 20 %. El borde más cercano del
  // sistema es accent-medium (22 %).
  cifra: {
    ...fuente(),
    fontVariant: ['tabular-nums'],
    paddingVertical: tokens.espacio.xs,
    paddingHorizontal: tokens.espacio.sm,
    backgroundColor: tokens.color.accentSoft,
    borderWidth: 1,
    borderColor: tokens.color.accentMedium,
    borderRadius: tokens.radio.pill,
    overflow: 'hidden',
    fontSize: tokens.letra.sm,
    color: tokens.color.accent,
  },
  records: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.accent },
  vacio: { alignItems: 'center', gap: tokens.espacio.sm, padding: tokens.espacio['2xl'] },
  vacioTexto: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text, textAlign: 'center' },
  vacioPista: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted, textAlign: 'center' },
  seccion: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.text },
  pie: { alignItems: 'center', gap: tokens.espacio.sm, marginTop: tokens.espacio.lg },
  errorCaja: { padding: tokens.espacio.md, gap: tokens.espacio.md, alignItems: 'flex-start' },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
