import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { semanasQueCaben, textosRacha } from '@compartido/actividad.js';
import LlamaRacha from '@/componentes/LlamaRacha.jsx';
import { tokens, fuente } from '@/tema/index.js';
import MarcoWidget from '../MarcoWidget.jsx';
import Cargando from '../Cargando.jsx';
import { MEDIDAS } from '../medidas.js';
import { e } from '../estilos.js';

// Racha (P y M), como WidgetRacha en la web y con sus textos (compartido/actividad.js):
//   - P: la llama con la cifra y el pie, hasta dos líneas.
//   - M: "3 semanas seguidas" en la cifra, el aviso (en riesgo, rota) en la cabecera y la fila de
//     semanas debajo, a 20 px: círculos de 12 px, los que caben con al menos 8 px de hueco, de la
//     más reciente hacia atrás, repartidos a todo el ancho; la actual con un anillo.
export default function WidgetRacha({ tamano, actividad, error, atenuado }) {
  const [ancho, setAncho] = useState(0);
  const textos = actividad ? textosRacha(actividad.racha, tamano) : null;
  const todas = actividad?.semanas ?? [];
  const visibles = todas.slice(todas.length - semanasQueCaben(ancho, todas.length));
  const rota = actividad?.racha.estado === 'rota';

  let cuerpo;
  if (error) cuerpo = <Text style={e.error}>No se ha podido cargar.</Text>;
  else if (!actividad) cuerpo = <Cargando que="la racha" alto={58} />;
  else {
    cuerpo = (
      <View accessible accessibilityLabel={textos.accesible}>
        <View style={e.cifra}>
          {/* La llama dibuja con margen a la izquierda: se compensa para que empiece en el borde. */}
          <LlamaRacha estado={actividad.racha.estado} tamano={MEDIDAS.cifra} estilo={{ marginLeft: -MEDIDAS.cifra * 0.25 }} />
          {textos.cifra ? (
            <Text style={e.textoCifra}>
              {textos.cifra}
              {textos.unidad ? <Text style={e.unidad}> {textos.unidad}</Text> : null}
            </Text>
          ) : (
            <Text style={estilos.sinRacha}>Sin racha</Text>
          )}
        </View>
        {tamano === 'M' ? (
          <View style={estilos.semanas} onLayout={(ev) => setAncho(ev.nativeEvent.layout.width - tokens.espacio.xs)}>
            {visibles.map((s, i) => {
              const actual = i === visibles.length - 1;
              return (
                <View key={s.inicio} style={[estilos.anillo, actual && { borderColor: rota ? tokens.color.borderStrong : tokens.color.accent }]}>
                  <View style={[estilos.circulo, s.sesiones > 0 && estilos.lleno]} />
                </View>
              );
            })}
          </View>
        ) : null}
        {textos.pie ? <Text style={e.pie} numberOfLines={2}>{textos.pie}</Text> : null}
      </View>
    );
  }
  return (
    <MarcoWidget etiqueta={textos?.etiqueta ?? 'Racha'} dato={textos?.dato} etiquetaAccesible="Racha" atenuado={atenuado}>
      {cuerpo}
    </MarcoWidget>
  );
}

const estilos = StyleSheet.create({
  sinRacha: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  // 4 px a la derecha para el anillo de la semana actual (que así no pisa el margen).
  semanas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 12, marginTop: 20, paddingRight: tokens.espacio.xs },
  // El anillo: 2 px de separación (surface-1) y 1,5 px verde, como el box-shadow de la web.
  anillo: { width: 19, height: 19, margin: -3.5, alignItems: 'center', justifyContent: 'center', borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: 'transparent' },
  circulo: { width: 12, height: 12, borderRadius: tokens.radio.pill, borderWidth: 1.5, borderColor: tokens.color.borderStrong },
  lleno: { backgroundColor: tokens.color.chartGain, borderColor: tokens.color.chartGain },
});
