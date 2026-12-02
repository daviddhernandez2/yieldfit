import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { figuraAPintar, trazosDe } from '@compartido/trazosPictograma.js';
import Icono from '@/componentes/Icono.jsx';
import { tokens } from '@/tema/index.js';

// Miniatura (bloque 12a): la de la web (client/src/components/Miniatura, tarjeta Miniatura del
// design system) en React Native. Los trazos salen de compartido/trazosPictograma.js, los mismos
// que en la web: son rutas SVG, que react-native-svg entiende tal cual.
//
// Reglas del design system (las mismas que en la web):
//   - tamaños cerrados: 32, 40, 48 y "ampliada" (280 en el móvil);
//   - radio radius-sm siempre (regla concéntrica: tarjeta radius-lg 24 − relleno 16 = 8);
//   - la figura ocupa el 90 %;
//   - sin figura, el estado vacío: el icono "entrenar" del menú en gris, al 50 %. Nunca un icono
//     encima de una figura.
//
// Diferencia con la web: React Native SVG no tiene paint-order. En la web, discos y rellenos llevan
// un borde del color del fondo pintado POR DEBAJO (paint-order: stroke), que los separa del cuerpo.
// Aquí se consigue igual dibujando primero ese borde (una copia solo con trazo) y encima la forma
// rellena sin trazo.
//
// Props: id (o null → vacía), tam (32, 40, 48 o 'ampliada'), etiqueta (lector de pantalla; sin
// ella es decorativa) y fondo (por defecto surface-2; dentro de un diálogo, surface-1).
// discontinua: borde discontinuo y sin fondo, solo en la opción "Sin icono" del selector de icono
// (ahí significa "nada elegido"), como en la web.
export default function Miniatura({ id, tam = 40, etiqueta, fondo = tokens.color.surface2, discontinua = false }) {
  const { width } = useWindowDimensions();
  const lado = tam === 'ampliada' ? Math.min(280, width - 4 * tokens.espacio.md) : tam;
  // Con los pictogramas apagados (compartido/pictogramas.js), siempre el estado vacío con la pesa.
  const figura = figuraAPintar(id);
  const t = figura ? trazosDe(figura) : null;
  const accesible = t && etiqueta
    ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: etiqueta }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

  return (
    <View style={[estilos.marco, { width: lado, height: lado, backgroundColor: discontinua ? 'transparent' : fondo }, discontinua && estilos.discontinua]} {...accesible}>
      {t ? (
        <Svg width={lado * 0.9} height={lado * 0.9} viewBox="0 0 120 120" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {t.equipo ? <Path d={t.equipo} stroke={tokens.color.pictogramaEquipo} strokeWidth={3} /> : null}
          {t.equipoGrueso ? <Path d={t.equipoGrueso} stroke={tokens.color.pictogramaEquipo} strokeWidth={5} /> : null}
          {t.cables ? <Path d={t.cables} stroke={tokens.color.pictogramaCable} strokeWidth={1.5} /> : null}
          {t.torsoGris ? <Path d={t.torsoGris} stroke={tokens.color.pictogramaCuerpo} strokeWidth={18} /> : null}
          {t.torsoVerde ? <Path d={t.torsoVerde} stroke={tokens.color.accent} strokeWidth={18} /> : null}
          {t.cuerpo ? <Path d={t.cuerpo} stroke={tokens.color.pictogramaCuerpo} strokeWidth={8} /> : null}
          {t.trabaja ? <Path d={t.trabaja} stroke={tokens.color.accent} strokeWidth={8} /> : null}
          {t.relleno ? <Path d={t.relleno} stroke={fondo} strokeWidth={2} /> : null}
          {t.relleno ? <Path d={t.relleno} fill={tokens.color.accent} /> : null}
          {t.discos ? <Path d={t.discos} stroke={fondo} strokeWidth={2} /> : null}
          {t.discos ? <Path d={t.discos} fill={tokens.color.pictogramaEquipo} /> : null}
          <Circle cx={t.cabeza[0]} cy={t.cabeza[1]} r={6.5} fill={tokens.color.pictogramaCuerpo} />
        </Svg>
      ) : (
        <Icono nombre="entrenar" tam={lado / 2} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: tokens.radio.sm },
  discontinua: { borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.borderStrong },
});
