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
import Button from "@/components/Button/Button.jsx";
import DeleteButton from "@/components/DeleteButton/DeleteButton.jsx";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog.jsx";
import Miniatura from "@/components/Miniatura/Miniatura.jsx";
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

// Formulario unificado para crear y editar ejercicios (bloque 13b; design system, tarjeta
// Ejercicio). El modo se detecta por el :id de la URL. Secciones en tarjeta, en este orden:
// identidad y "Cómo se hace" (solo al editar), notas, datos, músculos, cómo se apunta el peso y
// perfil de resistencia. En Lite se ven los datos de Pro en texto, sin editar (D7).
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
  // Lo que acompaña al ejercicio en el detalle y no se edita: ficha, preset y número de sesiones.
  const [detalle, setDetalle] = useState(null);
  const [marcas, setMarcas] = useState([]);
  const [loading, setLoading] = useState(editMode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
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
        setDetalle({ presetId: ex.presetId, ficha: ex.ficha, preset: ex.preset, numSesiones: ex.numSesiones ?? 0 });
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

  const notas = (
    <section className={styles.seccion}>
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

  return (
    <div className={styles.page}>
      {/* Header: botón atrás + título. Mismo patrón que SessionDetail y
          otras vistas de detalle: la navegación queda pegada al inicio
          de la línea de lectura. */}
      <header className={formulario.header}>
        <BotonIcono icono="atras" etiqueta="Volver al listado de ejercicios" onClick={() => navigate("/exercises")} />
        <h1 className={formulario.title}>
          {editMode ? "Editar ejercicio" : "Nuevo ejercicio"}
        </h1>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        {editMode && (
          <div className={styles.identidad}>
            <Miniatura id={elegirPictograma({ presetId: detalle?.presetId, grupoMuscular: form.grupoMuscular })} tam={48} />
            <div>
              <b className={styles.identidadNombre}>{form.nombre || "Sin nombre"}</b>
              <span className={styles.textoApagado}>
                {[grupoLabel, tipoLabel, conMarca && form.marca].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>
        )}

        {editMode && detalle?.ficha && (
          <FichaPreset
            ficha={detalle.ficha}
            lite={lite}
            oculta={form.fichaOculta}
            // En vivo, con el tipo del formulario: si lo cambias, la ficha se oculta ya.
            tipoDistinto={form.tipo !== detalle.preset?.tipo}
            tipoPreset={etiqueta(opciones.tipos, detalle.preset?.tipo)}
            tipoActual={tipoLabel}
            onOcultar={(v) => cambiar("fichaOculta", v)}
          />
        )}
        {editMode && notas}

        <section className={styles.seccion} aria-labelledby="datos-titulo">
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

        {!editMode && notas}

        <SeccionMusculos
          musculos={form.musculos}
          opciones={opciones.musculos}
          onChange={(v) => cambiar("musculos", v)}
          musculosPreset={detalle?.preset?.musculos ?? null}
          grupo={grupoLabel}
          lite={lite}
        />

        <SeccionCarga
          cargaPorLado={form.cargaPorLado}
          sumaPesoCorporal={form.sumaPesoCorporal}
          sumaInicial={inicial?.sumaPesoCorporal ?? false}
          numSesiones={detalle?.numSesiones ?? 0}
          sinPeso={user?.peso === undefined || user?.peso === null}
          onChange={cambiar}
          lite={lite}
        />

        {!lite && preferencias.perfilResistencia && (
          <SeccionPerfil
            valor={form.perfilResistencia}
            opciones={opciones.perfilesResistencia}
            onChange={(v) => cambiar("perfilResistencia", v)}
          />
        )}

        {errorMessage && (
          <div className={formulario.errorBanner} role="alert">
            {errorMessage}
          </div>
        )}

        {/* Botón principal centrado y con ancho contenido, coherente con
            el resto de la app. Sin fullWidth para no dominar la pantalla. */}
        <div className={formulario.submitWrapper}>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting
              ? "Guardando..."
              : editMode
                ? "Guardar cambios"
                : "Crear ejercicio"}
          </Button>
        </div>
      </form>

      {/* Zona de eliminación (solo en modo edición). DeleteButton estándar
          discreto, alineado a la derecha. Estandarizado con SessionDetail. */}
      {editMode && (
        <div className={formulario.deleteWrapper}>
          <DeleteButton
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={submitting}
          >
            Eliminar ejercicio
          </DeleteButton>
        </div>
      )}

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
