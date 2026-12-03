import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  BookOpen,
  Target,
  ListOrdered,
  Lightbulb,
  PlayCircle,
  ChevronRight,
  Paperclip,
  ExternalLink,
  Download,
} from "lucide-react";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import Cuestionario from "./Cuestionario";
import CronometroCurso from "./CronometroCurso";
import CertificadoDescarga from "./CertificadoDescarga";
import { IconSpinner, IconAlertCircle, IconCheckCircle } from "./icons";
import {
  construirDatosCertificadoDesdeCurso,
  construirFirmaUrlCertificado,
} from "../utils/certificadoData";
import API from "../services/api";
import { obtenerPdfBytesDesdeServidor } from "../utils/pdfHelpers";
import { autoRellenarPDF, incrustarFirmaEnPDF } from "../utils/pdfAutoFill";
import { getDocumentoFirmado } from "../services/get/getDocumentoFirmado";
import { useAuth } from "../context/AuthContext";
import {
  clearQuizAttempts,
  getVistosByCourse,
  setVistosByCourse,
} from "../utils/sessionState";

const FlipBookPDF = lazy(() => import("./FlipBookPDF"));

const toTitleCase = (texto = "") =>
  texto ? texto.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const abrirDocumento = async (url, user, firmaUrl) => {
  try {
    const result = await obtenerPdfBytesDesdeServidor(url);
    if (!result?.bytes) throw new Error("Sin bytes");
    const filled = await autoRellenarPDF(result.bytes, user);
    let finalBytes = filled;
    if (firmaUrl) {
      try {
        const imgResp = await API.get(firmaUrl, { responseType: "arraybuffer" });
        const imgBytes = new Uint8Array(imgResp.data || []);
        const binary = Array.from(imgBytes).map((b) => String.fromCharCode(b)).join("");
        const contentType = imgResp.headers?.["content-type"] || "image/png";
        const firmaBase64 = `data:${contentType};base64,${btoa(binary)}`;
        finalBytes = await incrustarFirmaEnPDF(filled, firmaBase64);
      } catch {
        /* firma opcional */
      }
    }
    const blobUrl = URL.createObjectURL(
      new Blob([finalBytes], { type: "application/pdf" }),
    );
    const tab = window.open(blobUrl, "_blank");
    if (tab) setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch {
    window.open(url, "_blank");
  }
};

const buildAnexoUrl = (rutaServer) => {
  const apiBase = String(
    import.meta.env.VITE_PRODUCTION_BASE_URL || "",
  ).replace(/\/+$/, "");
  const fileName = String(rutaServer || "")
    .split(/[\\/]/)
    .pop();
  return fileName
    ? `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`
    : "";
};


const fmtDuracion = (dur = "00:00:00") => {
  const [hh = 0, mm = 0, ss = 0] = dur.split(":").map(Number);
  if (hh > 0) return `${hh}h ${mm}m`;
  if (mm > 0) return `${mm}m`;
  return `${ss}s`;
};

function SkeletonLeccion() {
  return (
    <div className="mx-auto grid max-w-screen-2xl animate-pulse gap-6 lg:grid-cols-[1fr_332px]">
      {/* Breadcrumb */}
      <div className="lg:col-[1/3] h-4 w-56 rounded bg-slate-700/60" />
      {/* PDF viewer */}
      <div className="aspect-video w-full rounded-2xl bg-slate-800/60" />
      {/* Sidebar */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-3 lg:row-[2/4]">
        <div className="h-5 w-36 rounded bg-slate-700/60" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-slate-700/50 shrink-0" />
            <div className="h-4 flex-1 rounded bg-slate-700/50" />
          </div>
        ))}
      </div>
      {/* Title + info */}
      <div className="space-y-3">
        <div className="h-8 w-3/4 rounded bg-slate-700/60" />
        <div className="h-4 w-full rounded bg-slate-700/40" />
        <div className="h-4 w-5/6 rounded bg-slate-700/40" />
      </div>
    </div>
  );
}

