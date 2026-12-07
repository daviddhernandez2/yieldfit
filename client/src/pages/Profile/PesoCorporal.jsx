import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '@/hooks/useAuth.js';
import { listPesos, quitarPeso, registrarPeso } from '@/api/pesoCorporal.js';
import Button from '@/components/Button/Button.jsx';
import Input from '@/components/Input/Input.jsx';
import GrupoBotones from '@/components/GrupoBotones/GrupoBotones.jsx';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog.jsx';
import { formatConSigno, formatKg } from '@compartido/formato.js';
import { LIMITES_PESO, hoyLocal, registroDelDia, registrosDeSemanas, textoDia, ultimosConVariacion } from '@compartido/pesoCorporal.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import styles from '@/pages/Profile/Profile.module.css';

// "13 nov" (y el año si no es el actual). En UTC: el registro es un día, no un instante.
const fechaCorta = (fecha) => {
  const d = new Date(fecha);
  const otroAnio = d.getUTCFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(otroAnio && { year: 'numeric' }) });
};

const POR_PAGINA = 20;

// Tarjeta "Peso corporal" del Perfil (bloque 13b, D4; design system, tarjeta Perfil).
//   - Arriba, el último peso y "Registrar peso", que abre el formulario dentro de la tarjeta.
//   - Pro: gráfica de 12 semanas en gris (subir o bajar de peso no es ganar ni perder) y los
//     últimos 5. Lite: los últimos 3, sin gráfica.
//   - Tocar un registro abre el formulario con ese día para cambiarlo, y desde ahí se puede quitar
//     (en la web, en lugar del menú ⋯ del diseño: no hay icono ⋯ y así no hace falta otro menú).
//   - "Ver todo (N)" despliega el historial completo, de 20 en 20.
// Registrar, cambiar o quitar recalcula en el servidor el 1RM de los ejercicios que suman el peso
// corporal (dominadas, fondos) y la copia User.peso; aquí se actualiza la copia en memoria.
export default function PesoCorporal() {
  const { user, actualizarUsuario } = useAuth();
  const lite = preferenciasEfectivas(user.preferencias).modo === 'lite';
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState('');
  // Formulario abierto: { fecha, kg } (texto, como se escribe), o null.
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

  // Tras guardar o quitar: la lista otra vez (el servidor la ordena) y la copia User.peso.
  const recargar = async () => {
    const r = await listPesos();
    const lista = r.data.registros;
    setRegistros(lista);
    actualizarUsuario({ peso: lista.at(-1)?.kg });
  };

  const abrir = (registro) => {
    setErrorForm('');
    setForm(registro
      ? { fecha: textoDia(registro.fecha), kg: formatKg(registro.kg) }
      : { fecha: hoyLocal(), kg: '' });
  };

  const guardar = async (e) => {
    e.preventDefault();
    const kg = Number(String(form.kg).replace(',', '.'));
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
  const cuantos = lite ? 3 : 5;
  const visibles = todo > 0 ? ultimosConVariacion(registros, todo) : ultimosConVariacion(registros, cuantos);
  const grafica = !lite && registrosDeSemanas(registros, 12);
  const existente = form && registroDelDia(registros, form.fecha);

  return (
    <section className={`${styles.detailsSection} glassCard`} aria-labelledby="titulo-peso">
      <h2 id="titulo-peso" className={styles.detailsTitle}>Peso corporal</h2>

      <div className={styles.pesoCabecera}>
        {ultimo ? (
          <div>
            <span className={styles.pesoCifra}>{formatKg(ultimo.kg)} <small>kg</small></span>
            <span className={styles.ayudaPreferencia}>{fechaCorta(ultimo.fecha)}</span>
          </div>
        ) : (
          <p className={styles.ayudaPreferencia}>Sin registros todavía. Tu peso se usa en los ejercicios que lo suman, como dominadas y fondos.</p>
        )}
        {!form && <Button variant="outline" size="sm" onClick={() => abrir(null)}>Registrar peso</Button>}
      </div>

      {form && (
        <form className={styles.pesoForm} onSubmit={guardar} noValidate>
          <div className={styles.pesoCampos}>
            <Input
              id="peso-kg"
              label="Peso (kg)"
              inputMode="decimal"
              value={form.kg}
              onChange={(e) => setForm((f) => ({ ...f, kg: e.target.value }))}
              autoFocus
              required
            />
            <Input
              id="peso-fecha"
              label="Fecha"
              type="date"
              value={form.fecha}
              max={hoyLocal()}
              onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
              required
            />
          </div>
          {existente && (
            <p className={styles.ayudaPreferencia}>Ya hay un registro ese día ({formatKg(existente.kg)} kg): guardar lo sustituye.</p>
          )}
          {errorForm && <p className={styles.errorPreferencia} role="alert">{errorForm}</p>}
          <div className={styles.pesoAcciones}>
            {existente && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setAQuitar(existente)} disabled={guardando}>Quitar</Button>
            )}
            <GrupoBotones>
              <Button type="button" variant="ghost" size="sm" onClick={() => setForm(null)} disabled={guardando}>Cancelar</Button>
              <Button variant="primary" size="sm" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
            </GrupoBotones>
          </div>
        </form>
      )}

      {grafica && grafica.length > 1 && (
        <div className={styles.pesoGrafica} role="img" aria-label={`Peso de las últimas 12 semanas: de ${formatKg(grafica[0].kg)} a ${formatKg(grafica.at(-1).kg)} kg`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={grafica.map((r) => ({ fecha: fechaCorta(r.fecha), kg: r.kg }))} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <XAxis dataKey="fecha" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} hide />
              <Tooltip
                formatter={(v) => [`${formatKg(v)} kg`, 'Peso']}
                contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--color-border)', borderRadius: 8 }}
              />
              <Line type="monotone" dataKey="kg" stroke="var(--chart-neutral)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {visibles.length > 0 && (
        <ul className={styles.pesoLista}>
          {visibles.map((r) => (
            <li key={r._id}>
              <button type="button" className={styles.pesoFila} onClick={() => abrir(r)} aria-label={`${fechaCorta(r.fecha)}: ${formatKg(r.kg)} kg. Cambiar`}>
                <span>{fechaCorta(r.fecha)}</span>
                <span className={styles.pesoKg}>{formatKg(r.kg)} kg</span>
                <span className={styles.pesoVariacion}>{r.variacion === null ? '' : r.variacion === 0 ? '=' : `${formatConSigno(r.variacion)}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {registros.length > cuantos && (
        todo === 0 ? (
          <Button variant="ghost" size="sm" onClick={() => setTodo(POR_PAGINA)}>Ver todo ({registros.length})</Button>
        ) : (
          <GrupoBotones>
            {todo < registros.length && <Button variant="ghost" size="sm" onClick={() => setTodo((t) => t + POR_PAGINA)}>Ver más</Button>}
            <Button variant="ghost" size="sm" onClick={() => setTodo(0)}>Ver menos</Button>
          </GrupoBotones>
        )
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
