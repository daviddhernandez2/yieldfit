import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { formatDuracion, formatKg } from '@compartido/formato.js';
import { formatFechaSesion, pesoTotal, totalSeries } from '@compartido/historial.js';
import { seMuestra, valorEsfuerzo } from '@compartido/esfuerzo.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { esCalentamiento } from '@compartido/series.js';
import { numerosDeSerie, ordenarPorTipo } from '@compartido/sesionActiva.js';
import { elegirPictograma } from '@compartido/trazosPictograma.js';
import BotonEliminar from '@/componentes/BotonEliminar.jsx';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Icono from '@/componentes/Icono.jsx';
import { useLugares } from '@/lugares/lugares.js';
import { nombreDeLugar } from '@compartido/lugares.js';
import Boton from '@/componentes/Boton.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import MarcaPR from '@/componentes/MarcaPR.jsx';
import Miniatura from '@/componentes/Miniatura.jsx';
import { preguntar } from '@/componentes/Dialogo.jsx';
import { useHuecoBarra } from '@/componentes/BarraPestanas.jsx';
import { api } from '@/api/sesion.js';
import { useUsuario } from '@/datos/usuario.js';
import { actualizarWidget } from '@/widget/index.js';
import { tocaRecargar } from '@/sesion/edicion.js';
import { tokens, MAQUETA, fuente, fuenteMono } from '@/tema/index.js';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';

