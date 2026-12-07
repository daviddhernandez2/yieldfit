import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { requireOptionalNativeModule } from 'expo';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import Logotipo from '@/componentes/Logotipo.jsx';
import PastillaModo from '@/componentes/PastillaModo.jsx';
import { FondoLuz } from '@/componentes/Cristal.jsx';
import ReportarFallo from '@/perfil/ReportarFallo.jsx';
import { tokens, MAQUETA } from '@/tema/index.js';

// Cabecera de la app (bloque 12c, tarjeta CabeceraApp del design system, aprobada por David): una
// barra de 56 px fija arriba con el logotipo pequeño (104 px) en el centro y una acción redonda a
// cada lado: a la izquierda, la de la pestaña (editar, importar, "+"); a la derecha, "Reportar un
// fallo" (en la web es un botón flotante; aquí, siempre en el mismo sitio). Junto al logotipo, la
// pastilla del modo, Lite o Pro (13b), que lleva al Perfil. El título de la página sigue debajo,
// dentro del contenido.
//
// Va por encima del contenido: arriba del todo, sin fondo; cuando el contenido pasa por debajo, el
// cristal de la barra de pestañas (desenfoque y color-bg-glass) y una línea abajo.
//
// Uso, con PantallaPestana (abajo): la pantalla pinta su contenido con `arriba` de margen superior
// y avisa del desplazamiento con `alDesplazar` (onScroll de su lista).
const ALTO = 56;
const CON_DESENFOQUE = requireOptionalNativeModule('ExpoBlur') !== null;

function CabeceraApp({ izquierda, derecha, ruta, desplazado }) {
  const { top } = useSafeAreaInsets();
  const [reportando, setReportando] = useState(false);
  return (
    <View style={[estilos.cabecera, { paddingTop: top, height: top + ALTO }]}>
      {desplazado ? (
        <>
          {CON_DESENFOQUE ? <BlurView intensity={40} style={StyleSheet.absoluteFill} /> : null}
          <View style={[StyleSheet.absoluteFill, estilos.cristal]} />
        </>
      ) : null}
      <View style={estilos.fila}>
        <View style={estilos.lado}>{izquierda ?? null}</View>
        {/* box-none: el centro deja pasar los toques a los lados, salvo los de la pastilla. */}
        <View style={estilos.centro} pointerEvents="box-none">
          <View pointerEvents="none"><Logotipo ancho={104} /></View>
          <PastillaModo />
        </View>
        <View style={[estilos.lado, estilos.derecha]}>
          {derecha ?? <BotonIcono icono="reportar" etiqueta="Reportar un fallo" onPress={() => setReportando(true)} />}
        </View>
      </View>
      {reportando ? <ReportarFallo ruta={ruta} onCerrar={() => setReportando(false)} /> : null}
    </View>
  );
}

// Una pestaña con la cabecera encima. children({ arriba, alDesplazar }): `arriba` es lo que el
// contenido tiene que dejar libre arriba (la zona del reloj y la barra); `alDesplazar`, para el
// onScroll de su lista (con scrollEventThrottle 16).
export default function PantallaPestana({ izquierda, derecha, ruta, children }) {
  const { top } = useSafeAreaInsets();
  const [desplazado, setDesplazado] = useState(false);
  const alDesplazar = useCallback((e) => {
    const ahora = e.nativeEvent.contentOffset.y > 1;
    setDesplazado((antes) => (antes === ahora ? antes : ahora));
  }, []);
  return (
    <View style={estilos.pantalla}>
      {/* El fondo de luz detrás del cristal (paso 10): quieto, el contenido pasa por encima. */}
      <FondoLuz />
      {children({ arriba: top + ALTO, alDesplazar })}
      <CabeceraApp izquierda={izquierda} derecha={derecha} ruta={ruta} desplazado={desplazado} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tokens.color.bg },
  cabecera: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  cristal: { backgroundColor: tokens.color.bgGlass, borderBottomWidth: 1, borderBottomColor: tokens.color.border },
  fila: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: MAQUETA.margen },
  // Los lados, del mismo ancho, para que el logotipo quede en el centro aunque falte un botón.
  lado: { minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  derecha: { justifyContent: 'flex-end' },
  centro: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: tokens.espacio.sm },
});
