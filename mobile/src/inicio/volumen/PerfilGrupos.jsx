import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nombrePerfil, repartoPorGrupo } from '@compartido/volumen.js';
import Esqueleto from '@/componentes/Esqueleto.jsx';
import Tarjeta from '@/inicio/TarjetaSeccion.jsx';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Reparto por perfil de resistencia en la app (bloque 13g), como PerfilGrupos.jsx de la web: una barra
// al 100 % de "Todos" y otra por grupo grande; tocar una fila da los % en texto. Los cálculos, de
// compartido/volumen.js (repartoPorGrupo).
// Props: perfiles (los totales de la respuesta), zonas (musculosPorZona), rango, semanas y conPerfil.

// En el orden de la longitud del músculo: verdes de más a menos, constante en gris y sin clasificar
// al final. Nunca rojo: no es una pérdida.
const TONOS = {
  alargado: tokens.color.green400,
  medio: tokens.color.green600,
  acortado: tokens.color.green800,
  constante: tokens.color.chartNeutral,
  sinClasificar: tokens.color.borderStrong,
};
const tono = (perfil) => ({ backgroundColor: TONOS[perfil] ?? tokens.color.chartNeutral });

export default function PerfilGrupos({ perfiles, zonas, rango, semanas, conPerfil }) {
  const [abierto, setAbierto] = useState(null);
  const grupos = perfiles && zonas ? repartoPorGrupo(zonas, perfiles) : null;
  const hayAlgo = grupos?.[0].filas.length > 0;

  return (
    <Tarjeta etiqueta="Reparto por perfil de resistencia" dato={rango ? `${semanas} semanas` : 'La semana'}>
      {!conPerfil ? (
        <Text style={estilos.nota}>Se ve si activas «Perfil de resistencia» en Perfil → Qué datos registrar.</Text>
      ) : !grupos ? (
        <Esqueleto alto={200} />
      ) : !hayAlgo ? (
        <Text style={estilos.nota}>Sin series en este periodo.</Text>
      ) : (
        <>
          <View style={estilos.leyenda} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Object.keys(perfiles).map((p) => (
              <View key={p} style={estilos.elemento}>
                <View style={[estilos.muestra, tono(p)]} />
                <Text style={estilos.textoLeyenda}>{nombrePerfil(p)}</Text>
              </View>
            ))}
          </View>
          <View style={estilos.filas}>
            {grupos.map(({ grupo, filas }, i) => {
              const esAbierto = abierto === grupo;
              const texto = filas.map((f) => `${f.porcentaje} % ${f.nombre.toLowerCase()}`).join(', ');
              return (
                <Fragment key={grupo}>
                  <Pressable
                    onPress={() => setAbierto(esAbierto ? null : grupo)}
                    disabled={!filas.length}
                    accessibilityRole="button"
                    accessibilityLabel={filas.length ? `${grupo}: ${texto}` : `${grupo}: sin series`}
                    accessibilityState={{ expanded: filas.length ? esAbierto : undefined, disabled: !filas.length }}
                    style={({ pressed }) => [estilos.fila, i === 0 && estilos.primera, pressed && estilos.pulsada]}
                  >
                    <Text style={[estilos.grupo, grupo === 'Todos' && estilos.todos, !filas.length && estilos.apagado]} numberOfLines={1}>
                      {grupo}
                    </Text>
                    {filas.length ? (
                      <View style={estilos.apilada}>
                        {filas.map((f) => (
                          <View key={f.perfil} style={[{ width: `${f.porcentaje}%` }, tono(f.perfil)]} />
                        ))}
                      </View>
                    ) : (
                      <Text style={estilos.sinSeries}>—</Text>
                    )}
                  </Pressable>
                  {esAbierto && filas.length ? (
                    <Text style={estilos.detalle}>
                      {filas.map((f, j) => (
                        <Fragment key={f.perfil}>
                          {j > 0 ? ' · ' : ''}
                          {f.nombre} <Text style={estilos.porcentaje}>{f.porcentaje} %</Text>
                        </Fragment>
                      ))}
                    </Text>
                  ) : null}
                </Fragment>
              );
            })}
          </View>
        </>
      )}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  nota: { ...fuente(), marginTop: tokens.espacio.md, fontSize: 13, lineHeight: 19, color: tokens.color.textMuted },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, marginTop: tokens.espacio.md },
  elemento: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muestra: { width: 10, height: 10, borderRadius: 3 },
  textoLeyenda: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  filas: { marginTop: tokens.espacio.sm },
  // Grupo · barra; 72 de nombre, como en la web.
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: tokens.espacio.xs,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border,
    borderRadius: tokens.radio.sm,
  },
  primera: { borderTopWidth: 0 },
  pulsada: { backgroundColor: tokens.color.surface2 },
  grupo: { ...fuente(), width: 72, fontSize: tokens.letra.sm, color: tokens.color.text },
  todos: { ...fuente(tokens.peso.medium) },
  apagado: { color: tokens.color.textMuted },
  apilada: { flex: 1, flexDirection: 'row', gap: 2, height: 12, overflow: 'hidden', borderRadius: tokens.radio.pill },
  sinSeries: { ...fuenteMono, fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  detalle: { ...fuente(), paddingHorizontal: tokens.espacio.xs, paddingBottom: 10, fontSize: tokens.letra.xs, lineHeight: 18, color: tokens.color.textMuted },
  porcentaje: { ...fuenteMono, color: tokens.color.text },
});
