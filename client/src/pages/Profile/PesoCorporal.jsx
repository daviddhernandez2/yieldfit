import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, ReferenceLine, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '@/hooks/useAuth.js';
import { listPesos, quitarPeso, registrarPeso } from '@/api/pesoCorporal.js';
import Button from '@/components/Button/Button.jsx';
import Input from '@/components/Input/Input.jsx';
import Segmentado from '@/components/Segmentado/Segmentado.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import { formatKg } from '@compartido/formato.js';
import {
  LIMITES_PESO, ayerLocal, diaRelativo, hoyLocal, mesesDeRegistros, pasoPeso, registroDelDia,
  registrosDeSemanas, tendenciaPeso, textoDia, ultimosConVariacion, fechaRegistro, diaSemanaRegistro, cuandoRegistro,
} from '@compartido/pesoCorporal.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import styles from '@/pages/Profile/Profile.module.css';

// Los textos de las fechas ("27 nov", "vie", "Hoy"), en compartido/: los mismos en la app.
const fechaCorta = (fecha) => fechaRegistro(fecha);
const diaSemana = diaSemanaRegistro;
const cuando = (fecha) => cuandoRegistro(fecha);

const POR_PAGINA = 20;
const SEMANAS = 12;
// El peso de partida del registro rápido cuando aún no hay ninguno: solo un punto de partida para
// el − y el +; se puede escribir encima.
const PESO_INICIAL = 70;

// Los días del registro rápido. "Otro día" abre el calendario.
const DIAS = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'ayer', label: 'Ayer' },
  { value: 'otro', label: 'Otro día' },
];

// Flecha de variación de trazo (design system: ↗ sube, ↘ baja, en gris; nunca solo el color). La
// misma que en PanelDia y en la Variacion de los widgets.
const Flecha = ({ sube }) => (
  <svg className={styles.pesoFlecha} viewBox="0 0 12 12" aria-hidden="true">
    <path d={sube ? 'M3 9 9 3M4.5 3H9v4.5' : 'M3 3l6 6M9 4.5V9H4.5'} />
  </svg>
);

// El punto de cada registro: el último, relleno y más grande.
function Punto({ cx, cy, index, total }) {
  if (cx === undefined || cy === undefined) return null;
  const ultimo = index === total - 1;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={ultimo ? 4 : 2}
      fill={ultimo ? 'var(--color-text)' : 'var(--surface-1)'}
      stroke={ultimo ? 'var(--surface-1)' : 'var(--chart-neutral)'}
      strokeWidth={ultimo ? 2 : 1.5}
    />
  );
}

