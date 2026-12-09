import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getWorkout } from '@/api/workouts.js';
import { listExercises } from '@/api/exercises.js';
import { readActiveSession, writeActiveSession, clearActiveSession } from '@/utils/activeSession.js';
import { prepararSesion } from '@compartido/sesionActiva.js';
import { cargarOpciones } from '@/hooks/useOpcionesEjercicio.js';
import { preferenciasEfectivas } from '@compartido/preferencias.js';
import { useAuth } from '@/hooks/useAuth.js';

// Hook para arrancar una sesión de entrenamiento desde una rutina.
// Encapsula todo el flujo, incluyendo la carga del catálogo de ejercicios
// para poder resolver los nombres si la rutina viene sin populate.
export function useStartSession() {
  const navigate = useNavigate();
  // Con calentamiento (13c-bis), la sesión empieza con los de la rutina; en Lite, sin ellos.
  const { user } = useAuth();
  const conCalentamiento = preferenciasEfectivas(user?.preferencias).tipoSerie;
  const [conflicto, setConflicto] = useState(false);
  // Lo que espera a que se confirme el aviso de sesión en curso: { workoutId, antes }.
  const [pendiente, setPendiente] = useState(null);
  const [error, setError] = useState('');

  // antes(): un paso que se hace justo antes de empezar, cuando ya es seguro que se empieza (p. ej.
  // adelantar a hoy el plan del widget Próximo entrenamiento, bloque 8c). Si falla, no se empieza.
  const arrancar = async (workoutId, antes) => {
    setError('');
    try {
      await antes?.();
      // Cargamos rutina y catálogo en paralelo para minimizar latencia.
      // El catálogo se usa para resolver los nombres de los ejercicios de
      // la rutina si el backend no los devuelve populados.
      // Las opciones (grupos y tipos) dicen qué tipos están bloqueados (cardio).
      const [woRes, catRes, opciones] = await Promise.all([
        getWorkout(workoutId),
        listExercises(),
        cargarOpciones(),
      ]);
      // Qué entra en la sesión y qué se bloquea: lo mismo que en la app móvil (compartido/).
      const { sesion: nueva, error: motivo } = prepararSesion({
        workout: woRes.data.workout,
        catalogo: catRes.data.exercises,
        opciones,
        conCalentamiento,
      });
      if (motivo) {
        setError(motivo);
        return;
      }
      writeActiveSession(nueva);
      navigate('/sessions/active');
    } catch {
      setError('No se pudo iniciar la sesión. Inténtalo de nuevo.');
    }
  };

  const start = (workoutId, { antes } = {}) => {
    const activa = readActiveSession();
    if (activa) {
      setPendiente({ workoutId, antes });
      setConflicto(true);
      return;
    }
    arrancar(workoutId, antes);
  };

  const confirmarDescartar = () => {
    clearActiveSession();
    setConflicto(false);
    if (pendiente) arrancar(pendiente.workoutId, pendiente.antes);
  };

  const cancelarConflicto = () => {
    setConflicto(false);
    setPendiente(null);
  };

  return { start, conflicto, confirmarDescartar, cancelarConflicto, error };
}