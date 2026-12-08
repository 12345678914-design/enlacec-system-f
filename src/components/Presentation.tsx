/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Public landing page. Everything shown about programs, courses, teachers and news comes from the
 * database (Supabase); no invented figures (quotas, percentages, prices) are displayed.
 */

import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarCheck,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  PenTool,
  Phone,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getThemeClasses } from '../lib/themeUtils';
import { EnlaceCIcon } from './EnlaceCIcon';
import { Modal } from './ui/Modal';
import { LANDING_CONTACT } from '../config/landing';
import type { Course, Service } from '../types';

interface PresentationProps {
  onStartLogin: () => void;
}

/* ------------------------------------------------------------------ helpers */

const SMALL_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'para', 'a', 'con', 'o']);

/** "CICLO PRE CIENCIAS DE LA SALUD" → "Ciclo Pre Ciencias de la Salud". Mixed-case names are kept. */
const prettyName = (raw?: string) => {
  const name = (raw || '').trim();
  if (!name || name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
};

const formatPrice = (value?: number | null) =>
  value === undefined || value === null || Number.isNaN(Number(value)) || Number(value) <= 0
    ? null
    : new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value));

/** Service duration is stored in minutes. */
const formatMinutes = (minutes?: number | null) => {
  const m = Number(minutes || 0);
  if (m <= 0) return null;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h === 0) return `${rest} min`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
};

/** Placeholder descriptions stored in the DB ("EMPTY", "Sin descripción…") count as empty. */
const isEmptyText = (t?: string) => !t || !t.trim() || /^(empty|sin descripci[oó]n)/i.test(t.trim());

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const whatsappLink = (text: string) =>
  LANDING_CONTACT.whatsapp ? `https://wa.me/${LANDING_CONTACT.whatsapp}?text=${encodeURIComponent(text)}` : null;

/* -------------------------------------------------------------- component */