// Gráfica de las últimas 12 semanas (Pro): línea neutra con un punto por registro, dos líneas de
// referencia con el máximo y el mínimo, y los meses debajo. En gris: subir o bajar de peso no es
// ganar ni perder.
function GraficaPeso({ registros }) {
  const idDegradado = useId();
  const datos = registros.map((r, i) => ({ i, kg: r.kg, fecha: fechaCorta(r.fecha) }));
  const max = Math.max(...datos.map((d) => d.kg));
  const min = Math.min(...datos.map((d) => d.kg));
  const meses = mesesDeRegistros(registros);
  const mesDe = new Map(meses.map((m) => [m.indice, m.mes]));
  const etiqueta = (valor) => ({ value: formatKg(valor), position: 'right', fill: 'var(--color-text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' });

  return (
    <div
      className={styles.pesoGrafica}
      role="img"
      aria-label={`Peso de las últimas ${SEMANAS} semanas: de ${formatKg(datos[0].kg)} a ${formatKg(datos.at(-1).kg)} kg`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={datos} margin={{ top: 6, right: 36, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id={idDegradado} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--chart-neutral)" stopOpacity={0.16} />
              <stop offset="1" stopColor="var(--chart-neutral)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="i"
            type="number"
            domain={[0, datos.length - 1]}
            ticks={meses.map((m) => m.indice)}
            tickFormatter={(i) => mesDe.get(i) ?? ''}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            height={18}
          />
          <YAxis domain={[min - 0.2, max + 0.2]} hide />
          <ReferenceLine y={max} stroke="var(--chart-grid)" label={etiqueta(max)} />
          {min !== max && <ReferenceLine y={min} stroke="var(--chart-grid)" label={etiqueta(min)} />}
          <Tooltip
            formatter={(v) => [`${formatKg(v)} kg`, 'Peso']}
            labelFormatter={(i) => datos[i]?.fecha ?? ''}
            contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--color-border)', borderRadius: 8 }}
          />
          <Area
            type="linear"
            dataKey="kg"
            stroke="var(--chart-neutral)"
            strokeWidth={1.5}
            fill={`url(#${idDegradado})`}
            dot={(p) => <Punto key={p.index} {...p} total={datos.length} />}
            activeDot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Tarjeta "Peso corporal" del Perfil (bloque 13b, D4; design system, tarjeta Perfil, v3 del
// 2026-12-07).
//   - La cifra del último peso y, en su línea, la fecha y la tendencia de 12 semanas (en gris).
//   - Pro: gráfica de 12 semanas. Debajo, "Anteriores": sin el último, que ya es la cifra (4 en Pro,
//     2 en Lite).
//   - "Registrar" abre el registro rápido dentro de la tarjeta: el peso entre − y + (de 0,1 en 0,1)
//     que parte del último, y el día (Hoy, Ayer u Otro día). Lo normal es tocar una o dos veces y
//     guardar; la cifra también se puede escribir.
//   - Tocar una fila abre el mismo panel con ese día ("Cambiar el peso del 27 nov") y "Quitar".
//   - "Ver todo" despliega el historial completo, de 20 en 20.
// Registrar, cambiar o quitar recalcula en el servidor el 1RM de los ejercicios que suman el peso
// corporal (dominadas, fondos) y la copia User.peso; aquí se actualiza la copia en memoria.
export default function PesoCorporal() {
  const { user, actualizarUsuario } = useAuth();
  const lite = preferenciasEfectivas(user.preferencias).modo === 'lite';
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState('');
  // Panel abierto, o null. { registro (el que se cambia, o null si es nuevo), dia ('hoy' | 'ayer' |
  // 'otro'), fecha ("AAAA-MM-DD"), kg (texto, como se escribe) }.
  const [form, setForm] = useState(null);
  const [errorForm, setErrorForm] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [aQuitar, setAQuitar] = useState(null);
  const [todo, setTodo] = useState(0); // cuántos del historial completo se ven (0: plegado)

  useEffect(() => {
    listPesos()
      .then((r) => setRegistros(r.data.registros))
      .catch(() => setError('No se ha podido cargar tu peso.'));
  }, []);

  // Desde el widget Peso corporal de Inicio (13e) se llega con #peso-corporal: cuando la tarjeta ya
  // tiene su alto (con los registros cargados), se baja hasta ella. Una sola vez por visita.
  const { hash } = useLocation();
  const tarjeta = useRef(null);
  const bajado = useRef(false);
  useEffect(() => {
    if (hash !== '#peso-corporal' || !registros || bajado.current) return;
    bajado.current = true;
    tarjeta.current?.scrollIntoView({ block: 'start' });
  }, [hash, registros]);

  // Tras guardar o quitar: la lista otra vez (el servidor la ordena) y la copia User.peso.
  const recargar = async () => {
    const r = await listPesos();
    const lista = r.data.registros;
    setRegistros(lista);
    actualizarUsuario({ peso: lista.at(-1)?.kg });
  };

  const abrir = (registro) => {
    setErrorForm('');
    if (registro) {
      setForm({ registro, dia: null, fecha: textoDia(registro.fecha), kg: formatKg(registro.kg) });
    } else {
      setForm({ registro: null, dia: 'hoy', fecha: hoyLocal(), kg: formatKg(registros.at(-1)?.kg ?? PESO_INICIAL) });
    }
  };

  const kgDelTexto = (texto) => Number(String(texto).replace(',', '.'));

  const paso = (direccion) => setForm((f) => {
    const actual = kgDelTexto(f.kg);
    const base = Number.isFinite(actual) ? actual : registros.at(-1)?.kg ?? PESO_INICIAL;
    return { ...f, kg: formatKg(pasoPeso(base, direccion)) };
  });

  const elegirDia = (dia) => setForm((f) => ({
    ...f,
    dia,
    fecha: dia === 'hoy' ? hoyLocal() : dia === 'ayer' ? ayerLocal() : f.fecha,
  }));

  const guardar = async (e) => {
    e.preventDefault();
    const kg = kgDelTexto(form.kg);
    if (!Number.isFinite(kg) || kg < LIMITES_PESO.min || kg > LIMITES_PESO.max) {
      setErrorForm(`Escribe un peso entre ${LIMITES_PESO.min} y ${LIMITES_PESO.max} kg.`);
      return;
    }
    setGuardando(true);
    setErrorForm('');
    try {
      await registrarPeso(form.fecha, kg);
      await recargar();
      setForm(null);
    } catch (err) {
      setErrorForm(err.response?.data?.message || 'No se ha podido guardar.');
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async () => {
    setGuardando(true);
    try {
      await quitarPeso(aQuitar._id);
      await recargar();
      setForm(null);
    } catch (err) {
      setErrorForm(err.response?.data?.message || 'No se ha podido quitar.');
    } finally {
      setGuardando(false);
      setAQuitar(null);
    }
  };

  if (error) {
    return (
      <section className={`${styles.detailsSection} glassCard`}>
        <h2 className={styles.detailsTitle}>Peso corporal</h2>
        <p className={styles.ayudaPreferencia}>{error}</p>
      </section>
    );
  }
  if (!registros) return null;

  const ultimo = registros.at(-1);
  // Cuántos se ven contando la cifra; la lista quita el primero (el último registro).
  const cuantos = lite ? 3 : 5;
  const visibles = ultimosConVariacion(registros, todo > 0 ? todo + 1 : cuantos).slice(1);
  const grafica = !lite && registrosDeSemanas(registros, SEMANAS);
  const tendencia = tendenciaPeso(registros, SEMANAS);
  // Al registrar uno nuevo en un día que ya tiene registro, guardar lo sustituye: se avisa.
  const existente = form && !form.registro && registroDelDia(registros, form.fecha);

  const panel = form && (
    <form className={styles.pesoPanel} onSubmit={guardar} noValidate>
      <h3 className={styles.pesoPanelTitulo}>
        {form.registro ? `Cambiar el peso del ${fechaCorta(form.registro.fecha)}` : 'Registrar peso'}
      </h3>
      <div className={styles.pesoPaso}>
        <button type="button" className={styles.pesoBotonPaso} onClick={() => paso(-1)} aria-label="Restar 0,1 kg">−</button>
        <label className={styles.pesoValor}>
          <span className={styles.oculto}>Peso en kg</span>
          <input
            inputMode="decimal"
            value={form.kg}
            onChange={(e) => setForm((f) => ({ ...f, kg: e.target.value }))}
            onFocus={(e) => e.target.select()}
            aria-describedby={errorForm ? 'peso-error' : undefined}
          />
          <span aria-hidden="true">kg</span>
        </label>
        <button type="button" className={styles.pesoBotonPaso} onClick={() => paso(1)} aria-label="Sumar 0,1 kg">+</button>
      </div>

      {!form.registro && (
        <>
          <Segmentado etiqueta="Día" opciones={DIAS} valor={form.dia} onCambiar={elegirDia} anchoCompleto />
          {form.dia === 'otro' && (
            <Input
              id="peso-fecha"
              label="Fecha"
              type="date"
              value={form.fecha}
              max={hoyLocal()}
              onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
              required
            />
          )}
          {existente && (
            <p className={styles.ayudaPreferencia}>
              Ya tienes un registro {form.dia === 'otro' ? `del ${fechaCorta(existente.fecha)}` : `de ${form.dia === 'hoy' ? 'hoy' : 'ayer'}`} ({formatKg(existente.kg)} kg): guardar lo sustituye.
            </p>
          )}
        </>
      )}
      {errorForm && <p id="peso-error" className={styles.errorPreferencia} role="alert">{errorForm}</p>}

      <div className={styles.pesoPanelPie}>
        {form.registro && (
          <button type="button" className={styles.pesoQuitar} onClick={() => setAQuitar(form.registro)} disabled={guardando}>Quitar</button>
        )}
        <div className={styles.pesoPanelBotones}>
          <GrupoBotones>
            <Button type="button" variant="ghost" size="sm" onClick={() => setForm(null)} disabled={guardando}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
          </GrupoBotones>
        </div>
      </div>
    </form>
  );

  return (
    <section ref={tarjeta} id="peso-corporal" className={`${styles.detailsSection} ${styles.pesoTarjeta} glassCard`} aria-labelledby="titulo-peso">
      <div className={styles.pesoCab}>
        <h2 id="titulo-peso" className={styles.detailsTitle}>Peso corporal</h2>
        {!form && <Button variant="outline" size="sm" onClick={() => abrir(null)}>Registrar</Button>}
      </div>

      {ultimo ? (
        <div className={styles.pesoHero}>
          <span className={styles.pesoCifra}>{formatKg(ultimo.kg)}<small>kg</small></span>
          <span className={styles.pesoLinea}>
            <span>
              {diaRelativo(ultimo.fecha) ? `${diaRelativo(ultimo.fecha)}, ${fechaCorta(ultimo.fecha)}` : fechaCorta(ultimo.fecha)}
            </span>
            {tendencia !== null && (
              <span className={styles.pesoTendencia}>
                {tendencia === 0 ? 'Sin cambios' : (
                  <>
                    <Flecha sube={tendencia > 0} />
                    <span className={styles.oculto}>{tendencia > 0 ? 'Sube ' : 'Baja '}</span>
                    {formatKg(Math.abs(tendencia))} kg
                  </>
                )}
                <span> en {SEMANAS} semanas</span>
              </span>
            )}
          </span>
        </div>
      ) : (
        <p className={styles.ayudaPreferencia}>Sin registros todavía. Tu peso se usa en los ejercicios que lo suman, como dominadas y fondos.</p>
      )}

      {panel}

      {grafica && grafica.length > 1 && <GraficaPeso registros={grafica} />}

      {visibles.length > 0 && <h3 className={styles.pesoAnteriores}>Anteriores</h3>}
      {visibles.length > 0 && (
        <ul className={styles.pesoLista}>
          {visibles.map((r) => {
            const editando = form?.registro?._id === r._id;
            return (
              <li key={r._id}>
                <button
                  type="button"
                  className={`${styles.pesoFila} ${editando ? styles.pesoFilaEditando : ''}`}
                  onClick={() => abrir(r)}
                  aria-label={`${cuando(r.fecha)}: ${formatKg(r.kg)} kg. Cambiar`}
                >
                  <span><b className={styles.pesoFecha}>{cuando(r.fecha)}</b><small className={styles.pesoDiaSemana}>{diaSemana(r.fecha)}</small></span>
                  <span className={styles.pesoKg}>{formatKg(r.kg)}<small>kg</small></span>
                  <span className={styles.pesoVariacion}>
                    {r.variacion === null ? '' : r.variacion === 0 ? '=' : (
                      <>
                        <Flecha sube={r.variacion > 0} />
                        <span className={styles.oculto}>{r.variacion > 0 ? 'sube ' : 'baja '}</span>
                        {formatKg(Math.abs(r.variacion))}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
          {registros.length > cuantos && todo === 0 && (
            <li>
              <button type="button" className={styles.pesoVerTodo} onClick={() => setTodo(POR_PAGINA)}>
                Ver todo · {registros.length} registros <span aria-hidden="true">›</span>
              </button>
            </li>
          )}
          {todo > 0 && (
            <li className={styles.pesoMasMenos}>
              {todo < registros.length - 1 && (
                <button type="button" className={styles.pesoVerTodo} onClick={() => setTodo((t) => t + POR_PAGINA)}>Ver más</button>
              )}
              <button type="button" className={styles.pesoVerTodo} onClick={() => setTodo(0)}>Ver menos</button>
            </li>
          )}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(aQuitar)}
        title={aQuitar ? `¿Quitar el peso del ${fechaCorta(aQuitar.fecha)}?` : ''}
        message="Se recalcula el 1RM de los ejercicios que suman tu peso corporal, como dominadas y fondos."
        confirmLabel={guardando ? 'Quitando…' : 'Quitar'}
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={quitar}
        onCancel={() => setAQuitar(null)}
      />
    </section>
  );
}
