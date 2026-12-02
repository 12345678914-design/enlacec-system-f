-- =====================================================================
-- ENLACEC · Datos de prueba: 3 servicios con sus cursos + 100 estudiantes
-- Ejecutar en Supabase → SQL Editor (todo de una vez).
--
-- * Usa los cursos que YA existen en la tabla `cursos` (los busca por nombre,
--   sin importar tildes ni mayúsculas). Si falta alguno, se detiene sin
--   insertar nada.
-- * Se puede volver a ejecutar: no duplica servicios, enlaces ni estudiantes
--   (los estudiantes se identifican por DNI).
-- * Al final hay un bloque comentado para BORRAR solo estos datos de prueba.
-- =====================================================================

BEGIN;

-- Normaliza un nombre: sin tildes, en mayúsculas y sin espacios sobrantes
CREATE OR REPLACE FUNCTION pg_temp.norm(t text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT upper(translate(trim(coalesce(t, '')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))
$$;

-- ---------------------------------------------------------------------
-- 1. Servicios nuevos (mismo formato que PREPARACION DE INGRESO)
-- ---------------------------------------------------------------------
INSERT INTO public.servicio (nombre, descripcion, duracion, pago)
SELECT v.nombre, v.descripcion, v.duracion, v.pago
FROM (VALUES
  ('CICLO PRE CIENCIAS E INGENIERIA',
   'Preparación preuniversitaria para carreras de ingeniería y ciencias exactas.', 200, 350),
  ('CICLO PRE CIENCIAS DE LA SALUD',
   'Preparación preuniversitaria para medicina, enfermería y ciencias biológicas.', 200, 350),
  ('NIVELACION UNIVERSITARIA',
   'Cursos de nivelación para los primeros ciclos universitarios.', 160, 450)
) AS v(nombre, descripcion, duracion, pago)
WHERE NOT EXISTS (SELECT 1 FROM public.servicio s WHERE pg_temp.norm(s.nombre) = v.nombre);

-- ---------------------------------------------------------------------
-- 2. Cursos de cada servicio (los nombres largos usan % por si están truncados)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE seed_plan (servicio text, curso text) ON COMMIT DROP;
INSERT INTO seed_plan (servicio, curso) VALUES
  ('CICLO PRE CIENCIAS E INGENIERIA', 'ALGEBRA'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'ARITMETICA'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'TRIGONOMETRIA'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'FISICA'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'QUIMICA'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'RAZONAMIENTO MATEMATICO'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'RAZONAMIENTO VERBAL'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'LENGUAJE'),
  ('CICLO PRE CIENCIAS E INGENIERIA', 'INGLES'),

  ('CICLO PRE CIENCIAS DE LA SALUD', 'BIOLOGIA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'ANATOMIA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'QUIMICA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'FISICA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'ARITMETICA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'ALGEBRA'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'RAZONAMIENTO VERBAL'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'LENGUAJE'),
  ('CICLO PRE CIENCIAS DE LA SALUD', 'CIVICA'),

  ('NIVELACION UNIVERSITARIA', 'PROGRAMACION Y ALGORITMOS EN PYTHON%'),
  ('NIVELACION UNIVERSITARIA', 'ESTADISTICA DESCRIPTIVA Y PROBABILIDAD%'),
  ('NIVELACION UNIVERSITARIA', 'ALGEBRA LINEAL Y CALCULO DIFERENCIAL%'),
  ('NIVELACION UNIVERSITARIA', 'TRIGONOMETRIA Y GEOMETRIA ANALITICA%'),
  ('NIVELACION UNIVERSITARIA', 'FISICA GENERAL Y ELECTROMAGNETISMO%'),
  ('NIVELACION UNIVERSITARIA', 'COMPRENSION LECTORA Y REDACCION%'),
  ('NIVELACION UNIVERSITARIA', 'INGLES ACADEMICO E INTENSIVO%'),
  ('NIVELACION UNIVERSITARIA', 'HISTORIA DEL PERU Y CIUDADANIA%');

-- Si algún curso no existe, se cancela todo (nada queda insertado)
DO $$
DECLARE faltan text;
BEGIN
  SELECT string_agg(DISTINCT p.curso, ', ') INTO faltan
  FROM seed_plan p
  WHERE NOT EXISTS (SELECT 1 FROM public.cursos c WHERE pg_temp.norm(c.nombre) LIKE p.curso);
  IF faltan IS NOT NULL THEN
    RAISE EXCEPTION 'Cursos no encontrados en la tabla cursos: %', faltan;
  END IF;
END $$;

INSERT INTO public.servicio_curso (id_servicio, id_curso)
SELECT DISTINCT s.id, c.id
FROM seed_plan p
JOIN public.servicio s ON pg_temp.norm(s.nombre) = p.servicio
JOIN public.cursos   c ON pg_temp.norm(c.nombre) LIKE p.curso
WHERE NOT EXISTS (
  SELECT 1 FROM public.servicio_curso sc WHERE sc.id_servicio = s.id AND sc.id_curso = c.id
);

-- ---------------------------------------------------------------------
-- 3. 100 estudiantes repartidos entre los 3 servicios nuevos y
--    PREPARACION DE INGRESO (si existe), con su relación en servicio_estudiante
-- ---------------------------------------------------------------------
WITH srv AS (
  SELECT array_agg(id ORDER BY nombre) AS ids, count(*)::int AS n
  FROM public.servicio
  WHERE pg_temp.norm(nombre) IN ('CICLO PRE CIENCIAS E INGENIERIA', 'CICLO PRE CIENCIAS DE LA SALUD',
                                 'NIVELACION UNIVERSITARIA', 'PREPARACION DE INGRESO')
),
datos AS (
  SELECT
    CASE WHEN i % 2 = 0
      THEN (ARRAY['María Fernanda','Lucía','Valeria','Camila','Sofía','Ximena','Daniela','Andrea','Mariana','Alessandra',
                  'Fiorella','Nicole','Rosa María','Ana Lucía','Milagros','Kiara','Brenda','Luana','Gabriela','Jimena'])[1 + ((i / 2) * 7) % 20]
      ELSE (ARRAY['Juan Carlos','Luis Alberto','José','Miguel Ángel','Diego','Carlos','Jorge Luis','Andrés','Renzo','Bruno',
                  'Kevin','Piero','Fernando','Gabriel','Sebastián','Mateo','Rodrigo','Alonso','Joaquín','Fabricio'])[1 + ((i / 2) * 11) % 20]
    END AS nombre,
    (ARRAY['Quispe','Mamani','Huamán','Flores','García','Rodríguez','Sánchez','Rojas','Torres','Chávez',
           'Ramírez','Mendoza','Vargas','Castillo','Gutiérrez','Ccori','Condori','Paredes','Salazar','Ríos',
           'Espinoza','Cárdenas','Huanca','Apaza','Palomino','Villanueva','Medina','Aguilar','Pacheco','Navarro'])[1 + (i * 13) % 30]
    || ' ' ||
    (ARRAY['Quispe','Mamani','Huamán','Flores','García','Rodríguez','Sánchez','Rojas','Torres','Chávez',
           'Ramírez','Mendoza','Vargas','Castillo','Gutiérrez','Ccori','Condori','Paredes','Salazar','Ríos',
           'Espinoza','Cárdenas','Huanca','Apaza','Palomino','Villanueva','Medina','Aguilar','Pacheco','Navarro'])[1 + (i * 17 + 5) % 30]
      AS apellido,
    (900000000 + (i * 7919 * 1013) % 100000000)::int        AS contacto,   -- celular de 9 dígitos
    (70000000 + (i * 48271) % 10000000)::text                AS dni,        -- 8 dígitos, únicos
    (CASE WHEN i % 4 = 0 THEN 4 ELSE 5 END)::smallint        AS grado,
    'Secundaria'                                             AS nivel,
    (i % 20 <> 0)                                            AS estado,     -- 5 inactivos
    srv.ids[1 + i % srv.n]                                   AS servicio_id,
    now() - make_interval(days => (i * 37) % 90, hours => (i * 5) % 24) AS created_at
  FROM generate_series(1, 100) AS g(i), srv
),
ins AS (
  INSERT INTO public.estudiantes (nombre, apellido, contacto, grado, nivel, observacion, estado, servicio_id, dni, created_at)
  SELECT d.nombre, d.apellido, d.contacto, d.grado, d.nivel, NULL, d.estado, d.servicio_id, d.dni, d.created_at
  FROM datos d
  WHERE NOT EXISTS (SELECT 1 FROM public.estudiantes e WHERE e.dni = d.dni)
  RETURNING id, servicio_id
)
INSERT INTO public.servicio_estudiante (id_servicio, id_estudiante, duracion)
SELECT ins.servicio_id, ins.id, s.duracion
FROM ins JOIN public.servicio s ON s.id = ins.servicio_id;

COMMIT;

-- ---------------------------------------------------------------------
-- Resumen: servicios, cursos vinculados y estudiantes matriculados
-- ---------------------------------------------------------------------
SELECT s.nombre AS servicio, s.duracion, s.pago,
       (SELECT count(*) FROM public.servicio_curso sc WHERE sc.id_servicio = s.id)      AS cursos,
       (SELECT count(*) FROM public.servicio_estudiante se WHERE se.id_servicio = s.id) AS estudiantes
FROM public.servicio s
ORDER BY s.nombre;

-- =====================================================================
-- BORRAR SOLO ESTOS DATOS DE PRUEBA (descomentar y ejecutar aparte)
-- =====================================================================
-- BEGIN;
-- CREATE TEMP TABLE seed_dni ON COMMIT DROP AS
--   SELECT (70000000 + (i * 48271) % 10000000)::text AS dni FROM generate_series(1, 100) AS g(i);
-- DELETE FROM public.asistencia_estudiantes WHERE id_estudiante IN (SELECT e.id FROM public.estudiantes e JOIN seed_dni USING (dni));
-- DELETE FROM public.notas                  WHERE id_estudiante IN (SELECT e.id FROM public.estudiantes e JOIN seed_dni USING (dni));
-- DELETE FROM public.servicio_estudiante    WHERE id_estudiante IN (SELECT e.id FROM public.estudiantes e JOIN seed_dni USING (dni));
-- DELETE FROM public.estudiantes_cursos     WHERE id_estudiante IN (SELECT e.id FROM public.estudiantes e JOIN seed_dni USING (dni));
-- DELETE FROM public.facturas               WHERE student_id    IN (SELECT e.id FROM public.estudiantes e JOIN seed_dni USING (dni));
-- DELETE FROM public.estudiantes            WHERE dni IN (SELECT dni FROM seed_dni);
-- DELETE FROM public.servicio_curso WHERE id_servicio IN (SELECT id FROM public.servicio WHERE nombre IN
--   ('CICLO PRE CIENCIAS E INGENIERIA', 'CICLO PRE CIENCIAS DE LA SALUD', 'NIVELACION UNIVERSITARIA'));
-- DELETE FROM public.servicio WHERE nombre IN
--   ('CICLO PRE CIENCIAS E INGENIERIA', 'CICLO PRE CIENCIAS DE LA SALUD', 'NIVELACION UNIVERSITARIA');
-- COMMIT;
