import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Icono from '@/componentes/Icono.jsx';
import { tokens, fuente } from '@/tema/index.js';

// Menú pequeño para elegir una opción de una lista corta (bloque 12c): el MenuOpciones de la web. Un
// botón con el valor actual ("Total ▾") que abre debajo la lista (surface-2, borde, radius-md); la
// opción actual lleva una marca. Lo usa el rango de los grupos del Inicio.
//
// En la app la lista va en un Modal transparente, colocada bajo el botón (se mide su sitio en la
// pantalla): así queda por encima de todo y no la corta la tarjeta. Tocar fuera la cierra.
// Props: texto, etiqueta (accesible), opciones [{ valor, texto }], valor, onElegir(valor), alinear
// ("inicio" | "fin": hacia qué lado se abre) y extra (bloque 20, opcional): una última opción tras
// una línea, que es una acción y no un valor ("Personalizado…" abre la hoja de fechas): { texto,
// elegida, onElegir }. Se puede volver a tocar aunque esté elegida. `texto` puede ser un elemento
// (el icono del calendario en un widget pequeño).
export default function MenuOpciones({ texto, etiqueta, opciones, valor, onElegir, alinear = 'inicio', extra = null }) {
  const boton = useRef(null);
  const [sitio, setSitio] = useState(null); // { x, y, ancho, alto } del botón, o null si cerrado

  const abrir = () => boton.current?.measureInWindow((x, y, ancho, alto) => setSitio({ x, y, ancho, alto }));
  const elegir = (v) => {
    setSitio(null);
    if (v !== valor) onElegir(v);
  };

  return (
    <>
      <Pressable
        ref={boton}
        onPress={abrir}
        hitSlop={{ top: 10, bottom: 10 }}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ expanded: Boolean(sitio) }}
        style={({ pressed }) => [estilos.boton, (pressed || sitio) && estilos.botonActivo]}
      >
        {typeof texto === 'string' ? <Text style={[estilos.textoBoton, sitio && estilos.textoActivo]}>{texto}</Text> : texto}
        <Svg width={12} height={12} viewBox="0 0 12 12">
          <Path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke={sitio ? tokens.color.text : tokens.color.textMuted} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      <Modal visible={Boolean(sitio)} transparent animationType="fade" onRequestClose={() => setSitio(null)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSitio(null)} accessibilityLabel="Cerrar el menú" />
        {sitio ? (
          <View
            style={[
              estilos.lista,
              { top: sitio.y + sitio.alto + tokens.espacio.xs },
              alinear === 'fin' ? { right: undefined, left: Math.max(tokens.espacio.md, sitio.x + sitio.ancho - 160) } : { left: sitio.x },
            ]}
          >
            {opciones.map((o) => (
              <Pressable
                key={o.valor}
                onPress={() => elegir(o.valor)}
                accessibilityRole="button"
                accessibilityState={{ selected: o.valor === valor }}
                style={({ pressed }) => [estilos.opcion, pressed && estilos.opcionPulsada]}
              >
                <Text style={[estilos.textoOpcion, o.valor === valor && estilos.textoActual]}>{o.texto}</Text>
                {o.valor === valor ? <Icono nombre="hecho" tam={16} color={tokens.color.accent} /> : null}
              </Pressable>
            ))}
            {extra ? (
              <>
                <View style={estilos.separador} />
                <Pressable
                  onPress={() => {
                    setSitio(null);
                    extra.onElegir();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: Boolean(extra.elegida) }}
                  style={({ pressed }) => [estilos.opcion, pressed && estilos.opcionPulsada]}
                >
                  <Text style={[estilos.textoOpcion, extra.elegida && estilos.textoActual]}>{extra.texto}</Text>
                  {extra.elegida ? <Icono nombre="hecho" tam={16} color={tokens.color.accent} /> : null}
                </Pressable>
              </>
            ) : null}
          </View>
        ) : null}
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 2, paddingHorizontal: tokens.espacio.xs, borderRadius: tokens.radio.xs },
  botonActivo: { backgroundColor: tokens.color.hover },
  textoBoton: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  textoActivo: { color: tokens.color.text },
  lista: {
    position: 'absolute',
    width: 160,
    padding: tokens.espacio.xs,
    backgroundColor: tokens.color.surface2,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.md,
  },
  opcion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.espacio.md, minHeight: 40, paddingHorizontal: tokens.espacio.sm, borderRadius: tokens.radio.sm },
  separador: { height: 1, marginVertical: tokens.espacio.xs, marginHorizontal: tokens.espacio.sm, backgroundColor: tokens.color.border },
  opcionPulsada: { backgroundColor: tokens.color.hover },
  textoOpcion: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.text },
  textoActual: { ...fuente(tokens.peso.medium), color: tokens.color.accent },
});