export const Presentation: React.FC<PresentationProps> = ({ onStartLogin }) => {
  const { theme, servicios, cursos, servicioCursos, teachers, news, supabaseStatus } = useApp();
  const cl = getThemeClasses(theme.accentColor);
  const reduceMotion = useReducedMotion();

  const [menuOpen, setMenuOpen] = useState(false);
  const [openProgram, setOpenProgram] = useState<Service | null>(null);
  const [showAllCourses, setShowAllCourses] = useState(false);

  const isLoading = supabaseStatus === 'loading';

  // Courses of each program, from the servicio_curso relation
  const coursesByService = useMemo(() => {
    const byId = new Map(cursos.map(c => [c.id, c]));
    const map = new Map<string, Course[]>();
    for (const link of servicioCursos) {
      const sid = link.servicioId || link.servicio_id;
      const course = byId.get(link.cursoId || link.curso_id);
      if (!sid || !course) continue;
      const list = map.get(sid) || [];
      if (!list.some(c => c.id === course.id)) list.push(course);
      map.set(sid, list);
    }
    return map;
  }, [cursos, servicioCursos]);

  // Programs that include each course
  const servicesByCourse = useMemo(() => {
    const map = new Map<string, Service[]>();
    for (const s of servicios) {
      for (const c of coursesByService.get(s.id) || []) {
        map.set(c.id, [...(map.get(c.id) || []), s]);
      }
    }
    return map;
  }, [servicios, coursesByService]);

  const programs = useMemo(
    () => [...servicios].sort((a, b) => (coursesByService.get(b.id)?.length || 0) - (coursesByService.get(a.id)?.length || 0)),
    [servicios, coursesByService]
  );
  const featured = programs[0];

  const sortedCourses = useMemo(
    () => [...cursos].sort((a, b) => prettyName(a.nombre).localeCompare(prettyName(b.nombre), 'es')),
    [cursos]
  );
  const visibleCourses = showAllCourses ? sortedCourses : sortedCourses.slice(0, 12);

  const teacherCount = teachers.filter(t => !/admin|director/i.test(String(t.rol || ''))).length;
  const latestNews = news.slice(0, 3);

  const hasContact = Object.values(LANDING_CONTACT).some(v => !!v);
  const generalWhatsapp = whatsappLink('Hola, quisiera información sobre la matrícula en ENLACEC.');

  const navLinks = [
    { id: 'programas', label: 'Programas' },
    { id: 'cursos', label: 'Cursos' },
    { id: 'metodologia', label: 'Metodología' },
    { id: 'matricula', label: 'Matrícula' },
    ...(latestNews.length ? [{ id: 'novedades', label: 'Novedades' }] : []),
  ];

  const reveal = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-60px' },
        transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
      };

  const stats = [
    { value: servicios.length, label: servicios.length === 1 ? 'programa' : 'programas', icon: Layers },
    { value: cursos.length, label: cursos.length === 1 ? 'curso' : 'cursos', icon: BookOpen },
    { value: teacherCount, label: teacherCount === 1 ? 'docente' : 'docentes', icon: Users },
  ].filter(s => s.value > 0);

  const methodology = [
    {
      icon: ClipboardCheck,
      title: 'Evaluación continua',
      desc: 'Cada curso registra sus notas y el promedio se calcula automáticamente, para detectar a tiempo qué reforzar.',
    },
    {
      icon: CalendarCheck,
      title: 'Asistencia por sesión',
      desc: 'Los docentes registran la asistencia de cada clase; el historial del estudiante queda disponible mes a mes.',
    },
    {
      icon: FileText,
      title: 'Boletín y boleta en PDF',
      desc: 'Entregamos el boletín de notas y los comprobantes de pago en documentos claros, listos para descargar.',
    },
    {
      icon: Bot,
      title: 'Apoyo con IA en clase',
      desc: 'Nuestros docentes usan un asistente de IA y una pizarra científica para explicar física, química y matemática paso a paso.',
    },
  ];

  const steps = [
    { title: 'Elige tu programa', desc: 'Revisa los programas y los cursos que incluye cada uno.' },
    { title: 'Matricúlate', desc: 'Acércate a secretaría o escríbenos con el DNI del estudiante. Te entregamos tu boleta al momento.' },
    { title: 'Empieza tus clases', desc: 'Desde el primer día registramos tus notas y asistencia para darte seguimiento.' },
  ];

  /* ---------------------------------------------------------------- pieces */

  // Plain render helpers (not components) so re-renders don't remount them and replay animations
  const sectionHeader = (eyebrow: string, title: string, desc?: string) => (
    <motion.div {...reveal} className="max-w-2xl mx-auto text-center mb-12">
      <span className={`text-xs font-bold uppercase tracking-[0.2em] ${cl.primaryText}`}>{eyebrow}</span>
      <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">{title}</h2>
      {desc && <p className="mt-4 text-base text-gray-600 dark:text-zinc-400 leading-relaxed">{desc}</p>}
    </motion.div>
  );

  const programMeta = (program: Service) => {
    const price = formatPrice(program.pago);
    const duration = formatMinutes(program.duracion);
    if (!price && !duration) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {duration && (
          <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-zinc-400">
            <Clock className="w-4 h-4" /> {duration}
          </span>
        )}
        {price && (
          <span className="inline-flex items-center gap-1.5 font-bold text-gray-900 dark:text-white">
            <Wallet className="w-4 h-4 text-gray-500 dark:text-zinc-400" /> {price}
          </span>
        )}
      </div>
    );
  };

  /* ---------------------------------------------------------------- render */

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 font-sans overflow-x-hidden">
      {/* ============================== NAV ============================== */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-zinc-800/80">
        <nav className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4" aria-label="Principal">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2.5 text-left">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-gray-50 dark:bg-zinc-800 ring-1 ring-gray-200 dark:ring-zinc-700">
              <EnlaceCIcon className="w-5 h-5" />
            </span>
            <span className="leading-tight">
              <span className="block font-black tracking-tight text-gray-900 dark:text-white">ENLACEC</span>
              <span className="block text-[11px] text-gray-500 dark:text-zinc-400">Academia preuniversitaria</span>
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(l => (
              <button
                key={l.id}
                type="button"
                onClick={() => scrollToId(l.id)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 hover:bg-gray-100 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors"
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-landing-login"
              type="button"
              onClick={onStartLogin}
              className={`hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white ${cl.primaryBg} ${cl.primaryHoverBg} transition-colors`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(o => !o)}
              className="md:hidden p-2 rounded-lg text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div className="md:hidden border-t border-gray-100 dark:border-zinc-800 px-5 py-3 space-y-1 bg-white dark:bg-zinc-950">
            {navLinks.map(l => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  scrollToId(l.id);
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                {l.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onStartLogin}
              className={`w-full mt-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white ${cl.primaryBg}`}
            >
              Iniciar sesión
            </button>
          </div>
        )}
      </header>

      <main>
        {/* ============================== HERO ============================== */}
        <section className="relative">
          <div className="absolute inset-0 -z-0 pointer-events-none" aria-hidden="true">
            <div className={`absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full blur-[120px] ${cl.meshBg1}`} />
            <div className={`absolute top-20 -right-40 w-[480px] h-[480px] rounded-full blur-[120px] ${cl.meshBg2}`} />
            <div
              className="absolute inset-0 opacity-[0.35] dark:opacity-[0.12]"
              style={{
                backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(148 163 184 / 0.35) 1px, transparent 0)',
                backgroundSize: '28px 28px',
                maskImage: 'linear-gradient(to bottom, black, transparent 85%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 85%)',
              }}
            />
          </div>

          <div className="relative max-w-6xl mx-auto px-5 pt-16 pb-20 sm:pt-24 sm:pb-28 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${cl.lightBg}`}>
                <GraduationCap className="w-3.5 h-3.5" />
                Preparación preuniversitaria y nivelación
              </span>
              <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-gray-900 dark:text-white">
                Tu ingreso a la universidad,{' '}
                <span className={`bg-gradient-to-r ${cl.gradient} bg-clip-text text-transparent`}>con un plan claro.</span>
              </h1>
              <p className="mt-6 text-lg text-gray-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                Clases por curso con docentes especializados, evaluación continua y seguimiento de notas y asistencia,
                para que estudiantes y familias sepan siempre cómo avanzan.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => scrollToId('programas')}
                  className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white shadow-lg shadow-black/5 ${cl.primaryBg} ${cl.primaryHoverBg} transition-colors`}
                >
                  Ver programas <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('matricula')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-gray-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 hover:border-gray-300 dark:hover:border-zinc-600 transition-colors"
                >
                  Cómo matricularme
                </button>
              </div>

              {stats.length > 0 && (
                <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4">
                  {stats.map(s => (
                    <div key={s.label} className="flex items-center gap-3">
                      <s.icon className={`w-5 h-5 ${cl.primaryText}`} />
                      <div>
                        <dt className="sr-only">{s.label}</dt>
                        <dd className="text-2xl font-black text-gray-900 dark:text-white leading-none">{s.value}</dd>
                        <span className="text-xs text-gray-500 dark:text-zinc-400">{s.label}</span>
                      </div>
                    </div>
                  ))}
                </dl>
              )}
            </motion.div>

            {/* Featured program card (real data) */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <div className={`absolute -inset-3 rounded-[2rem] bg-gradient-to-br ${cl.gradient} opacity-15 blur-2xl`} aria-hidden="true" />
              <div className="relative rounded-3xl border border-gray-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur shadow-xl shadow-black/5 p-7">
                {featured ? (
                  <>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-zinc-400">Programa destacado</span>
                    <h3 className="mt-2 text-2xl font-black tracking-tight text-gray-900 dark:text-white">{prettyName(featured.nombre)}</h3>
                    {!isEmptyText(featured.descripcion) && (
                      <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">{featured.descripcion}</p>
                    )}
                    {(coursesByService.get(featured.id) || []).length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {(coursesByService.get(featured.id) || []).slice(0, 7).map(c => (
                          <span key={c.id} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300">
                            {prettyName(c.nombre)}
                          </span>
                        ))}
                        {(coursesByService.get(featured.id) || []).length > 7 && (
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${cl.lightBg}`}>
                            +{(coursesByService.get(featured.id) || []).length - 7} más
                          </span>
                        )}
                      </div>
                    )}
                    <div className="mt-6 pt-5 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                      {programMeta(featured)}
                      <button
                        type="button"
                        onClick={() => setOpenProgram(featured)}
                        className={`inline-flex items-center gap-1.5 text-sm font-bold ${cl.primaryText} hover:underline`}
                      >
                        Ver detalle <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-6">
                    <div className="grid grid-cols-3 gap-3" aria-hidden="true">
                      {[BookOpen, PenTool, GraduationCap, ClipboardCheck, CalendarCheck, FileText].map((Icon, i) => (
                        <div key={i} className={`aspect-square rounded-2xl flex items-center justify-center ${i % 2 ? 'bg-gray-50 dark:bg-zinc-800/60' : cl.lightBg}`}>
                          <Icon className="w-7 h-7" />
                        </div>
                      ))}
                    </div>
                    <p className="mt-6 text-sm text-center text-gray-500 dark:text-zinc-400">
                      {isLoading ? 'Cargando programas…' : 'Muy pronto publicaremos nuestros programas.'}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          <div className="relative flex justify-center pb-6">
            <button
              type="button"
              onClick={() => scrollToId('programas')}
              className="p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 transition-colors"
              aria-label="Ir a programas"
            >
              <ChevronDown className={`w-6 h-6 ${reduceMotion ? '' : 'animate-bounce'}`} />
            </button>
          </div>
        </section>

        {/* ============================== PROGRAMAS ============================== */}
        <section id="programas" className="scroll-mt-20 py-20 sm:py-24 bg-gray-50/70 dark:bg-zinc-900/40 border-y border-gray-100 dark:border-zinc-800/70">
          <div className="max-w-6xl mx-auto px-5">
            {sectionHeader("Programas", "Elige el camino que se ajusta a tu meta", "Cada programa agrupa los cursos que necesitas. Revisa el detalle para ver todo lo que incluye.")}

            {isLoading && programs.length === 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[0, 1, 2].map(i => (
                  <div key={i} className="h-64 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 animate-pulse" />
                ))}
              </div>
            ) : programs.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-zinc-400">Aún no hay programas publicados.</p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {programs.map((p, i) => {
                  const list = coursesByService.get(p.id) || [];
                  return (
                    <motion.article
                      key={p.id}
                      {...reveal}
                      transition={reduceMotion ? undefined : { duration: 0.5, delay: Math.min(i, 5) * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      className="group flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200/80 dark:border-zinc-800 p-6 hover:shadow-xl hover:shadow-black/5 hover:-translate-y-0.5 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${cl.lightBg}`}>
                          <Layers className="w-5 h-5" />
                        </span>
                        {list.length > 0 && (
                          <span className="text-xs font-semibold text-gray-500 dark:text-zinc-400">
                            {list.length} {list.length === 1 ? 'curso' : 'cursos'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-5 text-lg font-black tracking-tight text-gray-900 dark:text-white">{prettyName(p.nombre)}</h3>
                      <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                        {isEmptyText(p.descripcion)
                          ? list.length > 0
                            ? `Incluye ${list.slice(0, 3).map(c => prettyName(c.nombre)).join(', ')}${list.length > 3 ? ' y más' : ''}.`
                            : 'Consulta el detalle de este programa en secretaría.'
                          : p.descripcion}
                      </p>
                      {list.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {list.slice(0, 4).map(c => (
                            <span key={c.id} className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300">
                              {prettyName(c.nombre)}
                            </span>
                          ))}
                          {list.length > 4 && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-gray-500 dark:text-zinc-400">+{list.length - 4}</span>
                          )}
                        </div>
                      )}
                      <div className="mt-auto pt-6 flex items-center justify-between gap-3">
                        {programMeta(p)}
                        <button
                          type="button"
                          onClick={() => setOpenProgram(p)}
                          className={`shrink-0 inline-flex items-center gap-1 text-sm font-bold ${cl.primaryText} group-hover:gap-2 transition-all`}
                          aria-label={`Ver detalle de ${prettyName(p.nombre)}`}
                        >
                          Detalle <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ============================== CURSOS ============================== */}
        {sortedCourses.length > 0 && (
          <section id="cursos" className="scroll-mt-20 py-20 sm:py-24">
            <div className="max-w-6xl mx-auto px-5">
              {sectionHeader("Cursos", "Lo que vas a aprender", "Nuestro catálogo de cursos. Cada uno indica en qué programas se dicta.")}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleCourses.map(c => {
                  const inPrograms = servicesByCourse.get(c.id) || [];
                  return (
                    <motion.div
                      key={c.id}
                      {...reveal}
                      className="flex gap-3 p-4 rounded-xl border border-gray-100 dark:border-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900/60 transition-colors"
                    >
                      <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${cl.lightBg}`}>
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white">{prettyName(c.nombre)}</h3>
                        {!isEmptyText(c.descripcion) && (
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">{c.descripcion}</p>
                        )}
                        {inPrograms.length > 0 && (
                          <p className="mt-1.5 text-[11px] text-gray-400 dark:text-zinc-500">
                            En: {inPrograms.map(s => prettyName(s.nombre)).join(' · ')}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              {sortedCourses.length > 12 && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCourses(v => !v)}
                    className="px-5 py-2.5 rounded-xl text-sm font-bold border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    {showAllCourses ? 'Ver menos' : `Ver los ${sortedCourses.length} cursos`}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================== METODOLOGÍA ============================== */}
        <section id="metodologia" className="scroll-mt-20 py-20 sm:py-24 bg-gray-50/70 dark:bg-zinc-900/40 border-y border-gray-100 dark:border-zinc-800/70">
          <div className="max-w-6xl mx-auto px-5">
            {sectionHeader("Metodología", "Seguimiento real, no solo clases", "Usamos nuestra propia plataforma para que cada avance quede registrado.")}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {methodology.map(m => (
                <motion.div key={m.title} {...reveal} className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200/80 dark:border-zinc-800">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${cl.lightBg}`}>
                    <m.icon className="w-5 h-5" />
                  </span>
                  <h3 className="mt-5 font-bold text-gray-900 dark:text-white">{m.title}</h3>
                  <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">{m.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================== MATRÍCULA ============================== */}
        <section id="matricula" className="scroll-mt-20 py-20 sm:py-24">
          <div className="max-w-6xl mx-auto px-5 grid lg:grid-cols-2 gap-12 items-start">
            <motion.div {...reveal}>
              <span className={`text-xs font-bold uppercase tracking-[0.2em] ${cl.primaryText}`}>Matrícula</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">Matricularte es simple</h2>
              <ol className="mt-8 space-y-6">
                {steps.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-black text-white ${cl.primaryBg}`}>{i + 1}</span>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">{s.title}</h3>
                      <p className="mt-1 text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">{s.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </motion.div>

            <motion.div {...reveal} className="rounded-3xl p-8 bg-gray-900 dark:bg-zinc-950 text-white border border-gray-800 dark:border-zinc-800 relative overflow-hidden">
              <div className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-40 bg-gradient-to-br ${cl.gradient}`} aria-hidden="true" />
              <div className="relative">
                <h3 className="text-2xl font-black tracking-tight">¿Tienes dudas sobre la matrícula?</h3>
                <p className="mt-2 text-sm text-gray-300">Te orientamos para elegir el programa adecuado.</p>

                {hasContact ? (
                  <ul className="mt-6 space-y-3 text-sm">
                    {LANDING_CONTACT.telefono && (
                      <li className="flex items-center gap-3"><Phone className="w-4 h-4 text-gray-400" /> {LANDING_CONTACT.telefono}</li>
                    )}
                    {LANDING_CONTACT.email && (
                      <li className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <a href={`mailto:${LANDING_CONTACT.email}`} className="hover:underline">{LANDING_CONTACT.email}</a>
                      </li>
                    )}
                    {LANDING_CONTACT.direccion && (
                      <li className="flex items-center gap-3"><MapPin className="w-4 h-4 text-gray-400" /> {LANDING_CONTACT.direccion}</li>
                    )}
                    {LANDING_CONTACT.horario && (
                      <li className="flex items-center gap-3"><Clock className="w-4 h-4 text-gray-400" /> {LANDING_CONTACT.horario}</li>
                    )}
                  </ul>
                ) : (
                  <p className="mt-6 text-sm text-gray-300 leading-relaxed">
                    Acércate a nuestra secretaría con el DNI del estudiante y te ayudamos a completar la matrícula.
                  </p>
                )}

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  {generalWhatsapp && (
                    <a
                      href={generalWhatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" /> Escríbenos por WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => scrollToId('programas')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/15 text-white transition-colors"
                  >
                    Revisar programas
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ============================== NOVEDADES ============================== */}
        {latestNews.length > 0 && (
          <section id="novedades" className="scroll-mt-20 py-20 sm:py-24 bg-gray-50/70 dark:bg-zinc-900/40 border-t border-gray-100 dark:border-zinc-800/70">
            <div className="max-w-6xl mx-auto px-5">
              {sectionHeader("Novedades", "Lo último en ENLACEC")}
              <div className="grid md:grid-cols-3 gap-5">
                {latestNews.map(n => (
                  <motion.article key={n.id} {...reveal} className="rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-gray-200/80 dark:border-zinc-800 flex flex-col">
                    {n.imageUrl ? (
                      <img src={n.imageUrl} alt="" loading="lazy" className="w-full h-44 object-cover" />
                    ) : (
                      <div className={`h-24 flex items-center justify-center ${cl.lightBg}`}>
                        <Newspaper className="w-7 h-7" />
                      </div>
                    )}
                    <div className="p-5">
                      {n.date && <p className="text-xs text-gray-500 dark:text-zinc-400">{n.date}</p>}
                      <h3 className="mt-1 font-bold text-gray-900 dark:text-white">{n.titulo || n.title}</h3>
                      {n.content && <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400 line-clamp-3">{n.content}</p>}
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ============================== FOOTER ============================== */}
      <footer className="border-t border-gray-100 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-50 dark:bg-zinc-800 ring-1 ring-gray-200 dark:ring-zinc-700">
              <EnlaceCIcon className="w-4 h-4" />
            </span>
            <span className="text-sm text-gray-500 dark:text-zinc-400">
              © {new Date().getFullYear()} Academia ENLACEC
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
            {navLinks.map(l => (
              <button key={l.id} type="button" onClick={() => scrollToId(l.id)} className="text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white">
                {l.label}
              </button>
            ))}
            <button type="button" onClick={onStartLogin} className={`font-semibold ${cl.primaryText} hover:underline`}>
              Acceso para docentes y administración
            </button>
          </div>
        </div>
      </footer>

      {/* ============================== PROGRAM DETAIL ============================== */}
      <Modal
        open={!!openProgram}
        onClose={() => setOpenProgram(null)}
        title={openProgram ? prettyName(openProgram.nombre) : ''}
        subtitle={openProgram && !isEmptyText(openProgram.descripcion) ? openProgram.descripcion : undefined}
        icon={<Layers className="w-5 h-5" />}
        size="md"
        footer={
          openProgram ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 w-full">
              {programMeta(openProgram)}
              {whatsappLink(`Hola, quisiera información sobre el programa ${prettyName(openProgram.nombre)}.`) ? (
                <a
                  href={whatsappLink(`Hola, quisiera información sobre el programa ${prettyName(openProgram.nombre)}.`)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white"
                >
                  <MessageCircle className="w-4 h-4" /> Consultar matrícula
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpenProgram(null);
                    setTimeout(() => scrollToId('matricula'), 200);
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white ${cl.primaryBg} ${cl.primaryHoverBg}`}
                >
                  Cómo matricularme <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : undefined
        }
      >
        {openProgram && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-3">
              Cursos incluidos ({(coursesByService.get(openProgram.id) || []).length})
            </h4>
            {(coursesByService.get(openProgram.id) || []).length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-zinc-400">Consulta en secretaría los cursos de este programa.</p>
            ) : (
              <ul className="grid sm:grid-cols-2 gap-2">
                {(coursesByService.get(openProgram.id) || []).map(c => (
                  <li key={c.id} className="flex gap-2.5 p-3 rounded-xl bg-gray-50 dark:bg-zinc-800/60">
                    <BookOpen className={`w-4 h-4 mt-0.5 shrink-0 ${cl.primaryText}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{prettyName(c.nombre)}</p>
                      {!isEmptyText(c.descripcion) && <p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">{c.descripcion}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
