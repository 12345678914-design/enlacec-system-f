-- =====================================================================
-- ENLACEC · Índices de rendimiento según el esquema real de Supabase
-- Ejecutar una vez en Supabase → SQL Editor. Se puede repetir sin riesgo
-- (IF NOT EXISTS) y no modifica datos.
-- PostgreSQL NO crea índices automáticamente en las claves foráneas: sin
-- ellos, cada búsqueda por estudiante y cada DELETE de un estudiante
-- recorre completas las tablas que lo referencian.
-- =====================================================================

-- ---------- estudiantes ----------
-- Descarga paginada de la app: ORDER BY created_at DESC, id DESC + range
CREATE INDEX IF NOT EXISTS idx_estudiantes_created_at_id
  ON public.estudiantes (created_at DESC, id DESC);
-- Búsqueda por DNI al matricular (.eq('dni', ...))
CREATE INDEX IF NOT EXISTS idx_estudiantes_dni
  ON public.estudiantes (dni);
-- Filtro / conteo de estudiantes por servicio
CREATE INDEX IF NOT EXISTS idx_estudiantes_servicio_id
  ON public.estudiantes (servicio_id);

-- ---------- servicio_estudiante (relación estudiante ↔ servicio) ----------
CREATE INDEX IF NOT EXISTS idx_servicio_estudiante_estudiante
  ON public.servicio_estudiante (id_estudiante);
CREATE INDEX IF NOT EXISTS idx_servicio_estudiante_servicio
  ON public.servicio_estudiante (id_servicio);

-- ---------- notas ----------
-- (la tabla no tiene id_curso: el curso viaja dentro de nota_cuantitativa)
CREATE INDEX IF NOT EXISTS idx_notas_estudiante
  ON public.notas (id_estudiante);
CREATE INDEX IF NOT EXISTS idx_notas_profesor
  ON public.notas (id_profesor);

-- ---------- asistencia ----------
CREATE INDEX IF NOT EXISTS idx_asistencia_estudiantes_sesion
  ON public.asistencia_estudiantes (id_sesion);
CREATE INDEX IF NOT EXISTS idx_asistencia_estudiantes_estudiante
  ON public.asistencia_estudiantes (id_estudiante);
-- Sesiones de cada docente, por fecha (panel docente y facturación de asistencias)
CREATE INDEX IF NOT EXISTS idx_sesiones_profesor_fecha
  ON public.sesiones (id_profesor, fecha);

-- ---------- facturas (Bóveda) ----------
-- Descarga paginada: ORDER BY created_at DESC, id DESC + range
CREATE INDEX IF NOT EXISTS idx_facturas_created_at_id
  ON public.facturas (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_facturas_student
  ON public.facturas (student_id);
CREATE INDEX IF NOT EXISTS idx_facturas_teacher
  ON public.facturas (teacher_id);

-- ---------- otras claves foráneas hacia estudiantes ----------
-- (necesarias para que borrar un estudiante no recorra estas tablas)
CREATE INDEX IF NOT EXISTS idx_estudiantes_cursos_estudiante
  ON public.estudiantes_cursos (id_estudiante);
CREATE INDEX IF NOT EXISTS idx_transactions_student
  ON public.transactions ("studentId");

-- Actualiza estadísticas para que el planificador use los índices nuevos
ANALYZE public.estudiantes, public.servicio_estudiante, public.notas,
        public.asistencia_estudiantes, public.sesiones, public.facturas,
        public.estudiantes_cursos, public.transactions;
