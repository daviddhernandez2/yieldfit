import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HojaPeriodo from '@/components/HojaPeriodo/HojaPeriodo.jsx';
import Icono from '@/components/Icono/Icono.jsx';
import MenuOpciones from '@/components/MenuOpciones/MenuOpciones.jsx';
import MarcoWidget from '@/pages/Dashboard/widgets/MarcoWidget.jsx';
import Cargando from '@/pages/Dashboard/widgets/Cargando.jsx';
import { formatKg } from '@compartido/formato.js';
import { PERIODOS, PERSONALIZADO, diasDePeriodo, primerDiaDeRango, textoRango } from '@compartido/periodos.js';
import {
  cambioPeso, cuandoRegistro, mediaMovil, mesesDeRegistros, mesesQueCaben, registrosEntre,
} from '@compartido/pesoCorporal.js';
import styles from '@/pages/Dashboard/widgets/Widget.module.css';

// Alto de la gráfica por tamaño (tarjeta Widget): M, el de Frecuencia semanal (68 + meses); G, lo
// que queda de 312 tras cifra, pie, meses y leyenda: 312 − 20 − 16 − 32 − 8 − 18 − 12 − 4 − 12 −
// 12 − 16 = 162.
const ALTO_GRAFICA = { M: 68, G: 162 };
// Márgenes a los lados de la gráfica: el último punto es más grande y necesita algo más.
const IZQUIERDA = 4;
const DERECHA = 8;

// Flecha diagonal de la tendencia, en gris (la de Perfil y la de los widgets, sin color).
const Flecha = ({ sube }) => (
  <svg className={styles.pesoFlecha} viewBox="0 0 12 12" aria-hidden="true">
    <path d={sube ? 'M3 9 9 3M4.5 3H9v4.5' : 'M3 3l6 6M9 4.5V9H4.5'} />
  </svg>
);

// "↘ 1,2 kg en 3 meses" o "Sin cambios en 3 meses". Con menos de dos registros no hay tendencia
// (null). El lector de pantalla no la lee de aquí: la tarjeta es un botón con su propio nombre.
function Tendencia({ kg, enRango }) {
  if (kg === null) return null;
  if (kg === 0) return <span>Sin cambios {enRango}</span>;
  return (
    <span className={styles.pesoTendencia}>
      <Flecha sube={kg > 0} />
      {formatKg(Math.abs(kg))} kg {enRango}
    </span>
  );
}

