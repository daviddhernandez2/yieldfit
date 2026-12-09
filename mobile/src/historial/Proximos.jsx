import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { claveDia } from '@compartido/calendario.js';
import { diaCorto } from '@compartido/planificador.js';
import { contar } from '@compartido/sesionActiva.js';
import Boton from '@/componentes/Boton.jsx';
import Esqueleto, { ZonaCarga } from '@/componentes/Esqueleto.jsx';
import { ContornoCristal, estiloCristal } from '@/componentes/Cristal.jsx';
import Play from '@/historial/Play.jsx';
import { cargarProximos } from '@/api/planificados.js';
import { tokens, fuente, fuenteMono } from '@/tema/index.js';

// Cuántos se enseñan.
const CUANTOS = 4;

// Lo próximo planificado (bloque 8c), encima del calendario, como Próximos en la web (móvil): una
// tarjeta por plan con el día, la rutina y sus ejercicios. El de hoy lleva Empezar; tocar cualquiera
// abre su día en el calendario. Lo ya hecho hoy no sale (compartido/planificador.js → proximos).
// Props: version (cambia cuando cambian los planes o las sesiones), onEmpezar(plan), onAbrir(dia).
export default function Proximos({ version = 0, onEmpezar, onAbrir }) {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const hoy = claveDia(new Date());

  useEffect(() => {
    let montado = true;
    cargarProximos(CUANTOS)
      .then(({ lista: siguientes }) => {
        if (!montado) return;
        setLista(siguientes);
        setError('');
      })
      .catch(() => montado && setError('No se han podido cargar los próximos entrenamientos.'));
    return () => {
      montado = false;
    };
  }, [hoy, version]);

  return (
    <View style={estilos.proximos}>
      <Text style={estilos.titulo} accessibilityRole="header">Próximos</Text>
      {error ? <Text style={estilos.error}>{error}</Text> : null}
      {!error && lista === null ? (
        <ZonaCarga etiqueta="Cargando lo planificado" estilo={estilos.lista}>
          {[0, 1].map((i) => (
            <View key={i} style={estilos.fila}>
              <Esqueleto ancho={36} alto={36} />
              <Esqueleto ancho="50%" alto={16} />
              <ContornoCristal radio={tokens.radio.lg} />
            </View>
          ))}
        </ZonaCarga>
      ) : null}
      {lista?.length === 0 ? <Text style={estilos.vacio}>Nada planificado. Toca un día del calendario para planificarlo.</Text> : null}
      {lista?.length > 0 ? (
        <View style={estilos.lista}>
          {lista.map((plan) => {
            const { semana, numero } = diaCorto(plan.fecha);
            const esHoy = plan.fecha === hoy;
            return (
              <View key={plan._id} style={estilos.fila}>
                {/* Hoy, con el borde verde tenue de lo activo (como en las demás tarjetas de la app). */}
                <ContornoCristal radio={tokens.radio.lg} activo={esHoy} />
                <Pressable
                  onPress={() => onAbrir(plan.fecha)}
                  accessibilityRole="button"
                  accessibilityLabel={`${esHoy ? 'Hoy' : `${semana} ${numero}`}: ${plan.nombre}, ${contar(plan.numEjercicios, 'ejercicio', 'ejercicios')}`}
                  style={estilos.abrir}
                >
                  <View style={estilos.fecha}>
                    <Text style={[estilos.semana, esHoy && estilos.verde]}>{esHoy ? 'Hoy' : semana}</Text>
                    <Text style={estilos.numero}>{numero}</Text>
                  </View>
                  <View style={estilos.texto}>
                    <Text style={estilos.nombre} numberOfLines={1}>{plan.nombre}</Text>
                    <Text style={estilos.dato}>{contar(plan.numEjercicios, 'ejercicio', 'ejercicios')}</Text>
                  </View>
                </Pressable>
                {esHoy ? (
                  <Boton tam="sm" texto="Empezar" etiqueta={`Empezar ${plan.nombre}`} onPress={() => onEmpezar(plan)} delante={(color) => <Play color={color} />} />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  proximos: { gap: tokens.espacio.sm },
  titulo: { ...fuente(tokens.peso.bold), fontSize: tokens.letra.lg, color: tokens.color.text },
  lista: { gap: tokens.espacio.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    paddingVertical: tokens.espacio.sm,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.lg,
    ...estiloCristal(),
  },
  abrir: { flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.md },
  fecha: { width: 36, alignItems: 'center' },
  semana: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.xs, color: tokens.color.textMuted },
  verde: { color: tokens.color.accent },
  numero: { ...fuenteMono, fontSize: tokens.letra.lg, color: tokens.color.text },
  texto: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { ...fuente(tokens.peso.medium), fontSize: tokens.letra.base, color: tokens.color.text },
  dato: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  vacio: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.textMuted },
  error: { ...fuente(), fontSize: tokens.letra.sm, color: tokens.color.error },
});
