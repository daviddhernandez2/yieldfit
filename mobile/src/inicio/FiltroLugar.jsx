import { StyleSheet, Text } from 'react-native';
import SelectorLugar from '@/lugares/SelectorLugar.jsx';
import { nombreDeLugar } from '@compartido/lugares.js';
import { tokens, fuente } from '@/tema/index.js';

// El filtro por lugar de Volumen y Fuerza (bloque 19, tarjeta Lugar), como
// pages/Dashboard/FiltroLugar.jsx en la web: bajo el periodo, el chip en su forma de filtro. Lo arma
// Inicio (filtroLugar: { lugares, valor, onElegir }, o null con la preferencia apagada) y no se
// pinta sin ningún lugar. Los récords no se filtran: son tuyos en cualquier sitio (el servidor).
export default function FiltroLugar({ filtro }) {
  if (!filtro?.lugares?.length) return null;
  return <SelectorLugar filtro lugares={filtro.lugares} valor={filtro.valor} onElegir={filtro.onElegir} titulo="Filtrar por lugar" />;
}

// El final de la línea del periodo con un lugar elegido: " · solo en Casa", en verde. Va dentro del
// <Text> del periodo (texto anidado).
export function SoloEn({ filtro }) {
  const nombre = nombreDeLugar(filtro?.lugares, filtro?.valor);
  if (!nombre) return null;
  return (
    <Text>
      {' · '}
      <Text style={estilos.soloEn}>solo en {nombre}</Text>
    </Text>
  );
}

const estilos = StyleSheet.create({
  soloEn: { ...fuente(tokens.peso.medium), color: tokens.color.accent },
});
