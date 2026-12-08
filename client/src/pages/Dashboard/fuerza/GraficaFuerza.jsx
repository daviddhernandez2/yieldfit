import { useId, useMemo } from 'react';
import { ComposedChart, Area, Line, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { textoFechaCorta } from '@compartido/fuerza.js';
import styles from '@/pages/Dashboard/fuerza/SeccionFuerza.module.css';

// Gráfica de series temporales de la sección Fuerza (bloque 13e, tarjeta Fuerza del design system):
// el 1RM con su tendencia y el récord, el esfuerzo, la fuerza relativa, el 1RM junto al RPE en base
// 100 y la comparación de ejercicios. Todas son la misma forma ({ puntos: [{ fecha, valor }] },
// compartido/fuerza.js → serieTemporal) y por eso las pinta el mismo componente.
//
// El eje X es el TIEMPO (no una lista de sesiones): cada serie trae sus propias fechas y en Comparar
// dos ejercicios no tienen por qué coincidir en los días. Debajo, solo la primera y la última fecha,
// como en el diseño.
//
// Props:
//   - series: [{ id, nombre, puntos, color, discontinua, conPuntos, area }]. La primera es la
//     principal (la del área y los puntos).
//   - referencias: [{ valor, texto, posicion }] → líneas horizontales discontinuas (el récord, el 100).
//     posicion es la del texto en Recharts (por defecto 'insideTopRight'); el del récord va a la
//     izquierda porque la línea suele acabar justo en él, a la derecha, y lo taparía.
//   - alto: en px.
//   - dominio: [min, max] fijo (el RPE va de 6 a 10); sin él, el de los datos con margen.
//   - formatoValor: (valor, serie) → texto del tooltip.
export default function GraficaFuerza({ series, referencias = [], alto = 120, dominio, formatoValor = (v) => v }) {
  const idDegradado = `fuerza-${useId().replace(/:/g, '')}`;

  const datos = useMemo(
    () => series.map((s) => ({ ...s, puntos: s.puntos.map((p) => ({ t: new Date(p.fecha).getTime(), valor: p.valor })) })),
    [series],
  );
  const todos = datos.flatMap((s) => s.puntos);
  if (todos.length === 0) return null;

  // El margen de abajo es mayor que el de arriba: la línea queda en la parte alta, como en el diseño,
  // y una semana de descarga no toca el borde.
  const valores = [...todos.map((p) => p.valor), ...referencias.map((r) => r.valor)];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const amplitud = max - min || 1;
  const yDominio = dominio ?? [min - amplitud * 0.4, max + amplitud * 0.25];
  const t0 = Math.min(...todos.map((p) => p.t));
  const t1 = Math.max(...todos.map((p) => p.t));

  return (
    <div>
      <div style={{ height: alto }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
            <defs>
              <linearGradient id={idDegradado} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-gain)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--chart-gain)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="t" type="number" scale="time" domain={[t0, t1]} hide />
            <YAxis type="number" domain={yDominio} hide allowDataOverflow />
            {referencias.map((r) => (
              <ReferenceLine
                key={r.texto}
                y={r.valor}
                stroke="var(--color-border-strong)"
                strokeDasharray="4 4"
                label={{ value: r.texto, position: r.posicion ?? 'insideTopRight', fill: 'var(--color-text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
              />
            ))}
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--color-text)',
                fontSize: 12,
              }}
              labelStyle={{ color: 'var(--color-text-muted)' }}
              labelFormatter={(t) => textoFechaCorta(t)}
              formatter={(valor, _nombre, item) => {
                const serie = datos.find((s) => s.id === item.dataKey || s.nombre === item.name);
                return [formatoValor(valor, serie), serie?.nombre ?? ''];
              }}
            />
            {datos.map((s) =>
              s.area ? (
                <Area
                  key={s.id}
                  data={s.puntos}
                  dataKey="valor"
                  name={s.nombre}
                  type="linear"
                  stroke={s.color}
                  strokeWidth={1.5}
                  fill={`url(#${idDegradado})`}
                  dot={s.conPuntos ? { r: 2, fill: s.color, strokeWidth: 0 } : false}
                  activeDot={{ r: 4, fill: s.color }}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={s.id}
                  data={s.puntos}
                  dataKey="valor"
                  name={s.nombre}
                  type="linear"
                  stroke={s.color}
                  strokeWidth={s.discontinua ? 1 : 1.5}
                  strokeDasharray={s.discontinua ? '4 4' : undefined}
                  dot={s.conPuntos ? { r: 2, fill: s.color, strokeWidth: 0 } : false}
                  activeDot={s.discontinua ? false : { r: 4, fill: s.color }}
                  tooltipType={s.discontinua ? 'none' : undefined}
                  isAnimationActive={false}
                />
              ),
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className={styles.fechas} aria-hidden="true">
        <span>{textoFechaCorta(t0)}</span>
        <span>{textoFechaCorta(t1)}</span>
      </div>
    </div>
  );
}
