import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BotonIcono from "@/components/BotonIcono/BotonIcono.jsx";
import {
  createExercise,
  getExercise,
  getMarcas,
  updateExercise,
  deleteExercise,
} from "@/api/exercises.js";
import Input from "@/components/Input/Input.jsx";
import Select from "@/components/Select/Select.jsx";
import AreaTexto from "@/components/AreaTexto/AreaTexto.jsx";
import DeleteButton from "@/components/DeleteButton/DeleteButton.jsx";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog.jsx";
import Segmentado from "@/components/Segmentado/Segmentado.jsx";
import { useAvisoSalir } from "@/hooks/useAvisoSalir.js";
import { useAuth } from "@/hooks/useAuth.js";
import { camposCambiados, hayCambios } from "@compartido/cambios.js";
import { LARGO_DESCRIPCION, ofreceMarca, tituloBorrarEjercicio, MENSAJE_BORRAR_EJERCICIO, tiposParaElegir } from "@compartido/ejercicios.js";
import { preferenciasEfectivas } from "@compartido/preferencias.js";
import { elegirPictograma } from "@compartido/trazosPictograma.js";
import useOpcionesEjercicio from "@/hooks/useOpcionesEjercicio.js";
import { tipoDisponible } from "@compartido/opciones.js";
import FichaPreset from "@/pages/ExerciseForm/FichaPreset.jsx";
import CampoMarca from "@/pages/ExerciseForm/CampoMarca.jsx";
import SeccionMusculos from "@/pages/ExerciseForm/SeccionMusculos.jsx";
import SeccionCarga from "@/pages/ExerciseForm/SeccionCarga.jsx";
import SeccionPerfil from "@/pages/ExerciseForm/SeccionPerfil.jsx";
import CabeceraEjercicio from "@/pages/ExerciseForm/CabeceraEjercicio.jsx";
import QueTrabaja from "@/pages/ExerciseForm/QueTrabaja.jsx";
import BarraGuardar from "@/pages/ExerciseForm/BarraGuardar.jsx";
import formulario from "@/styles/paginaFormulario.module.css";
import styles from "@/pages/ExerciseForm/ExerciseForm.module.css";

// Lo que se edita, con sus valores al crear. Al editar se rellena con lo que llega del servidor.
// `perfilResistencia: null` es "sin clasificar"; al editar solo se envía si cambia (ver handleSubmit).
const NUEVO = {
  nombre: "",
  grupoMuscular: "Pecho",
  tipo: "Pesas libres",
  descripcion: "",
  marca: "",
  musculos: [],
  cargaPorLado: false,
  sumaPesoCorporal: false,
  perfilResistencia: null,
  fichaOculta: false,
};

// El formulario a partir del ejercicio del servidor. Los músculos, sin campos de más: solo
// { musculo, factor }, que es lo que se compara y se envía.
const formDe = (ex) => ({
  nombre: ex.nombre,
  grupoMuscular: ex.grupoMuscular,
  tipo: ex.tipo,
  descripcion: ex.descripcion ?? "",
  marca: ex.marca ?? "",
  musculos: (ex.musculos ?? []).map(({ musculo, factor }) => ({ musculo, factor })),
  cargaPorLado: Boolean(ex.cargaPorLado),
  sumaPesoCorporal: Boolean(ex.sumaPesoCorporal),
  perfilResistencia: ex.perfilResistencia ?? null,
  fichaOculta: Boolean(ex.fichaOculta),
});

// Las pestañas al editar en Pro (revisión v3.1 del 2026-12-07). El id de cada panel lo enlaza con su
// pestaña (aria-controls).
const PESTANAS = [
  { value: "ficha", label: "Ficha" },
  { value: "musculos", label: "Músculos" },
  { value: "ajustes", label: "Ajustes" },
];
const idPanel = (pestana) => `ejercicio-panel-${pestana}`;

