-- =====================================================================
-- ENLACEC · Índices de rendimiento (ejecutar una vez en Supabase → SQL Editor)
-- Seguro de re-ejecutar: todos usan IF NOT EXISTS. No modifica datos.
-- Nota: PostgreSQL NO crea índices automáticamente en las claves foráneas.
-- =====================================================================

-- Estudiantes: descarga paginada ordenada (ORDER BY created_at DESC, id DESC + range)
CREATE INDEX IF NOT EXISTS idx_estudiantes_created_at_id
  ON public.estudiantes (created_at DESC, id DESC);

-- Estudiantes: búsqueda por DNI al matricular (.eq('dni', ...))
CREATE INDEX IF NOT EXISTS idx_estudiantes_dni
  ON public.estudiantes (dni);

-- Relación estudiante ↔ servicio (lectura, reemplazo y borrado por estudiante; filtro por servicio)
CREATE INDEX IF NOT EXISTS idx_estudiantes_servicios_estudiante
  ON public.estudiantes_servicios (id_estudiante);
CREATE INDEX IF NOT EXISTS idx_estudiantes_servicios_servicio
  ON public.estudiantes_servicios (id_servicio);

-- Notas por estudiante y curso (detalle del estudiante; borrado en cascada)
CREATE INDEX IF NOT EXISTS idx_notas_estudiante_curso
  ON public.notas (id_estudiante, id_curso);

-- Asistencia: unión sesión → alumnos y borrado en cascada de estudiantes
CREATE INDEX IF NOT EXISTS idx_asistencia_estudiantes_sesion
  ON public.asistencia_estudiantes (id_sesion);
CREATE INDEX IF NOT EXISTS idx_asistencia_estudiantes_estudiante
  ON public.asistencia_estudiantes (id_estudiante);

-- Facturas: descarga paginada por fecha y comprobantes de un estudiante
CREATE INDEX IF NOT EXISTS idx_facturas_created_at_id
  ON public.facturas (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_facturas_student
  ON public.facturas (student_id);

-- Actualiza estadísticas para que el planificador use los índices nuevos
ANALYZE public.estudiantes, public.estudiantes_servicios, public.notas,
        public.asistencia_estudiantes, public.facturas;
