import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Hoja from '@/componentes/Hoja.jsx';
import Icono from '@/componentes/Icono.jsx';
import CampoLugar from '@/lugares/CampoLugar.jsx';
import { MAX_LUGARES, nombreDeLugar } from '@compartido/lugares.js';
import { tokens, fuente } from '@/tema/index.js';

// El chip del lugar y su hoja (bloque 19, tarjeta Lugar del design system), como
// components/SelectorLugar en la web; en la app la lista es siempre una hoja desde abajo.
//   - En la sesión (en curso o al editarla): tus lugares, "Sin lugar" y "+ Nuevo lugar", que se
//     convierte ahí mismo en un campo: "Añadir" crea el lugar y lo elige. Sin ningún lugar aún, el
//     chip es discontinuo ("Añadir lugar") y la hoja se abre con el campo.
//   - Como filtro (`filtro`) de Volumen y Fuerza: "Todos los lugares" y tus lugares, sin crear ni
//     "Sin lugar". Con uno elegido, el chip se pone verde, como un Chip elegido.
// VoiceOver: el chip se lee "Lugar: Casa. Cambiar"; cada opción es un botón de radio.
// Props: lugares, valor (id o null), onElegir(id | null), onCrear(nombre) → promesa con el lugar
// (no con `filtro`), ultimoId (para "Tu última sesión"), titulo y filtro.
export default function SelectorLugar({ lugares, valor, onElegir, onCrear, ultimoId = null, titulo = '¿Dónde entrenas hoy?', filtro = false }) {
  const [abierto, setAbierto] = useState(false);
  const [alta, setAlta] = useState(false);

  const nombre = nombreDeLugar(lugares, valor);
  const sinNinguno = !filtro && lugares.length === 0;
  const texto = nombre ?? (filtro ? 'Todos los lugares' : sinNinguno ? 'Añadir lugar' : 'Sin lugar');
  // Un id que ya no está en la lista (lugar quitado) cuenta como ninguno.
  const actual = nombre ? valor : null;
  const elegidoFiltro = filtro && Boolean(nombre);
  const vacio = !filtro && !nombre;

  const abrir = () => {
    setAlta(sinNinguno);
    setAbierto(true);
  };
  const cerrar = () => setAbierto(false);
  const elegir = (id) => {
    cerrar();
    if (id !== (valor ?? null)) onElegir(id);
  };
  const crear = async (nombreNuevo) => {
    const lugar = await onCrear(nombreNuevo);
    cerrar();
    onElegir(lugar._id);
  };

  const opciones = filtro
    ? [{ id: null, nombre: 'Todos los lugares' }, ...lugares.map((l) => ({ id: l._id, nombre: l.nombre }))]
    : [...lugares.map((l) => ({ id: l._id, nombre: l.nombre, nota: l._id === ultimoId ? 'Tu última sesión' : null })), { id: null, nombre: 'Sin lugar', sin: true }];
  const colorIconos = elegidoFiltro ? tokens.color.accent : tokens.color.textMuted;

  return (
    <>
      <Pressable
        onPress={abrir}
        accessibilityRole="button"
        accessibilityLabel={`${filtro ? 'Filtrar por lugar' : 'Lugar'}: ${texto}. Cambiar`}
        hitSlop={4}
        style={({ pressed }) => [estilos.chip, vacio && estilos.vacio, elegidoFiltro && estilos.elegido, pressed && estilos.pulsado]}
      >
        <Icono nombre="lugar" tam={16} color={colorIconos} />
        <Text style={[estilos.texto, vacio && estilos.textoVacio, elegidoFiltro && estilos.textoElegido]} numberOfLines={1}>
          {texto}
        </Text>
        {sinNinguno ? null : <Icono nombre="abajo" tam={16} color={colorIconos} />}
      </Pressable>

      <Hoja visible={abierto} titulo={titulo} onCerrar={cerrar}>
        <View accessibilityRole="radiogroup">
          {(sinNinguno ? [] : opciones).map((o, i) => {
            const elegida = o.id === actual;
            return (
              <Pressable
                key={o.id ?? 'ninguno'}
                onPress={() => elegir(o.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: elegida }}
                style={({ pressed }) => [estilos.opcion, i > 0 && estilos.conLinea, pressed && estilos.opcionPulsada]}
              >
                <View style={estilos.nombre}>
                  <Text style={[estilos.textoOpcion, o.sin && estilos.textoApagado]}>{o.nombre}</Text>
                  {o.nota ? <Text style={estilos.nota}>{o.nota}</Text> : null}
                </View>
                {elegida ? <Icono nombre="hecho" tam={20} color={tokens.color.accent} /> : null}
              </Pressable>
            );
          })}
          {filtro ? null : alta ? (
            <View style={sinNinguno ? null : estilos.conLinea}>
              <CampoLugar onGuardar={crear} />
            </View>
          ) : lugares.length < MAX_LUGARES ? (
            <Pressable onPress={() => setAlta(true)} accessibilityRole="button" style={({ pressed }) => [estilos.opcion, estilos.conLinea, pressed && estilos.opcionPulsada]}>
              <Text style={estilos.nuevo}>+ Nuevo lugar</Text>
            </Pressable>
          ) : null}
        </View>
      </Hoja>
    </>
  );
}

const estilos = StyleSheet.create({
  // Como un Chip sin elegir, con el nombre en blanco: 36 de alto (44 de zona táctil con hitSlop).
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: tokens.espacio.xs,
    minHeight: 36,
    paddingLeft: tokens.espacio.sm,
    paddingRight: tokens.espacio.md,
    backgroundColor: tokens.color.bgElevated,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radio.pill,
  },
  vacio: { borderStyle: 'dashed' },
  elegido: { backgroundColor: tokens.color.accentSoft, borderColor: tokens.color.accent },
  pulsado: { transform: [{ scale: 0.98 }] },
  texto: { ...fuente(tokens.peso.medium), flexShrink: 1, fontSize: tokens.letra.sm, color: tokens.color.text },
  textoVacio: { color: tokens.color.textMuted },
  textoElegido: { color: tokens.color.accent },
  // Las opciones: filas de 52 separadas por una línea fina.
  opcion: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md, minHeight: 52 },
  opcionPulsada: { opacity: 0.6 },
  conLinea: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tokens.color.border },
  nombre: { flex: 1, minWidth: 0 },
  textoOpcion: { ...fuente(), fontSize: tokens.letra.base, color: tokens.color.text },
  textoApagado: { color: tokens.color.textMuted },
  nota: { ...fuente(), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  nuevo: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
});