// Formulario unificado para crear y editar ejercicios (bloque 13b; design system, tarjeta
// Ejercicio, v3.1 del 2026-12-07). El modo se detecta por el :id de la URL. Cada sección es una
// tarjeta de cristal (.glassCard) con el relleno de los widgets; 24 px entre bloques.
//   - Editar en Pro: cabecera con sus cifras y tres pestañas. Ficha (cómo se hace, "Qué trabaja"
//     por acciones articulares y tus notas), Músculos (ver y editar el mapa) y Ajustes (datos,
//     cómo se apunta el peso, perfil de resistencia y Eliminar). Son UN formulario: cambiar de pestaña no pierde nada,
//     porque lo editado vive en `form`, y se guarda desde la barra de abajo en cualquiera.
//   - Editar en Lite: la misma cabecera y una sola columna corta, sin pestañas; lo de Pro, en
//     texto (D7).
//   - Crear: una sola columna (datos, músculos con los chips abiertos, peso, perfil y notas).
// La lógica (ciclo de los chips, sugerencias de marca, qué se envía) está en compartido/: la app
// hace lo mismo con las mismas funciones. Aquí se reparte en una sección por archivo.
export default function ExerciseForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editMode = Boolean(id);
  const { user } = useAuth();
  const preferencias = preferenciasEfectivas(user?.preferencias);
  const lite = preferencias.modo === "lite";

  const [form, setForm] = useState(NUEVO);
  // Lo que acompaña al ejercicio en el detalle y no se edita: ficha, preset, sesiones y la fecha
  // de la última (para "la última, hace 3 días").
  const [detalle, setDetalle] = useState(null);
  const [marcas, setMarcas] = useState([]);
  const [loading, setLoading] = useState(editMode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [pestana, setPestana] = useState("ficha");
  // Grupos, tipos, músculos y perfiles vienen del servidor: sus values son los que acepta la API.
  const { opciones, error: errorOpciones } = useOpcionesEjercicio();

  // Aviso al salir con cambios sin guardar (11b.7). Foto del estado inicial: los valores por
  // defecto al crear; al editar, null hasta que llega el ejercicio del servidor.
  const [inicial, setInicial] = useState(() => (editMode ? null : NUEVO));
  const aviso = useAvisoSalir(hayCambios(inicial, form));

  // Precarga en modo edición.
  useEffect(() => {
    if (!editMode) return;
    const cargar = async () => {
      try {
        const response = await getExercise(id);
        const ex = response.data.exercise;
        const cargado = formDe(ex);
        setForm(cargado);
        setInicial(cargado);
        setDetalle({
          presetId: ex.presetId,
          ficha: ex.ficha,
          preset: ex.preset,
          numSesiones: ex.numSesiones ?? 0,
          ultimaSesion: ex.ultimaSesion ?? null,
          tracking: ex.tracking,
          record1RM: ex.record1RM,
        });
      } catch (err) {
        const message =
          err.response?.data?.message || "Error al cargar el ejercicio.";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [editMode, id]);

  // Las marcas para el autocompletado, solo en Pro (en Lite la marca no se edita). Si falla, el
  // campo funciona igual, sin sugerencias.
  useEffect(() => {
    if (lite) return;
    getMarcas()
      .then((response) => setMarcas(response.data.marcas))
      .catch(() => setMarcas([]));
  }, [lite]);

  const cambiar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const handleChange = (campo) => (e) => cambiar(campo, e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    try {
      if (editMode) {
        // Solo lo que ha cambiado: un perfil que nunca se rellenó no debe llegar como null
        // ("quitado a propósito"), ni el resto pisar lo que no se ha tocado (DECISIONS 0072).
        await updateExercise(id, camposCambiados(inicial, form));
      } else {
        await createExercise(form);
      }
      aviso.permitirSalida(); // guardado: salir no pierde nada
      navigate("/exercises");
    } catch (err) {
      const data = err.response?.data;
      const message =
        data?.details?.[0] || data?.message || "Error al guardar.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setSubmitting(true);
    try {
      await deleteExercise(id);
      aviso.permitirSalida();
      navigate("/exercises");
    } catch (err) {
      const message = err.response?.data?.message || "Error al eliminar.";
      setErrorMessage(message);
      setConfirmDeleteOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (errorOpciones) return <p className={styles.feedback}>{errorOpciones}</p>;
  if (loading || !opciones) return <p className={styles.feedback}>Cargando...</p>;

  // Los tipos no disponibles se ven en el select pero no se pueden elegir. En un <select>
  // nativo no se puede dar estilo a una opción, así que la etiqueta va en el texto.
  const opcionesTipo = tiposParaElegir(opciones);
  const tipoOriginal = inicial && editMode ? inicial.tipo : null;
  const editandoBloqueado = tipoOriginal !== null && !tipoDisponible(opciones, tipoOriginal);
  const etiqueta = (lista, valor) => lista.find((o) => o.value === valor)?.label ?? valor;
  const grupoLabel = etiqueta(opciones.gruposMusculares, form.grupoMuscular);
  const tipoLabel = etiqueta(opciones.tipos, form.tipo);
  const conMarca = ofreceMarca(form.tipo);
  const conPerfil = !lite && preferencias.perfilResistencia;
  const conPestanas = editMode && !lite;
  const numCambios = editMode && inicial ? Object.keys(camposCambiados(inicial, form)).length : 0;

  const notas = (
    <section className={`${styles.seccion} glassCard`}>
      <AreaTexto
        id="descripcion"
        label="Tus notas"
        opcional
        value={form.descripcion}
        onChange={handleChange("descripcion")}
        maxLength={LARGO_DESCRIPCION}
        rows={3}
        placeholder="Agarre, asiento, lo que quieras recordar"
      />
    </section>
  );

  // Ficha del preset o, en los ejercicios propios e importados, la línea que dice que su única
  // descripción son tus notas.
  const ficha = detalle?.ficha ? (
    <FichaPreset
      ficha={detalle.ficha}
      lite={lite}
      oculta={form.fichaOculta}
      // En vivo, con el tipo del formulario: si lo cambias, la ficha se oculta ya.
      tipoDistinto={form.tipo !== detalle.preset?.tipo}
      tipoPreset={etiqueta(opciones.tipos, detalle.preset?.tipo)}
      tipoActual={tipoLabel}
      perfilPreset={detalle.preset?.perfilResistencia ?? null}
      onOcultar={(v) => cambiar("fichaOculta", v)}
    />
  ) : editMode ? (
    <p className={styles.notaVacia}>Sin ficha de Yield Fit: es un ejercicio tuyo. Tus notas son su descripción.</p>
  ) : null;

  const datos = (
    <section className={`${styles.seccion} glassCard`} aria-labelledby="datos-titulo">
      <div className={styles.cabSeccion}><h2 id="datos-titulo" className={styles.tituloSeccion}>Datos</h2></div>
      <Input
        label="Nombre"
        value={form.nombre}
        onChange={handleChange("nombre")}
        required
        maxLength={40}
        placeholder="p.ej. Press banca con barra"
      />
      <div className={styles.dosColumnas}>
        <Select
          label="Grupo muscular"
          value={form.grupoMuscular}
          onChange={handleChange("grupoMuscular")}
          options={opciones.gruposMusculares}
        />
        <Select
          label="Tipo"
          value={form.tipo}
          onChange={handleChange("tipo")}
          options={opcionesTipo}
        />
      </div>
      {editandoBloqueado && (
        <p className={styles.aviso} role="note">
          Los ejercicios de cardio estarán disponibles próximamente: todavía no se pueden
          registrar en una sesión. Puedes renombrarlo o cambiarle el tipo.
        </p>
      )}
      {/* La marca, solo con máquinas y poleas (D6). Si cambias a otro tipo se oculta, pero el
          valor se conserva. En Lite se ve y no se edita. */}
      {conMarca && !lite && (
        <CampoMarca value={form.marca} onChange={(v) => cambiar("marca", v)} marcas={marcas} />
      )}
      {conMarca && lite && form.marca && (
        <p className={styles.textoApagado}>Marca: {form.marca}</p>
      )}
    </section>
  );

  const musculos = (
    <SeccionMusculos
      musculos={form.musculos}
      opciones={opciones.musculos}
      onChange={(v) => cambiar("musculos", v)}
      musculosPreset={detalle?.preset?.musculos ?? null}
      grupo={grupoLabel}
      lite={lite}
      editarDeEntrada={!editMode}
      // La línea que lleva a "Qué trabaja", solo donde esa tarjeta existe (Pro, con preset).
      conMovimiento={conPestanas && Boolean(detalle?.preset?.acciones)}
    />
  );

  // "Qué trabaja" (v3.1): en la Ficha, solo en Pro y con preset.
  const queTrabaja = !lite && detalle?.preset?.acciones ? (
    <QueTrabaja
      acciones={detalle.preset.acciones}
      musculos={form.musculos}
      musculosPreset={detalle.preset.musculos}
      opciones={opciones.musculos}
    />
  ) : null;

  const carga = (
    <SeccionCarga
      cargaPorLado={form.cargaPorLado}
      sumaPesoCorporal={form.sumaPesoCorporal}
      sumaInicial={inicial?.sumaPesoCorporal ?? false}
      numSesiones={detalle?.numSesiones ?? 0}
      sinPeso={user?.peso === undefined || user?.peso === null}
      onChange={cambiar}
      lite={lite}
    />
  );

  const perfil = conPerfil ? (
    <SeccionPerfil
      valor={form.perfilResistencia}
      opciones={opciones.perfilesResistencia}
      onChange={(v) => cambiar("perfilResistencia", v)}
    />
  ) : null;

  // Eliminar, al final (en Pro, al final de Ajustes), fuera de las tarjetas.
  const eliminar = editMode ? (
    <div className={styles.zonaPeligro}>
      <span className={styles.ayuda}>Tus sesiones lo conservan.</span>
      <DeleteButton onClick={() => setConfirmDeleteOpen(true)} disabled={submitting}>
        Eliminar ejercicio
      </DeleteButton>
    </div>
  ) : null;

  let contenido;
  if (conPestanas) {
    const paneles = {
      ficha: <>{ficha}{queTrabaja}{notas}</>,
      musculos: musculos,
      ajustes: <>{datos}{carga}{perfil}{eliminar}</>,
    };
    contenido = (
      <>
        {/* A todo el ancho en el móvil; en escritorio, 360 px centrados. */}
        <div className={styles.pestanas}>
          <Segmentado
            etiqueta="Secciones del ejercicio"
            opciones={PESTANAS}
            valor={pestana}
            onCambiar={setPestana}
            idPanel={idPanel}
            anchoCompleto
          />
        </div>
        {/* Solo el panel elegido: lo editado no se pierde al cambiar (vive en `form`). */}
        <div id={idPanel(pestana)} role="tabpanel" className={styles.panel}>
          {paneles[pestana]}
        </div>
      </>
    );
  } else if (editMode) {
    contenido = <>{ficha}{musculos}{notas}{datos}{carga}{eliminar}</>;
  } else {
    contenido = <>{datos}{musculos}{carga}{perfil}{notas}</>;
  }

  return (
    <div className={styles.page}>
      {/* Cabecera: el botón de volver y, al editar, el ejercicio con sus cifras; al crear, el
          título. */}
      <header className={styles.cabecera}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de ejercicios" onClick={() => navigate("/exercises")} />
        {!editMode && <h1 className={formulario.title}>Nuevo ejercicio</h1>}
      </header>
      {editMode && inicial && (
        <CabeceraEjercicio
          pictograma={elegirPictograma({ presetId: detalle?.presetId, grupoMuscular: form.grupoMuscular })}
          nombre={form.nombre}
          // Una línea gris: grupo, tipo y marca. Lo único que se repite con Ajustes, a propósito
          // (allí se edita).
          subtitulo={[grupoLabel, tipoLabel, conMarca && form.marca].filter(Boolean).join(" · ")}
          tracking={detalle?.tracking}
          record1RM={detalle?.record1RM}
          numSesiones={detalle?.numSesiones ?? 0}
          ultimaSesion={detalle?.ultimaSesion ?? null}
        />
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        {contenido}

        {errorMessage && (
          <div className={formulario.errorBanner} role="alert">
            {errorMessage}
          </div>
        )}

        <BarraGuardar
          editMode={editMode}
          numCambios={numCambios}
          submitting={submitting}
          onDescartar={() => setForm(inicial)}
        />
      </form>

      <ConfirmDialog {...aviso.dialogo} />
      <ConfirmDialog
        open={confirmDeleteOpen}
        title={tituloBorrarEjercicio(form.nombre)}
        message={MENSAJE_BORRAR_EJERCICIO}
        confirmLabel={submitting ? "Eliminando..." : "Eliminar"}
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