// Detalle de una sesión pasada (bloque 12c, paso 2): la página SessionDetail de la web. Se puede
// borrar y, desde el 13-4c, editar (el lápiz de la cabecera abre app/editar-sesion.jsx). Los ejercicios llevan los datos de cuando se hizo (snapshots: nombre, pictograma,
// grupo), así que si luego se renombra o se borra el ejercicio, aquí se ve lo que hiciste ese día.
//   - Arriba: volver, nombre y fecha; debajo, duración, peso total y series.
//   - Las notas, si las hay. Cada ejercicio con su Miniatura, la marca de récord y el 1RM que batió.
//   - Series en tabla, con la columna de esfuerzo si alguna lo tiene y Perfil no dice "no mostrar".
//   - Al final, "Eliminar sesión" (DeleteButton) con su ConfirmDialog. Tras borrarla, el widget se
//     pone al día y se vuelve a la lista, que se pide de nuevo.
export default function DetalleSesion() {
  const { id } = useLocalSearchParams();
  const usuario = useUsuario();
  // Con las preferencias efectivas: en Lite, el esfuerzo es siempre "no" (FIJAS_EN_LITE).
  const modoEsfuerzo = preferenciasEfectivas(usuario?.preferencias).esfuerzo;
  // En Lite el calentamiento no se ve (13c-bis); sigue guardado y cuenta en el total de series.
  const conCalentamiento = preferenciasEfectivas(usuario?.preferencias).tipoSerie;
  const hueco = useHuecoBarra();
  const [sesion, setSesion] = useState(null);
  const [error, setError] = useState('');
  const [borrando, setBorrando] = useState(false);
  // El lugar (bloque 19), en la línea de la fecha. La sesión guarda solo el id: el nombre sale de la
  // lista de lugares, que solo se pide con la preferencia encendida y si la sesión tiene uno.
  const conLugar = preferenciasEfectivas(usuario?.preferencias).lugar;
  const { lugares } = useLugares(conLugar && Boolean(sesion?.lugarId));
  const nombreLugar = conLugar ? nombreDeLugar(lugares, sesion?.lugarId) : null;
  const enviando = useRef(false); // un solo borrado aunque se toque dos veces

  const cargar = useCallback(async () => {
    try {
      const r = await api.pedir(`/sessions/${id}`);
      if (r.status === 401) return router.replace('/login');
      const datos = await r.json().catch(() => null);
      if (!r.ok) throw new Error(datos?.message ?? 'No se pudo cargar la sesión.');
      setError('');
      setSesion(datos.session);
    } catch (e) {
      setError(e.message || 'No se pudo cargar la sesión.');
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Al volver de editarla y guardar (13-4c): se pide otra vez (1RM, récords y peso corporal los ha
  // rehecho el servidor).
  useFocusEffect(
    useCallback(() => {
      if (tocaRecargar('detalle')) cargar();
    }, [cargar])
  );

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/historial'));

  const eliminar = async () => {
    const fecha = formatFechaSesion(sesion.fecha, { mesLargo: true });
    const ok = await preguntar({
      titulo: '¿Eliminar esta sesión?',
      mensaje: `"${sesion.nombre}" del ${fecha} se eliminará permanentemente.`,
      botones: [
        { texto: 'Cancelar', variante: 'outline', valor: false },
        { texto: 'Eliminar', variante: 'danger', valor: true },
      ],
    });
    if (!ok || enviando.current) return;
    enviando.current = true;
    setBorrando(true);
    try {
      const r = await api.pedir(`/sessions/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const datos = await r.json().catch(() => null);
        throw new Error(datos?.message ?? 'Error al eliminar la sesión.');
      }
      actualizarWidget(api);
      router.dismissTo({ pathname: '/historial', params: { actualizado: String(Date.now()) } });
    } catch (e) {
      setError(e.message || 'Error al eliminar la sesión.');
      enviando.current = false;
      setBorrando(false);
    }
  };

  // Editar sin red, no (bloque 14, decisión de David): se ve, pero el cambio no va a la bandeja, para
  // que no choque con uno hecho en la web. Sin red lo dice el cliente: la última petición (la de esta
  // misma sesión, servida de la copia) no llegó al servidor.
  const editar = () => {
    if (api.estadoConexion().sinConexion) {
      return preguntar({
        titulo: 'Hace falta conexión',
        mensaje: 'Para editar un entreno ya guardado hace falta conexión: así no choca con un cambio hecho en la web. Puedes verlo, y entrenar, sin ella.',
        botones: [{ texto: 'Entendido', variante: 'outline', valor: true }],
      });
    }
    return router.push({ pathname: '/editar-sesion', params: { id } });
  };

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      {/* Volver delante y, a su lado, el nombre y la fecha (como la web). */}
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al calendario" onPress={volver} />
        <View style={estilos.cabeceraTexto}>
          {sesion ? (
            <>
              <Text style={estilos.titulo} accessibilityRole="header">{sesion.nombre}</Text>
              <View style={estilos.lineaFecha}>
                <Text style={estilos.subtitulo}>{formatFechaSesion(sesion.fecha, { mesLargo: true })}</Text>
                {nombreLugar ? (
                  <View style={estilos.lugar} accessible accessibilityLabel={`Lugar: ${nombreLugar}`}>
                    <Text style={estilos.subtitulo}> · </Text>
                    <Icono nombre="lugar" tam={14} />
                    <Text style={estilos.subtitulo}>{nombreLugar}</Text>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}
        </View>
        {/* Editar (13-4c), a la derecha, como en la web. */}
        {sesion ? <BotonIcono icono="editar" etiqueta="Editar sesión" onPress={editar} /> : null}
      </View>

      {error && !sesion ? (
        <Text style={estilos.error} accessibilityRole="alert">{error}</Text>
      ) : !sesion ? (
        <ZonaCarga etiqueta="Cargando la sesión" estilo={estilos.contenido}>
          <View style={estilos.cifras}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={estilos.cifra}>
                <ContornoCristal radio={tokens.radio.md} />
                <Esqueleto ancho="60%" alto={12} />
                <Esqueleto ancho="70%" alto={20} />
              </View>
            ))}
          </View>
          <Esqueleto forma="bloque" alto={180} />
          <Esqueleto forma="bloque" alto={180} />
        </ZonaCarga>
      ) : (
        <ScrollView contentContainerStyle={[estilos.contenido, { paddingBottom: hueco }]}>
          <View style={estilos.cifras}>
            <Cifra etiqueta="Duración" valor={formatDuracion(sesion.duracionSegundos)} />
            <Cifra etiqueta="Peso total" valor={pesoTotal(sesion).toLocaleString('es-ES')} unidad="kg" />
            <Cifra etiqueta="Series" valor={String(totalSeries(sesion))} />
          </View>

          {sesion.notas ? (
            <View style={estilos.notas}>
              <Text style={estilos.etiqueta} accessibilityRole="header">Notas</Text>
              <Text style={estilos.notasTexto}>{sesion.notas}</Text>
              <ContornoCristal radio={tokens.radio.lg} />
            </View>
          ) : null}

          {sesion.ejercicios.map((ej) => (
            <View key={ej._id} style={estilos.ejercicio}>
              <View style={estilos.ejercicioCabecera}>
                {/* La Miniatura del snapshot; las sesiones anteriores al bloque 10 salen vacías. */}
                <Miniatura id={elegirPictograma({ presetId: ej.presetIdSnapshot, grupoMuscular: ej.grupoMuscularSnapshot })} tam={32} />
                <Text style={estilos.ejercicioNombre}>{ej.nombreSnapshot}</Text>
                {ej.esPR ? <MarcaPR /> : null}
              </View>
              {ej.esPR ? (
                <Text style={estilos.record}>
                  Nuevo récord · 1RM estimado{' '}
                  <Text style={estilos.recordCifra}>
                    {ej.prAnterior != null ? `${formatKg(ej.prAnterior)} → ` : ''}
                    {formatKg(ej.mejor1RM)} kg
                  </Text>
                </Text>
              ) : null}
              <TablaSeries sets={conCalentamiento ? ej.sets : ej.sets.filter((s) => !esCalentamiento(s))} modoEsfuerzo={modoEsfuerzo} />
              <ContornoCristal radio={tokens.radio.lg} />
            </View>
          ))}

          {error ? <Text style={estilos.error} accessibilityRole="alert">{error}</Text> : null}

          {/* La acción destructiva, discreta y al final. */}
          <View style={estilos.eliminar}>
            {borrando ? <Boton variante="ghost" tam="sm" texto="Eliminando..." desactivado /> : <BotonEliminar texto="Eliminar sesión" onPress={eliminar} />}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Cifra({ etiqueta, valor, unidad }) {
  return (
    <View style={estilos.cifra} accessible accessibilityLabel={`${etiqueta}: ${valor}${unidad ? ` ${unidad}` : ''}`}>
      <ContornoCristal radio={tokens.radio.md} />
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Text style={estilos.valor} numberOfLines={1}>
        {valor}
        {unidad ? <Text style={estilos.unidad}> {unidad}</Text> : null}
      </Text>
    </View>
  );
}

// Las series de un ejercicio, con una columna más para el esfuerzo solo si alguna serie lo tiene y
// la preferencia no es "no mostrar"; "—" en las que no lo tienen (como en la web). Calentamientos
// (13c): como en la sesión activa, en su grupo delante, con los rótulos y cada grupo numerado aparte.
function TablaSeries({ sets: guardadas, modoEsfuerzo }) {
  const sets = ordenarPorTipo(guardadas);
  const numeros = numerosDeSerie(sets);
  const conGrupos = sets.some(esCalentamiento);
  const conEsfuerzo = seMuestra(modoEsfuerzo) && sets.some((s) => s.rpe != null);
  return (
    <View style={estilos.tabla}>
      <View style={[estilos.filaTabla, estilos.cabeceraTabla]}>
        <Text style={[estilos.colSerie, estilos.textoCabecera]}>Serie</Text>
        <Text style={[estilos.col, estilos.textoCabecera]}>Peso (kg)</Text>
        <Text style={[estilos.col, estilos.textoCabecera]}>Reps</Text>
        {conEsfuerzo ? <Text style={[estilos.col, estilos.textoCabecera]}>{modoEsfuerzo.toUpperCase()}</Text> : null}
      </View>
      {sets.map((set, i) => (
        <View key={set._id}>
        {conGrupos && i === 0 ? <Text style={estilos.grupoSeries} accessibilityRole="header">Calentamiento</Text> : null}
        {conGrupos && i > 0 && !esCalentamiento(set) && esCalentamiento(sets[i - 1]) ? (
          <Text style={estilos.grupoSeries} accessibilityRole="header">Series</Text>
        ) : null}
        <View style={estilos.filaTabla}>
          <Text style={[estilos.colSerie, estilos.numSerie]}>{numeros[i]}</Text>
          <Text style={[estilos.col, estilos.valorSerie]}>{set.peso}</Text>
          <Text style={[estilos.col, estilos.valorSerie]}>{set.reps}</Text>
          {conEsfuerzo ? (
            set.rpe != null ? (
              <Text style={[estilos.col, estilos.valorSerie]}>{valorEsfuerzo(set.rpe, modoEsfuerzo)}</Text>
            ) : (
              <Text style={[estilos.col, estilos.sinEsfuerzo]} accessibilityLabel="Sin esfuerzo">—</Text>
            )
          ) : null}
        </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.espacio.md, paddingHorizontal: MAQUETA.margen, paddingVertical: tokens.espacio.md },
  cabeceraTexto: { flex: 1, minWidth: 0 },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra['2xl'], letterSpacing: -0.4, color: tokens.color.text },
  subtitulo: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  // La fecha y, detrás, el lugar con su pin (bloque 19); si no cabe, el lugar baja de línea.
  lineaFecha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: tokens.espacio.xs },
  lugar: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  contenido: { paddingHorizontal: MAQUETA.margen, gap: MAQUETA.secciones },
  cifras: { flexDirection: 'row', gap: tokens.espacio.sm },
  cifra: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: tokens.espacio.xs,
    paddingVertical: tokens.espacio.md,
    paddingHorizontal: tokens.espacio.sm,
    borderRadius: tokens.radio.md,
    ...estiloCristal(),
  },
  etiqueta: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  valor: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, fontVariant: ['tabular-nums'], color: tokens.color.accent },
  unidad: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm },
  notas: { gap: tokens.espacio.xs, padding: tokens.espacio.md, borderRadius: tokens.radio.lg, ...estiloCristal() },
  notasTexto: { ...fuente(), fontSize: tokens.letra.base, lineHeight: tokens.letra.base * 1.5, color: tokens.color.text },
  ejercicio: { gap: tokens.espacio.md, padding: tokens.espacio.md, borderRadius: tokens.radio.lg, ...estiloCristal() },
  ejercicioCabecera: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  ejercicioNombre: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.lg, color: tokens.color.text },
  record: { ...fuente(), marginTop: -tokens.espacio.sm, fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  recordCifra: { ...fuenteMono, color: tokens.color.accent },
  tabla: { gap: tokens.espacio.xs },
  filaTabla: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, padding: tokens.espacio.sm },
  cabeceraTabla: { borderBottomWidth: 1, borderBottomColor: tokens.color.border },
  colSerie: { width: 60 },
  col: { flex: 1, minWidth: 0 },
  textoCabecera: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  // "Calentamiento" y "Series" (13c), con el estilo de la cabecera de la tabla.
  grupoSeries: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted, paddingTop: tokens.espacio.sm },
  numSerie: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.textMuted },
  valorSerie: { ...fuente(), fontSize: tokens.letra.base, fontVariant: ['tabular-nums'], color: tokens.color.text },
  sinEsfuerzo: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.textMuted },
  eliminar: { alignItems: 'flex-end' },
  error: { ...fuente(), padding: tokens.espacio.md, fontSize: tokens.letra.sm, color: tokens.color.error },
});