// La gráfica: cada registro, un punto gris; la media móvil de 7 registros, la línea blanca; el
// último registro, un punto blanco más grande; los meses debajo (se omite uno si no cabe). Todo en
// gris y blanco: subir o bajar de peso no es ganar ni perder. Mide su ancho (ResizeObserver),
// como la línea de Frecuencia semanal: ocupa todo el que queda.
function GraficaPeso({ registros, media, alto }) {
  const marco = useRef(null);
  const [ancho, setAncho] = useState(0);

  useEffect(() => {
    if (!marco.current) return undefined;
    const observador = new ResizeObserver(([entrada]) => setAncho(entrada.contentRect.width));
    observador.observe(marco.current);
    return () => observador.disconnect();
  }, []);

  const n = registros.length;
  const valores = registros.map((r) => r.kg);
  // 0,2 kg de aire arriba y abajo: con el peso casi plano, la línea no pega con los bordes.
  const suelo = Math.min(...valores) - 0.2;
  const techo = Math.max(...valores) + 0.2;
  const x = (i) => (n === 1 ? ancho - DERECHA : IZQUIERDA + (i / (n - 1)) * (ancho - IZQUIERDA - DERECHA));
  const y = (kg) => alto - 3 - ((kg - suelo) / (techo - suelo)) * (alto - 6);
  const trazo = media.map((kg, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(kg).toFixed(1)}`).join(' ');
  const meses = mesesQueCaben(mesesDeRegistros(registros), x);

  return (
    <span ref={marco} className={styles.pesoGrafica} aria-hidden="true">
      {ancho > 0 && (
        <>
          <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} className={styles.lineaSvg}>
            {[1 / 3, 2 / 3].map((f) => <line key={f} x1={0} x2={ancho} y1={alto * f} y2={alto * f} stroke="var(--chart-grid)" />)}
            {registros.map((r, i) => (
              <circle key={r._id} cx={x(i)} cy={y(r.kg)} r={1.5} fill="var(--chart-neutral)" opacity={0.6} />
            ))}
            <path d={trazo} fill="none" stroke="var(--color-text)" strokeWidth={1.5} strokeLinejoin="round" />
            <circle cx={x(n - 1)} cy={y(valores.at(-1))} r={3} fill="var(--color-text)" />
          </svg>
          <span className={styles.lineaMeses}>
            {meses.map((m) => (
              <span
                key={m.indice}
                style={{
                  left: x(m.indice),
                  // El primero, desde su punto; el del último registro, hasta su punto: no se salen.
                  transform: m.indice === 0 ? 'none' : m.indice === n - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                }}
              >
                {m.mes}
              </span>
            ))}
          </span>
        </>
      )}
    </span>
  );
}

// Peso corporal (13e, diseño aprobado en la tarjeta Widget): el último registro del rango, cuándo
// fue y la tendencia del rango. En Lite y en Pro. Tocarlo lleva a la tarjeta Peso corporal de
// Perfil, donde se registra. Bloque 20: el rango (antes, 12 semanas fijas) se elige en el menú de la
// cabecera, como en los grupos, con "Personalizado…"; 3M por defecto.
//   - P: la cifra y un pie de dos líneas: cuándo y la tendencia.
//   - M: ese resumen a la izquierda (132 px) y la gráfica a la derecha, como Frecuencia semanal.
//   - G: la cifra, el pie en una línea con la media, la gráfica a todo el ancho y la leyenda.
// Props: tamano, registros (desde el primer día que necesite algún widget de peso; undefined
// mientras carga), error, rango, dias ({ desde, hasta } de Personalizado), rangos (la lista común)
// y onCambiarRango(valor, dias).
export default function WidgetPesoCorporal({ tamano, registros, error, rango, dias, rangos, onCambiarRango, className = '' }) {
  const navigate = useNavigate();
  const [hoja, setHoja] = useState(false);
  const irAPerfil = () => navigate('/profile#peso-corporal');
  const personalizado = rango === PERSONALIZADO && Boolean(dias?.desde && dias?.hasta);
  const periodo = PERIODOS.find((p) => p.valor === rango) ?? PERIODOS[1];
  const enRango = personalizado ? 'en el periodo' : periodo.valor === 'TOTAL' ? 'en total' : `en ${periodo.titulo}`;

  // El menú: en P, la etiqueta corta ("3M") y, con Personalizado, el calendario; si no, "3 meses"
  // o los días.
  const textoMenu = personalizado
    ? tamano === 'P'
      ? <Icono nombre="calendario" tam={14} />
      : textoRango(PERSONALIZADO, dias)
    : textoRango(periodo.valor, {}, { corto: tamano === 'P' });
  const menu = (
    <>
      <MenuOpciones
        texto={textoMenu}
        etiqueta={`Rango del peso corporal: ${personalizado ? textoRango(PERSONALIZADO, dias) : periodo.titulo}`}
        opciones={rangos.map((r) => ({ valor: r.valor, texto: r.titulo }))}
        valor={personalizado ? PERSONALIZADO : periodo.valor}
        onElegir={(valor) => onCambiarRango(valor)}
        alinear="fin"
        extra={{ texto: 'Personalizado…', elegida: personalizado, onElegir: () => setHoja(true) }}
      />
      {hoja && (
        <HojaPeriodo
          inicial={personalizado ? dias : diasDePeriodo(periodo.valor)}
          onCerrar={() => setHoja(false)}
          onAplicar={(elegidos) => {
            setHoja(false);
            onCambiarRango(PERSONALIZADO, elegidos);
          }}
        />
      )}
    </>
  );

  const lista = registros ? registrosEntre(registros, primerDiaDeRango(personalizado ? PERSONALIZADO : periodo.valor, dias ?? {}), personalizado ? dias.hasta : undefined) : [];

  if (error || registros === undefined || lista.length === 0) {
    const sinNinguno = registros?.length === 0;
    return (
      <MarcoWidget
        etiqueta="Peso corporal"
        menu={menu}
        etiquetaAccesible={sinNinguno ? 'Peso corporal: sin registros. Registrar tu peso' : 'Peso corporal: sin registros en este periodo. Ver en Perfil'}
        onClick={irAPerfil}
        className={className}
      >
        {error ? (
          <span className={styles.error}>No se ha podido cargar.</span>
        ) : registros === undefined ? (
          <Cargando que="el peso" />
        ) : (
          <>
            <span className={styles.sinRecord}>Sin registros</span>
            <span className={styles.pie}>{sinNinguno ? 'Toca para registrar tu peso' : 'Ninguno en este periodo'}</span>
          </>
        )}
      </MarcoWidget>
    );
  }

  const ultimo = lista.at(-1);
  const media = mediaMovil(lista);
  const tendencia = cambioPeso(lista);
  const cuando = cuandoRegistro(ultimo.fecha);
  const cifra = (
    <span className={styles.cifra}>
      {formatKg(ultimo.kg)}<span className={styles.unidad}>kg</span>
    </span>
  );
  const accesible = `Peso corporal: ${formatKg(ultimo.kg)} kg, ${cuando}${
    tendencia ? `, ${tendencia > 0 ? 'sube' : 'baja'} ${formatKg(Math.abs(tendencia))} kg ${enRango}` : ''
  }. Ver en Perfil`;

  let cuerpo;
  if (tamano === 'P') {
    cuerpo = (
      <>
        {cifra}
        <span className={styles.pie}>
          {cuando}
          <br />
          <Tendencia kg={tendencia} enRango={enRango} />
        </span>
      </>
    );
  } else if (tamano === 'M') {
    cuerpo = (
      <span className={styles.frecuenciaM}>
        <span className={styles.frecuenciaResumenM}>
          {cifra}
          <span className={`${styles.pie} ${styles.unaLinea}`}>{cuando}</span>
          <span className={`${styles.pie} ${styles.unaLinea} ${styles.pieSeguido}`}><Tendencia kg={tendencia} enRango={enRango} /></span>
        </span>
        <GraficaPeso registros={lista} media={media} alto={ALTO_GRAFICA.M} />
      </span>
    );
  } else {
    cuerpo = (
      <>
        {cifra}
        <span className={`${styles.pie} ${styles.unaLinea}`}>
          {cuando}
          {tendencia !== null && <> · <Tendencia kg={tendencia} enRango={enRango} /></>}
          {' · '}media {formatKg(media.at(-1))} kg
        </span>
        <span className={styles.pesoGraficaG}>
          <GraficaPeso registros={lista} media={media} alto={ALTO_GRAFICA.G} />
        </span>
        <span className={styles.pesoLeyenda} aria-hidden="true">
          <span><i className={styles.pesoLeyendaPunto} />Registros</span>
          <span><i className={styles.pesoLeyendaLinea} />Media de 7 registros</span>
        </span>
      </>
    );
  }

  return (
    <MarcoWidget etiqueta="Peso corporal" menu={menu} etiquetaAccesible={accesible} onClick={irAPerfil} className={className}>
      {cuerpo}
    </MarcoWidget>
  );
}
