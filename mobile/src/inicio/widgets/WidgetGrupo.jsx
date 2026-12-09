import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { PERSONALIZADO, diasDePeriodo, limitesDeRango, textoRango } from '@compartido/periodos.js';
import { filasNecesarias } from '@compartido/reticula.js';
import BotonIcono from '@/componentes/BotonIcono.jsx';
import GraficaProgreso from '@/componentes/GraficaProgreso.jsx';
import MenuOpciones from '@/componentes/MenuOpciones.jsx';
import { api } from '@/api/sesion.js';
import { tokens, fuente } from '@/tema/index.js';
import HojaPeriodo from '../HojaPeriodo.jsx';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import Variacion from '../Variacion.jsx';
import { MEDIDAS } from '../medidas.js';
import { e } from '../estilos.js';

const EJERCICIOS_VISIBLES = 3; // los que caben en un G bajo la gráfica

// Un grupo de progreso (siempre G), como WidgetGrupo en la web:
//   - Cabecera: el nombre del grupo y el lápiz para editarlo (app/grupo.jsx).
//   - El % en grande y, a la derecha, el rango ("Total ▾"), que se cambia sin entrar en el modo
//     edición y se guarda en el servidor (onCambiarRango).
//   - La gráfica (96 px), tres ejercicios en filas de 32 px y "+N ejercicios", que despliega el
//     resto: el widget pide las filas que necesita (onCambiarFilas) y lo de debajo baja.
// Bloque 20: al final del menú, "Personalizado…" abre la hoja de fechas; con él, el botón enseña los
// días ("15 sept – 2 dic"). dias: { desde, hasta } de Personalizado; onCambiarRango(valor, dias).
export default function WidgetGrupo({ grupo, rango, dias, rangos, onCambiarRango, onCambiarFilas, atenuado }) {
  const [progreso, setProgreso] = useState(null);
  const [error, setError] = useState('');
  const [desplegado, setDesplegado] = useState(false);
  const [altoContenido, setAltoContenido] = useState(0);
  const [hoja, setHoja] = useState(false);
  const personalizado = rango === PERSONALIZADO && Boolean(dias?.desde && dias?.hasta);
  const vacio = !grupo.todos && grupo.exerciseIds.length === 0;

  useEffect(() => {
    if (vacio) return undefined;
    let montado = true;
    setError('');
    setProgreso(null);
    (async () => {
      try {
        const { desde, hasta } = limitesDeRango(rango, dias ?? {});
        const consulta = `grupo=${encodeURIComponent(grupo._id)}${desde ? `&desde=${encodeURIComponent(desde)}` : ''}${hasta ? `&hasta=${encodeURIComponent(hasta)}` : ''}`;
        const r = await api.pedir(`/progress?${consulta}`);
        const datos = await r.json().catch(() => null);
        if (!r.ok) throw new Error(datos?.message ?? 'No se ha podido cargar.');
        if (montado) setProgreso(datos.progreso);
      } catch (err) {
        if (montado) setError(err.message || 'No se ha podido cargar.');
      }
    })();
    return () => {
      montado = false;
    };
    // Los días, por su valor: el objeto `dias` es nuevo en cada repintado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rango, dias?.desde, dias?.hasta, grupo._id, vacio]);

  const ejercicios = progreso?.ejercicios ?? [];
  const ocultos = Math.max(0, ejercicios.length - EJERCICIOS_VISIBLES);
  const abierto = desplegado && ocultos > 0;

  // Desplegado: las filas que necesita el contenido entero (más el relleno y la cabecera); plegado,
  // su tamaño G.
  useEffect(() => {
    if (!abierto || !altoContenido) return onCambiarFilas?.(null);
    const total = altoContenido + 2 * MEDIDAS.relleno + MEDIDAS.cabecera + tokens.espacio.md + 2;
    onCambiarFilas?.(Math.max(2, filasNecesarias(total, MEDIDAS.fila, MEDIDAS.hueco)));
    return undefined;
  }, [abierto, altoContenido, onCambiarFilas]);

  const rangoActual = rangos.find((r) => r.valor === rango) ?? rangos.at(-1);
  // "1 año"; "todo el historial" no cabe: "Total". Con Personalizado, los días.
  const texto = personalizado ? textoRango(PERSONALIZADO, dias) : textoRango(rangoActual.valor);
  const enElRango = personalizado ? 'este periodo' : rangoActual.titulo;
  const editar = () => router.push({ pathname: '/grupo', params: { id: grupo._id } });
  const menuRango = (
    <MenuOpciones
      texto={texto}
      etiqueta={`Rango de ${grupo.nombre}: ${personalizado ? texto : rangoActual.titulo}`}
      opciones={rangos.map((r) => ({ valor: r.valor, texto: r.titulo }))}
      valor={personalizado ? PERSONALIZADO : rangoActual.valor}
      onElegir={(valor) => onCambiarRango(valor)}
      alinear="fin"
      extra={{ texto: 'Personalizado…', elegida: personalizado, onElegir: () => setHoja(true) }}
    />
  );

  let cuerpo;
  if (vacio) {
    cuerpo = (
      <Text style={e.mensaje}>
        Sin ejercicios:{' '}
        <Text style={e.enlace} onPress={editar} accessibilityRole="link">edítalo</Text>.
      </Text>
    );
  } else if (error) {
    cuerpo = <Text style={e.error}>{error}</Text>;
  } else if (!progreso) {
    cuerpo = <Cargando que={`el progreso de ${grupo.nombre}`} alto={260} />;
  } else if (progreso.porcentaje === null) {
    cuerpo = (
      <>
        <View style={[e.cifra, estilos.cifraGrupo]}>
          <Text style={e.textoCifra}>—</Text>
          {menuRango}
        </View>
        <Text style={[e.mensaje, e.separado]}>
          {progreso.sesiones === 0 && rangoActual.valor === 'TOTAL' && !personalizado ? 'Aún no hay sesiones.' : `Pocas sesiones en ${enElRango}: cada ejercicio necesita dos.`}
        </Text>
      </>
    );
  } else {
    cuerpo = (
      <View onLayout={(ev) => setAltoContenido(ev.nativeEvent.layout.height)}>
        <View style={[e.cifra, estilos.cifraGrupo]}>
          <Variacion valor={progreso.porcentaje} tamano="grande" />
          {menuRango}
        </View>
        <View style={e.zonaGrafica}>
          <GraficaProgreso serie={progreso.serie} />
        </View>
        <View style={e.separado}>
          {(abierto ? ejercicios : ejercicios.slice(0, EJERCICIOS_VISIBLES)).map((ej, i) => (
            <View key={ej.exerciseId} style={[e.fila, i === 0 && e.primeraFila]}>
              <Text style={e.nombre} numberOfLines={1}>{ej.nombre}</Text>
              <Variacion valor={ej.porcentaje} />
            </View>
          ))}
        </View>
        {ocultos > 0 ? (
          <Pressable onPress={() => setDesplegado((d) => !d)} hitSlop={12} accessibilityRole="button" accessibilityState={{ expanded: abierto }} style={estilos.desplegar}>
            <Text style={estilos.textoDesplegar}>{abierto ? 'Ver menos' : `+${ocultos} ejercicios`}</Text>
            <Svg width={12} height={12} viewBox="0 0 12 12">
              <Path d={abierto ? 'M3 7.5 6 4.5 9 7.5' : 'M3 4.5 6 7.5 9 4.5'} fill="none" stroke={tokens.color.accent} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <MarcoWidget
      etiqueta={grupo.nombre}
      dato={<BotonIcono variante="sinFondo" icono="editar" etiqueta={`Editar el grupo ${grupo.nombre}`} onPress={editar} desactivado={atenuado} />}
      atenuado={atenuado}
    >
      {cuerpo}
      <HojaPeriodo
        visible={hoja}
        inicial={personalizado ? dias : diasDePeriodo(rangoActual.valor)}
        onCerrar={() => setHoja(false)}
        onAplicar={(elegidos) => {
          setHoja(false);
          onCambiarRango(PERSONALIZADO, elegidos);
        }}
      />
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  cifraGrupo: { justifyContent: 'space-between' },
  desplegar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2, height: 20 },
  textoDesplegar: { ...fuente(), fontSize: 13, color: tokens.color.accent },
});