function EstadoVacio({ icono: Icono, mensaje, error = false }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center text-slate-300">
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-full border ${error ? "border-rose-500/30 bg-rose-950/50" : "border-white/10 bg-slate-800/60"}`}
      >
        <Icono
          className={`h-7 w-7 ${error ? "text-rose-400" : "text-slate-400"}`}
        />
      </div>
      <p
        className={`text-base font-semibold ${error ? "text-rose-300" : "text-slate-300"}`}
      >
        {mensaje}
      </p>
      <Link
        to="/dashboard/cursos"
        className="mt-2 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10"
      >
        <ArrowLeft size={15} /> Volver a cursos
      </Link>
    </div>
  );
}

function InfoCard({ icono, titulo, children }) {
  const [abierto, setAbierto] = useState(true);
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 p-4 sm:p-5 text-left"
      >
        <h3
          className="flex items-center gap-2 text-sm font-bold text-slate-100 sm:text-base"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {icono}
          {titulo}
        </h3>
        <ChevronRight
          size={16}
          className={`shrink-0 text-slate-500 transition-transform duration-200 ${abierto ? "rotate-90" : ""}`}
        />
      </button>
      {abierto && <div className="px-4 pb-4 sm:px-5 sm:pb-5">{children}</div>}
    </div>
  );
}

function CursoLeccion() {
  const { id, leccionId = "0" } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [videoActual, setVideoActual] = useState(0);
  const [mostrarQuiz, setMostrarQuiz] = useState(false);
  const [certificadoData, setCertificadoData] = useState(null);

  const videoTopRef = useRef(null);
  const { user, refreshUser } = useAuth();

  const haPasadoFecha = useMemo(() => {
    if (!user?.fechaInduccion) return false;
    const [year, month, day] = user.fechaInduccion
      .split("T")[0]
      .split("-")
      .map(Number);
    return new Date() > new Date(year, month - 1, day, 23, 59, 59, 999);
  }, [user?.fechaInduccion]);

  useEffect(() => {
    const cargarCurso = async () => {
      try {
        if (!user?.dni || !user?.fechaInduccion) {
          setError("No se encontró un usuario válido en sesión.");
          setLoading(false);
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

        if (cursoEncontrado) {
          const estadoCurso = String(
            cursoEncontrado.estadoCurso ??
              cursoEncontrado.estado ??
              cursoEncontrado.estadoCabecera ??
              "",
          )
            .trim()
            .toUpperCase();
          const estadoContenido = String(
            cursoEncontrado.contenidos?.[0]?.estado ?? "",
          )
            .trim()
            .toUpperCase();
          const esAprobado =
            estadoCurso === "APROBADO" ||
            estadoCurso === "FINALIZADO" ||
            estadoContenido === "APROBADO" ||
            estadoContenido === "FINALIZADO";
          const [yy, mm, dd] = userFinal.fechaInduccion
            .split("T")[0]
            .split("-")
            .map(Number);
          const fechaVencida =
            new Date() > new Date(yy, mm - 1, dd, 23, 59, 59, 999);
          if (fechaVencida && !esAprobado) {
            setError(
              "Inhabilitado. Comuníquese con el administrador para reprogramar.",
            );
            setLoading(false);
            return;
          }
        }
        setCurso(cursoEncontrado || null);
      } catch (err) {
        setError(err.message || "No se pudo cargar el curso.");
      } finally {
        setLoading(false);
      }
    };
    cargarCurso();
  }, [id, user?.dni, user?.fechaInduccion, haPasadoFecha]);

  const contenidos = curso?.contenidos || [];
  const indiceLeccion = Number.parseInt(leccionId, 10);
  const indiceInicial = Number.isNaN(indiceLeccion)
    ? 0
    : Math.min(Math.max(indiceLeccion, 0), Math.max(contenidos.length - 1, 0));

  useEffect(() => {
    setVideoActual(indiceInicial);
  }, [indiceInicial]);

  const contenidoActual = contenidos[videoActual] || {
    id: 0,
    titulo: "Contenido no disponible",
    duracion: "00:00:00",
    pdf: "/pdf/documento.pdf",
    preguntas: [],
  };

  const contenidoPrincipal = contenidos[0];
  const tienePreguntas = (contenidoPrincipal?.preguntas?.length || 0) > 0;

  const aprobado = useMemo(() => {
    if (!curso) return false;
    const estadoCurso = String(
      curso?.estadoCurso ?? curso?.estado ?? curso?.estadoCabecera ?? "",
    )
      .trim()
      .toUpperCase();
    const estadoContenido = String(curso?.contenidos?.[0]?.estado ?? "")
      .trim()
      .toUpperCase();
    return (
      estadoCurso === "APROBADO" ||
      estadoCurso === "FINALIZADO" ||
      estadoContenido === "APROBADO" ||
      estadoContenido === "FINALIZADO"
    );
  }, [id, curso]);

  const [vistos, setVistos] = useState(() => getVistosByCourse(id));
  useEffect(() => {
    setVistos(getVistosByCourse(id));
  }, [id]);

  const cursoCompleto =
    contenidos.length > 0 && contenidos.every((c) => vistos.has(c.id));

  const prevCursoCompleto = useRef(false);
  useEffect(() => {
    if (cursoCompleto && !prevCursoCompleto.current && id)
      clearQuizAttempts(id);
    prevCursoCompleto.current = cursoCompleto;
  }, [cursoCompleto, id]);

  const totalSegundos = useMemo(
    () =>
      contenidos.reduce((acc, c) => {
        const [hh = 0, mm = 0, ss = 0] = (c.duracion || "00:00:00")
          .split(":")
          .map(Number);
        return [hh, mm, ss].some(Number.isNaN)
          ? acc
          : acc + hh * 3600 + mm * 60 + ss;
      }, 0),
    [contenidos],
  );

  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const duracionTotal = horas > 0 ? `${horas}h ${minutos}m` : `${minutos}m`;
  const tieneDuracion = totalSegundos > 0;

  const vistosCount = contenidos.filter((c) => vistos.has(c.id)).length;
  const progresoPorc =
    contenidos.length > 0
      ? Math.round((vistosCount / contenidos.length) * 100)
      : 0;

  const handleVerCertificado = () => {
    const datosApi = construirDatosCertificadoDesdeCurso(curso, [user]);
    const apiBase = String(
      import.meta.env.VITE_PRODUCTION_BASE_URL || "",
    ).replace(/\/+$/, "");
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
      idCabecera: curso?.idCabecera ?? curso?.idCodCab ?? curso?.qr ?? curso?.id ?? null,
      cursoAnexos: esRitran ? curso?.contenidos?.[0]?.anexos || [] : [],
      vehiculo: curso?.vehiculo || "",
      user,
    });
  };

  const obtenerResumenLeccion = (tituloLeccion, nombreCurso) => {
    const t = (tituloLeccion || "").toLowerCase();
    if (
      t.includes("bienvenida") ||
      t.includes("introducción") ||
      t.includes("objetivo")
    )
      return "Presenta el contexto inicial, objetivos de aprendizaje y recomendaciones para avanzar en el curso.";
    if (
      t.includes("reglamento") ||
      t.includes("normativa") ||
      t.includes("permiso")
    )
      return "Explica las reglas clave, criterios de cumplimiento y controles que debes aplicar durante la actividad.";
    if (t.includes("inspección") || t.includes("uso") || t.includes("epp"))
      return "Describe la preparación previa, la verificación de condiciones y el uso correcto de los elementos de seguridad.";
    if (
      t.includes("emergencia") ||
      t.includes("rescate") ||
      t.includes("evacuación")
    )
      return "Detalla el protocolo de respuesta, roles del equipo y acciones para actuar de forma segura ante incidentes.";
    return `Lección enfocada en ${tituloLeccion.toLowerCase()} dentro del curso ${nombreCurso.toLowerCase()}, con aplicación práctica en el trabajo diario.`;
  };

  const marcarTodoVisto = useCallback(() => {
    const todosIds = contenidos.map((c) => c.id);
    setVistos(new Set(todosIds));
    setVistosByCourse(id, todosIds);
  }, [contenidos, id]);

  useEffect(() => {
    if (!videoTopRef.current) return;
    const target = videoTopRef.current;
    const scrollContainer = target.closest(".overflow-y-auto");
    const headerOffset = 90;
    if (scrollContainer) {
      const targetTop =
        target.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top;
      scrollContainer.scrollTo({
        top: Math.max(0, scrollContainer.scrollTop + targetTop - headerOffset),
        behavior: "auto",
      });
      return;
    }
    const absoluteTop = window.scrollY + target.getBoundingClientRect().top;
    window.scrollTo({
      top: Math.max(0, absoluteTop - headerOffset),
      behavior: "auto",
    });
  }, [indiceInicial, id]);

  if (loading) return <SkeletonLeccion />;

  if (error)
    return <EstadoVacio icono={IconAlertCircle} mensaje={error} error />;

  if (!curso)
    return <EstadoVacio icono={BookOpen} mensaje="Curso no encontrado." />;

  const nombreCurso = toTitleCase(curso.curso);
  const tituloLeccion = toTitleCase(contenidoActual.titulo);
  const resumenLeccion = obtenerResumenLeccion(
    contenidoActual.titulo,
    curso.curso,
  );

  const objetivosLeccion = [
    `Comprender ${tituloLeccion.toLowerCase()} en el contexto de ${nombreCurso.toLowerCase()}.`,
    `Aplicar controles de ${(curso?.categoria || "seguridad").toLowerCase()} con enfoque ${(curso?.nivel || "básico").toLowerCase()}.`,
    "Identificar buenas prácticas para ejecutar la actividad de forma segura.",
    "Preparar la siguiente lección con una base operativa clara.",
  ];

  const flujoLeccion = [
    "Revisar el contexto y los riesgos principales de la actividad.",
    "Aplicar el procedimiento recomendado paso a paso.",
    "Validar criterios de seguridad y cumplimiento.",
    "Cerrar con un checklist práctico para ejecución en campo.",
  ];

  let firmaUrlAnexos = null;
  let dniAnexos = null;
  const idCabecera = curso?.idCabecera ?? curso?.idCodCab ?? curso?.qr ?? null;
  if (curso && user) {
    const _apiBase = String(
      import.meta.env.VITE_PRODUCTION_BASE_URL || "",
    ).replace(/\/+$/, "");
    const _datos = construirDatosCertificadoDesdeCurso(curso, [user]);
    dniAnexos = _datos.dni;
    firmaUrlAnexos = construirFirmaUrlCertificado({
      apiBase: _apiBase,
      hojaPath: _datos.hojaPath,
      dni: _datos.dni,
      endpoint: "getfirma",
    });
  }

  return (
    <div className="mx-auto grid max-w-screen-2xl gap-6 text-slate-100 lg:grid-cols-[1fr_332px]">
      {/* ── Breadcrumb ── */}
      <nav
        ref={videoTopRef}
        className="lg:col-[1/3] flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400"
      >
        <Link
          to="/dashboard/cursos"
          className="inline-flex shrink-0 items-center gap-1.5 transition-colors hover:text-slate-200"
        >
          <ArrowLeft size={14} /> Cursos
        </Link>
        {/* segmento del curso — oculto en pantallas muy pequeñas */}
        <span className="text-slate-600 hidden sm:inline">/</span>
        <Link
          to={`/dashboard/cursos/${id}`}
          className="hidden sm:inline max-w-[18ch] truncate transition-colors hover:text-slate-200"
        >
          {nombreCurso}
        </Link>
        <span className="text-slate-600">/</span>
        <span className="max-w-[22ch] truncate text-sky-300 sm:max-w-[18ch]">
          {tituloLeccion}
        </span>
      </nav>

      {/* ── Visor PDF ── */}
      <div className="order-1 lg:order-none lg:col-[1/2] overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl">
        <Suspense
          fallback={
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
              <IconSpinner size={4} className="text-sky-400" />
              <p className="text-sm font-semibold">Cargando visor de PDF...</p>
            </div>
          }
        >
          <FlipBookPDF key={contenidoActual.pdf} pdfUrl={contenidoActual.pdf} />
        </Suspense>
      </div>

      {/* ── Sidebar: contenido del curso ── */}
      <aside className="order-2 lg:order-none lg:col-[2/3] lg:row-span-3 lg:sticky lg:top-4 lg:self-start flex flex-col gap-4">
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-sm">
          {/* Encabezado sidebar */}
          <div className="mb-1 flex items-center justify-between">
            <h2
              className="text-base font-bold text-slate-100"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Contenido del curso
            </h2>
            <span className="text-xs text-slate-400">
              {vistosCount}/{contenidos.length}
            </span>
          </div>

          {/* Barra de progreso */}
          {!aprobado && contenidos.length > 0 && (
            <div className="mb-4 mt-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/60">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-500 transition-all duration-500"
                  style={{ width: `${progresoPorc}%` }}
                />
              </div>
              <p className="mt-1 text-right text-[11px] text-slate-500">
                {progresoPorc}% completado
              </p>
            </div>
          )}

          {/* Lista de lecciones */}
          {aprobado ? (
            <ul className="flex flex-col gap-1">
              {contenidos.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setVideoActual(i)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                      videoActual === i
                        ? "border border-sky-400/30 bg-sky-500/10 text-sky-200"
                        : "border border-transparent text-slate-300 hover:bg-slate-800/60"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        videoActual === i
                          ? "bg-sky-500 text-white"
                          : "bg-slate-700/60 text-slate-400"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="flex-1 leading-snug">
                      {toTitleCase(c.titulo)}
                    </span>
                    <CheckCircle2
                      size={14}
                      className="shrink-0 text-emerald-400"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="flex flex-col gap-1">
              {contenidos.map((c, i) => {
                const visto = vistos.has(c.id);
                const activo = videoActual === i;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setVideoActual(i)}
                      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                        activo
                          ? "border border-sky-400/30 bg-sky-500/10 text-sky-200"
                          : "border border-transparent text-slate-300 hover:bg-slate-800/60"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                          visto
                            ? "bg-emerald-600/80 text-white"
                            : activo
                              ? "bg-sky-500 text-white"
                              : "bg-slate-700/60 text-slate-400"
                        }`}
                      >
                        {visto ? <CheckCircle2 size={13} /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug line-clamp-2">
                          {toTitleCase(c.titulo)}
                        </p>
                        {c.duracion && c.duracion !== "00:00:00" && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock size={10} /> {fmtDuracion(c.duracion)}
                          </p>
                        )}
                      </div>
                      {activo && (
                        <ChevronRight
                          size={14}
                          className="shrink-0 text-sky-400"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Acción principal */}
          {!aprobado && (
            <div className="mt-5 border-t border-white/8 pt-4">
              {contenidos.length === 0 ||
              (!tieneDuracion && !tienePreguntas) ? (
                <p className="rounded-xl border border-slate-700/60 bg-slate-900/70 px-4 py-3 text-center text-sm text-slate-400">
                  Sin contenido disponible.
                </p>
              ) : cursoCompleto ? (
                tienePreguntas ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/dashboard/cursos/${id}/formulario`, {
                        replace: true,
                      })
                    }
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
                  >
                    <PlayCircle size={16} /> Ir a la evaluación
                  </button>
                ) : (
                  <p className="rounded-xl border border-slate-700/60 bg-slate-900/70 px-4 py-3 text-center text-sm text-slate-400">
                    Sin preguntas disponibles.
                  </p>
                )
              ) : tieneDuracion ? (
                <CronometroCurso
                  segundos={totalSegundos}
                  id={id}
                  onFin={marcarTodoVisto}
                />
              ) : (
                <p className="rounded-xl border border-slate-700/60 bg-slate-900/70 px-4 py-3 text-center text-sm text-slate-400">
                  Sin contenido disponible.
                </p>
              )}

              {!cursoCompleto && tieneDuracion && (
                <p className="mt-3 text-center text-[11px] leading-snug text-slate-500">
                  Lee todos los PDFs y espera el cronómetro para desbloquear la
                  evaluación.
                </p>
              )}
            </div>
          )}

          {aprobado && (
            <div className="mt-5 border-t border-white/8 pt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleVerCertificado}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
              >
                <IconCheckCircle size={16} /> Ver Constancia
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── Título e info de la lección ── */}
      <div className="order-3 lg:order-none lg:col-[1/2] flex flex-col gap-5">
        {/* Título del curso */}
        <div>
          <h1
            className="text-2xl font-extrabold leading-tight text-slate-100 sm:text-3xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {tituloLeccion}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <span className="flex items-center gap-1.5">
              <BookOpen size={13} className="text-sky-400" />
              Lección {videoActual + 1} de {contenidos.length}
            </span>
            {contenidoActual.duracion &&
              contenidoActual.duracion !== "00:00:00" && (
                <span className="flex items-center gap-1.5">
                  <Clock size={13} className="text-violet-400" />
                  {fmtDuracion(contenidoActual.duracion)}
                </span>
              )}
            {contenidos[videoActual + 1] && (
              <span className="flex items-center gap-1.5 text-slate-500">
                <ChevronRight size={13} />
                Siguiente: {toTitleCase(contenidos[videoActual + 1].titulo)}
              </span>
            )}
          </div>
        </div>

        {/* Introducción */}
        <InfoCard
          icono={<Lightbulb size={16} className="shrink-0 text-amber-400" />}
          titulo="Introducción"
        >
          <p className="leading-7 text-sm text-slate-300">
            {resumenLeccion}{" "}
            {contenidoActual.duracion &&
              contenidoActual.duracion !== "00:00:00" && (
                <>
                  Duración estimada:{" "}
                  <span className="font-semibold text-slate-200">
                    {fmtDuracion(contenidoActual.duracion)}
                  </span>
                  .{" "}
                </>
              )}
            {contenidos[videoActual + 1]
              ? `A continuación: ${toTitleCase(contenidos[videoActual + 1].titulo)}.`
              : "Esta es la última lección del curso."}
          </p>
        </InfoCard>

        {/* Objetivos */}
        <InfoCard
          icono={<Target size={16} className="shrink-0 text-sky-400" />}
          titulo="Objetivos de la lección"
        >
          <ul className="flex flex-col gap-2">
            {objetivosLeccion.map((obj) => (
              <li
                key={obj}
                className="flex items-start gap-3 text-sm text-slate-300"
              >
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-sky-400"
                />
                {obj}
              </li>
            ))}
          </ul>
        </InfoCard>

        {/* Flujo recomendado */}
        <InfoCard
          icono={<ListOrdered size={16} className="shrink-0 text-violet-400" />}
          titulo="Flujo recomendado"
        >
          <ol className="flex flex-col gap-2">
            {flujoLeccion.map((paso, i) => (
              <li
                key={paso}
                className="flex items-start gap-3 text-sm text-slate-300"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-[11px] font-bold text-violet-300">
                  {i + 1}
                </span>
                {paso}
              </li>
            ))}
          </ol>
        </InfoCard>

        {/* Anexos — bloqueados hasta aprobar el curso */}
        {contenidoActual.anexos?.length > 0 && !aprobado && (
          <div className="rounded-2xl border border-dashed border-slate-700/70 px-5 py-6 text-center select-none">
            <Paperclip size={15} className="mx-auto mb-2 text-slate-600" />
            <p className="text-sm text-slate-500">
              {contenidoActual.anexos.length}{" "}
              {contenidoActual.anexos.length === 1 ? "documento disponible" : "documentos luego "} al aprobar
            </p>
          </div>
        )}

        {contenidoActual.anexos?.length > 0 && aprobado && (
          <InfoCard
            icono={<Paperclip size={16} className="shrink-0 text-orange-400" />}
            titulo="Documentos Firmados"
          >
            <ul className="flex flex-col gap-2">
              {contenidoActual.anexos.map((anexo) => {
                const url = buildAnexoUrl(anexo.rutaServer);
                const descargarDocumento = async () => {
                  try {
                    // 1. Intentar PDF ya firmado del servidor
                    const cabLimpio = String(idCabecera || "").replace(/[^0-9A-Za-z_-]/g, "");
                    const dniLimpio = String(dniAnexos || "").trim().replace(/[^0-9A-Za-z_-]/g, "");
                    const anexoNombre = String(anexo.nombreAnexo || "documento").trim().replace(/\.pdf$/i, "");
                    const fileName = cabLimpio ? `${cabLimpio}_${dniLimpio}_${anexoNombre}.pdf` : null;
                    if (fileName) {
                      try {
                        const bytes = await getDocumentoFirmado(fileName);
                        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
                        const a = document.createElement("a");
                        a.href = blobUrl;
                        a.download = fileName;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
                        return;
                      } catch {
                        /* no encontrado — regenerar */
                      }
                    }
                    // 2. Fallback: regenerar desde plantilla + firma
                    const result = await obtenerPdfBytesDesdeServidor(url);
                    if (!result?.bytes) throw new Error("Sin bytes");
                    const filled = await autoRellenarPDF(result.bytes, user);
                    let finalBytes = filled;
                    if (firmaUrlAnexos) {
                      try {
                        const imgResp = await API.get(firmaUrlAnexos, { responseType: "arraybuffer" });
                        const imgBytes = new Uint8Array(imgResp.data || []);
                        const binary = Array.from(imgBytes).map((b) => String.fromCharCode(b)).join("");
                        const contentType = imgResp.headers?.["content-type"] || "image/png";
                        const firmaBase64 = `data:${contentType};base64,${btoa(binary)}`;
                        finalBytes = await incrustarFirmaEnPDF(filled, firmaBase64);
                      } catch {
                        /* firma opcional */
                      }
                    }
                    const blobUrl = URL.createObjectURL(
                      new Blob([finalBytes], { type: "application/pdf" }),
                    );
                    const a = document.createElement("a");
                    a.href = blobUrl;
                    a.download = `${anexo.nombreAnexo || "documento"}.pdf`;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
                  } catch {
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = anexo.nombreAnexo || "documento";
                    a.click();
                  }
                };
                return (
                  <li key={anexo.id}>
                    <div className="flex items-center gap-2 rounded-xl border border-orange-400/20 bg-orange-500/5 px-4 py-3 transition hover:border-orange-400/40 hover:bg-orange-500/10">
                      <Paperclip
                        size={14}
                        className="shrink-0 text-orange-400"
                      />
                      <div className="min-w-0 flex-1 text-sm text-slate-200">
                        <p className="font-semibold leading-snug">
                          {anexo.nombreAnexo}
                        </p>
                        {anexo.comentario && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {anexo.comentario}
                          </p>
                        )}
                      </div>
                      {/* Abrir rellenado en nueva pestaña */}
                      <button
                        type="button"
                        title="Abrir documento"
                        onClick={() =>
                          abrirDocumento(url, user, firmaUrlAnexos)
                        }
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-300 cursor-pointer"
                      >
                        <ExternalLink size={14} />
                      </button>
                      {/* Descargar rellenado */}
                      <button
                        type="button"
                        title="Descargar documento"
                        onClick={descargarDocumento}
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-300 cursor-pointer"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </InfoCard>
        )}
      </div>

      {/* ── Quiz ── */}
      {mostrarQuiz && (
        <div className="lg:col-[1/3]">
          <section className="rounded-2xl border border-white/15 bg-slate-900/60 p-5 backdrop-blur-md sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3
                  className="text-base font-bold text-slate-100"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Cuestionario final
                </h3>
                <p className="text-xs text-slate-400">
                  Las preguntas se presentan en orden aleatorio
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMostrarQuiz(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800/70 cursor-pointer"
              >
                <ArrowLeft size={12} /> Volver
              </button>
            </div>
            <Cuestionario
              preguntas={contenidoPrincipal?.preguntas || []}
              notaMinima={contenidoPrincipal?.notaMinAprob}
              cursoId={id}
              onVolver={() => setMostrarQuiz(false)}
            />
          </section>
        </div>
      )}

      {certificadoData && (
        <CertificadoDescarga
          {...certificadoData}
          onClose={() => setCertificadoData(null)}
        />
      )}
    </div>
  );
}

export default CursoLeccion;
