import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Clock, BookOpen, Award, CheckCircle2, Play, ShieldCheck, ClipboardList, AlertTriangle, BadgeCheck, ArrowLeft } from "lucide-react";
import {
  IconPlaySolid,
  IconAlertCircle,
  IconCheckCircle,
  IconLock,
} from "./icons.jsx";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import { obtenerImagenCurso } from "../data/imagenesCursos";
import CertificadoDescarga from "./CertificadoDescarga";
import {
  construirDatosCertificadoDesdeCurso,
  construirFirmaUrlCertificado,
} from "../utils/certificadoData";
import { useAuth } from "../context/AuthContext";

const toTitleCase = (texto = "") =>
  texto ? texto.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const CONTENIDO_POR_CURSO = {
  "INDUCCION HOMBRE NUEVO": {
    aprendizajes: [
      "Identificar peligros y evaluar riesgos en el área de trabajo mediante la metodología IPERC.",
      "Aplicar correctamente el EPP según el tipo de actividad y zona de trabajo.",
      "Reportar accidentes e incidentes siguiendo el procedimiento establecido en el RISST.",
      "Actuar ante emergencias usando el plan de contingencias y el mapa de riesgos.",
    ],
    temas: [
      { label: "Seguridad", icon: ShieldCheck },
      { label: "EPP", icon: BadgeCheck },
      { label: "Emergencias", icon: AlertTriangle },
      { label: "Procedimientos", icon: ClipboardList },
    ],
  },
  "TRABAJO EN ALTURA": {
    aprendizajes: [
      "Aplicar los procedimientos obligatorios para trabajos en altura.",
      "Seleccionar y verificar el EPP específico antes de cada tarea.",
      "Implementar los controles operativos que reducen el riesgo de caída.",
      "Activar el plan de rescate ante una emergencia en altura.",
    ],
    temas: [
      { label: "Procedimientos", icon: ClipboardList },
      { label: "Controles", icon: ShieldCheck },
      { label: "Rescate", icon: AlertTriangle },
      { label: "EPP", icon: BadgeCheck },
    ],
  },
  "TRABAJO EN CALIENTE": {
    aprendizajes: [
      "Identificar los peligros y riesgos específicos del trabajo con llama o calor.",
      "Gestionar los requisitos documentarios antes de iniciar la actividad.",
      "Aplicar el EPP específico y los controles para actividades con fuego.",
      "Cumplir con las responsabilidades de cada involucrado en la operación.",
    ],
    temas: [
      { label: "Peligros", icon: AlertTriangle },
      { label: "Documentación", icon: ClipboardList },
      { label: "Controles", icon: ShieldCheck },
      { label: "Responsabilidades", icon: BadgeCheck },
    ],
  },
  "ZANJA Y EXCAVACION": {
    aprendizajes: [
      "Aplicar los conceptos básicos de seguridad en trabajos de zanja y excavación.",
      "Gestionar la interacción segura entre operadores de maquinaria y personal de pie.",
      "Verificar los requisitos documentarios obligatorios antes de iniciar la tarea.",
      "Implementar controles operacionales y EPP específicos para la actividad.",
    ],
    temas: [
      { label: "Seguridad", icon: ShieldCheck },
      { label: "Interacción H-M", icon: AlertTriangle },
      { label: "Documentación", icon: ClipboardList },
      { label: "Controles", icon: BadgeCheck },
    ],
  },
  RITRAN: {
    aprendizajes: [
      "Conocer las responsabilidades del conductor u operador según normativa.",
      "Aplicar las normas básicas para una conducción segura dentro y fuera de planta.",
      "Completar el check list de preúso del vehículo antes de cada operación.",
      "Cumplir con la escala de sanciones y el acuerdo de proveedores vigente.",
    ],
    temas: [
      { label: "Conducción segura", icon: ShieldCheck },
      { label: "Procedimientos", icon: ClipboardList },
      { label: "Prevención", icon: AlertTriangle },
      { label: "Cumplimiento", icon: BadgeCheck },
    ],
  },
};

const toSentenceCase = (texto = "") => {
  if (!texto) return "";
  const s = texto.trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function SkeletonDetalle() {
  return (
    <div className="animate-pulse space-y-4 text-slate-100">
      <div className="h-4 w-48 rounded bg-slate-700/60" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-6">
          <div className="aspect-video w-full rounded-3xl bg-slate-800/60" />
        </div>
        <div className="w-full space-y-3 rounded-3xl border border-white/10 bg-slate-900/60 p-5 lg:w-[332px]">
          <div className="h-5 w-32 rounded bg-slate-700/60" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="h-4 w-24 rounded bg-slate-700/50" />
              <div className="h-4 w-16 rounded bg-slate-700/50" />
            </div>
          ))}
          <div className="mt-4 h-10 w-full rounded-xl bg-slate-700/60" />
        </div>
      </div>
      <div className="h-8 w-3/4 rounded bg-slate-700/60" />
      <div className="h-4 w-full rounded bg-slate-700/40" />
    </div>
  );
}

function CursoDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [certificadoData, setCertificadoData] = useState(null);
  const [error, setError] = useState("");

  const { user, refreshUser } = useAuth();

  const haPasadoFecha = useMemo(() => {
    if (!user?.fechaInduccion) return false;
    const [year, month, day] = user.fechaInduccion
      .split("T")[0]
      .split("-")
      .map(Number);
    const limiteInduccion = new Date(year, month - 1, day, 23, 59, 59, 999);
    return new Date() > limiteInduccion;
  }, [user?.fechaInduccion]);

  useEffect(() => {
    const cargarCurso = async () => {
      try {
        if (!user?.dni || !user?.fechaInduccion) {
          setError("No se encontró un usuario válido en sesión.");
          return;
        }

        // Refrescar datos del usuario para obtener la fechaInduccion más reciente
        // del API (cubre el caso de re-programación con distinta razón social).
        const userActualizado = await refreshUser();
        const userFinal = userActualizado || user;

        const data = await getCursosUsuario({
          dni: userFinal.dni,
          fecha: userFinal.fechaInduccion.split("T")[0],
        });
        const cursoEncontrado = Array.isArray(data)
          ? data.find((c) => String(c.idCurso) === String(id))
          : null;
        setCurso(cursoEncontrado || null);
      } catch (err) {
        setError(err.message || "No se pudo cargar el curso.");
      } finally {
        setLoading(false);
      }
    };
    cargarCurso();
  }, [id, user?.dni, user?.fechaInduccion]);

  const aprobado = useMemo(() => {
    const estadoCurso = String(
      curso?.estadoCurso ?? curso?.estado ?? curso?.estadoCabecera ?? "",
    ).trim().toUpperCase();
    const estadoContenido = String(curso?.contenidos?.[0]?.estado ?? "")
      .trim().toUpperCase();
    return (
      estadoCurso === "APROBADO" ||
      estadoCurso === "FINALIZADO" ||
      estadoContenido === "APROBADO" ||
      estadoContenido === "FINALIZADO"
    );
  }, [curso]);

  const contenidoPrincipal = curso?.contenidos?.[0];

  const duracionTotal = useMemo(() => {
    const contenidos = curso?.contenidos || [];
    const totalSegundos = contenidos.reduce((acc, contenido) => {
      const duracion = contenido.duracion || "00:00:00";
      const partes = duracion.split(":").map(Number);
      if (partes.length !== 3 || partes.some(Number.isNaN)) return acc;
      const [hh, mm, ss] = partes;
      return acc + hh * 3600 + mm * 60 + ss;
    }, 0);
    const horas = Math.floor(totalSegundos / 3600);
    const minutos = Math.floor((totalSegundos % 3600) / 60);
    const segundos = totalSegundos % 60;
    if (horas > 0) return `${horas}h ${minutos}m`;
    if (minutos > 0) return `${minutos}m ${segundos > 0 ? `${segundos}s` : ""}`.trim();
    return `${segundos}s`;
  }, [curso]);

  const handleVerCertificado = () => {
    const datosApi = construirDatosCertificadoDesdeCurso(curso, [user]);
    const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
    const firmaUrl = construirFirmaUrlCertificado({
      apiBase,
      hojaPath: datosApi.hojaPath,
      dni: datosApi.dni,
      endpoint: "getfirma",
    });
    const esRitran = curso?.curso?.toUpperCase().trim() === "RITRAN";
    setCertificadoData({
      usuario: datosApi.usuario,
      dni: datosApi.dni,
      fecha: datosApi.fecha,
      hora: datosApi.hora,
      cursoNombre: curso?.curso || "",
      firmaUrl,
      qrId: datosApi.qrId,
      fechaCapacitacion: datosApi.fechaCapacitacion,
      razonSocial: datosApi.razonSocial,
      empresaCapacitacion: datosApi.empresaCapacitacion,
      sedeCapacitacion: datosApi.sedeCapacitacion,
      cursoAnexos: esRitran ? (curso?.contenidos?.[0]?.anexos || []) : [],
      user,
    });
  };

  if (loading) return <SkeletonDetalle />;

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center text-slate-300">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-500/30 bg-rose-950/50">
          <IconAlertCircle className="h-7 w-7 text-rose-400" />
        </div>
        <p className="text-base font-semibold text-rose-300">{error}</p>
        <Link
          to="/dashboard/cursos"
          className="mt-2 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10"
        >
          <ArrowLeft size={15} /> Volver a cursos
        </Link>
      </div>
    );
  }

  if (!curso) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center text-slate-300">
        <p className="text-base font-semibold">Curso no encontrado.</p>
        <Link
          to="/dashboard/cursos"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10"
        >
          <ArrowLeft size={15} /> Volver a cursos
        </Link>
      </div>
    );
  }

  const tieneContenido = (curso?.contenidos?.length || 0) > 0;
  const iniciarCurso = () => navigate(`/dashboard/cursos/${curso.idCurso}/leccion/0`);
  const nombreCurso = toTitleCase(curso.curso);

  const contenidoCurso = CONTENIDO_POR_CURSO[curso?.curso?.toUpperCase().trim()] ?? {
    aprendizajes: [
      `Comprender los fundamentos de ${nombreCurso}.`,
      "Aplicar buenas prácticas en escenarios reales de trabajo.",
      "Tomar decisiones seguras siguiendo procedimientos claros.",
      "Evaluar riesgos y responder ante situaciones críticas.",
    ],
    temas: [
      { label: "Seguridad", icon: ShieldCheck },
      { label: "Procedimientos", icon: ClipboardList },
      { label: "Prevención", icon: AlertTriangle },
      { label: "Cumplimiento", icon: BadgeCheck },
    ],
  };
  const { aprendizajes, temas } = contenidoCurso;

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 text-slate-100">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <Link
          to="/dashboard/cursos"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-200"
        >
          <ArrowLeft size={14} />
          Cursos
        </Link>
        <span aria-hidden="true" className="text-slate-600">/</span>
        <span className="max-w-[30ch] truncate text-sky-300">{nombreCurso}</span>
      </nav>

      {/* Alerta vencimiento */}
      {haPasadoFecha && !aprobado && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          <IconAlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>Curso inhabilitado por fecha vencida. Comuníquese con el administrador.</span>
        </div>
      )}

      {/* ── Layout: hero + sidebar ── */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">

        {/* Columna izquierda: solo hero */}
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-3xl border border-white/10">
          <img
            src={obtenerImagenCurso(curso.curso)}
            className="aspect-video w-full object-cover"
            alt={`Portada del curso ${nombreCurso}`}
            width="1920"
            height="1080"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
            <h1
              className="text-xl font-extrabold leading-tight text-white sm:text-2xl md:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {nombreCurso}
            </h1>
            {/* Botones sobre la imagen — solo md+ */}
            <div className="mt-4 hidden gap-2 md:flex">
              {aprobado ? (
                <>
                  <button
                    type="button"
                    onClick={handleVerCertificado}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-600/90 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-emerald-500"
                  >
                    <IconCheckCircle size={17} /> Ver Constancia
                  </button>
                  <button
                    type="button"
                    onClick={iniciarCurso}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                  >
                    <IconPlaySolid size={17} /> Ver contenido
                  </button>
                </>
              ) : haPasadoFecha ? (
                <span className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/70 px-5 py-2.5 text-sm font-semibold text-red-300 backdrop-blur-sm">
                  <IconLock size={16} /> Inhabilitado
                </span>
              ) : (
                <button
                  type="button"
                  onClick={tieneContenido ? iniciarCurso : undefined}
                  disabled={!tieneContenido}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold backdrop-blur-sm transition ${
                    tieneContenido
                      ? "cursor-pointer border border-sky-400/40 bg-sky-500/90 text-white hover:bg-sky-400"
                      : "cursor-not-allowed border border-slate-600 bg-slate-800/70 text-slate-400 opacity-50"
                  }`}
                >
                  <Play size={16} fill="currentColor" /> Empezar curso
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar derecha */}
        <aside className="w-full shrink-0 lg:sticky lg:top-4 lg:w-[332px] lg:self-start">
          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-sm">
            <h3 className="mb-4 text-base font-bold text-slate-100">El curso incluye</h3>
            <ul className="flex flex-col divide-y divide-white/5">
              <li className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2.5 text-sm text-slate-400">
                  <Clock size={15} className="shrink-0 text-sky-400" />
                  Duración
                </span>
                <span className="text-sm font-semibold text-slate-200">{duracionTotal}</span>
              </li>
              {contenidoPrincipal?.cantPreguntas != null && (
                <li className="flex items-center justify-between py-3">
                  <span className="flex items-center gap-2.5 text-sm text-slate-400">
                    <BookOpen size={15} className="shrink-0 text-violet-400" />
                    Preguntas
                  </span>
                  <span className="text-sm font-semibold text-slate-200">
                    {contenidoPrincipal.cantPreguntas}
                  </span>
                </li>
              )}
              <li className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2.5 text-sm text-slate-400">
                  <Award size={15} className="shrink-0 text-amber-400" />
                  Constancia
                </span>
                <span className="text-sm font-semibold text-slate-200">Al aprobar</span>
              </li>
              {aprobado && (
                <li className="flex items-center justify-between py-3">
                  <span className="flex items-center gap-2.5 text-sm text-slate-400">
                    <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                    Estado
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-400">
                    <IconCheckCircle size={14} /> Aprobado
                  </span>
                </li>
              )}
            </ul>

            {/* Botones acción */}
            <div className="mt-5 flex flex-col gap-2">
              {aprobado ? (
                <>
                  <button
                    type="button"
                    onClick={handleVerCertificado}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
                  >
                    <IconCheckCircle size={17} /> Ver Constancia
                  </button>
                  <button
                    type="button"
                    onClick={iniciarCurso}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/10"
                  >
                    <IconPlaySolid size={17} /> Ver contenido
                  </button>
                </>
              ) : haPasadoFecha ? (
                <div className="rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-center text-sm text-red-200">
                  <span className="flex items-center justify-center gap-1.5 font-semibold">
                    <IconAlertCircle size={16} className="text-red-400" />
                    Inhabilitado
                  </span>
                  <p className="mt-1 text-xs leading-snug text-slate-400">
                    Comuníquese con el administrador para reprogramar.
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={tieneContenido ? iniciarCurso : undefined}
                    disabled={!tieneContenido}
                    className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      tieneContenido
                        ? "cursor-pointer border border-sky-400/50 bg-sky-500 text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400"
                        : "cursor-not-allowed border border-slate-600 bg-slate-700/60 text-slate-400 opacity-50"
                    }`}
                  >
                    <Play size={16} fill="currentColor" /> Empezar curso
                  </button>
                  {!tieneContenido && (
                    <p className="flex items-center gap-1.5 text-xs text-amber-400/80">
                      <IconAlertCircle size={13} />
                      Sin contenido cargado para este curso.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </aside>

      </div>

      {/* Descripción + Lo que aprenderás */}
      <div className="border-t border-white/8 pt-8">
        {/* Descripción — sin heading, fluye como intro */}
        <p className="max-w-2xl text-sm leading-7 text-slate-400">
          {toSentenceCase(
            curso.comentario ||
              "Este curso forma parte del programa de capacitación de Agrícola Santa Azul, orientado a reforzar las competencias del personal en materia de seguridad y procedimientos operativos."
          )}
        </p>

        {/* Lo que aprenderás — barra izquierda por ítem */}
        <div className="mt-8">
          <h2
            className="text-base font-semibold text-slate-200"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Lo que aprenderás
          </h2>
          <ul className="mt-4 space-y-2">
            {aprendizajes.map((item) => (
              <li
                key={item}
                className="border-l-2 border-sky-500/30 py-1.5 pl-4"
              >
                <span className="text-sm leading-relaxed text-slate-300">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Temas — metadata strip plana */}
      <div className="border-t border-white/8 pb-4 pt-6">
        <p className="mb-3 text-xs font-medium text-slate-500">Temas del curso</p>
        <ul className="flex flex-wrap gap-5">
          {temas.map(({ label, icon: Icon }) => (
            <li
              key={label}
              className="flex items-center gap-1.5 text-xs text-slate-400"
            >
              <Icon size={12} className="shrink-0 text-sky-500/70" />
              {label}
            </li>
          ))}
        </ul>
      </div>

      {certificadoData && (
        <CertificadoDescarga
          {...certificadoData}
          onClose={() => setCertificadoData(null)}
        />
      )}

    </div>
  );
}

export default CursoDetalle;
