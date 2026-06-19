import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
/* import {
  IconPlaySolid,
  IconShield,
  IconChecklist,
  IconAlertCircle,
  IconCheckCircle,
} from "./icons.jsx"; */
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import { obtenerImagenCurso } from "../data/imagenesCursos";
import Cuestionario from "./Cuestionario";
import CronometroCurso from "./CronometroCurso";
import CertificadoDescarga from "./CertificadoDescarga";

const FlipBookPDF = lazy(() => import("./FlipBookPDF"));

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

  const storedUser = JSON.parse(localStorage.getItem("user") || "null");
  const user = Array.isArray(storedUser) ? storedUser[0] : storedUser;

  const haPasadoFecha = useMemo(() => {
    if (!user?.fechaInduccion) return false;
    const [year, month, day] = user.fechaInduccion.split("T")[0].split("-").map(Number);
    const limiteInduccion = new Date(year, month - 1, day, 23, 59, 59, 999);
    return new Date() > limiteInduccion;
  }, [user?.fechaInduccion]);

  useEffect(() => {
    const cargarCurso = async () => {
      try {
        if (!user?.dni || !user?.fechaInduccion) {
          setError("No se encontró un usuario válido en sesión.");
          setLoading(false);
          return;
        }

        const data = await getCursosUsuario({
          dni: user.dni,
          fecha: user.fechaInduccion.split("T")[0],
        });

        const cursoEncontrado = Array.isArray(data)
          ? data.find((c) => String(c.idCurso) === String(id))
          : null;

        if (cursoEncontrado) {
          const estadoCurso = String(
            cursoEncontrado.estadoCurso ?? cursoEncontrado.estado ?? cursoEncontrado.estadoCabecera ?? "",
          )
            .trim()
            .toUpperCase();

          const estadoContenido = String(cursoEncontrado.contenidos?.[0]?.estado ?? "")
            .trim()
            .toUpperCase();

          const esAprobado =
            estadoCurso === "APROBADO" ||
            estadoCurso === "FINALIZADO" ||
            estadoContenido === "APROBADO" ||
            estadoContenido === "FINALIZADO" ||
            localStorage.getItem(`aprobado-${id}`) === "true";

          if (haPasadoFecha && !esAprobado) {
            setError("Inhabilitado, comuníquese con el administrador para la reprogramación de cursos.");
            setLoading(false);
            return;
          }
        }

        setCurso(cursoEncontrado || null);
      } catch (err) {
        console.error(err);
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
    return localStorage.getItem(`aprobado-${id}`) === "true";
  }, [id]);

  const vistos = useMemo(() => {
    try {
      const guardados = localStorage.getItem(`vistos-${id}`);
      return guardados ? new Set(JSON.parse(guardados)) : new Set();
    } catch {
      return new Set();
    }
  }, [id]);

  const cursoCompleto =
    contenidos.length > 0 &&
    contenidos.every((contenido) => vistos.has(contenido.id));

  const totalSegundos = useMemo(() => {
    return contenidos.reduce((acc, contenido) => {
      const [hh = 0, mm = 0, ss = 0] = (contenido.duracion || "00:00:00")
        .split(":")
        .map(Number);

      if ([hh, mm, ss].some(Number.isNaN)) return acc;

      return acc + hh * 3600 + mm * 60 + ss;
    }, 0);
  }, [contenidos]);

  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const duracionTotal = horas > 0 ? `${horas}h ${minutos}m` : `${minutos}m`;

  const minutosCronometro = Math.max(1, Math.ceil(totalSegundos / 60));

  const handleVerCertificado = () => {
    const authUser = JSON.parse(localStorage.getItem("user") || "null");

    const nombreUsuario = Array.isArray(authUser)
      ? `${authUser[0]?.nombres || ""} ${authUser[0]?.apePat || ""} ${authUser[0]?.apeMat || ""}`.trim()
      : `${authUser?.nombres || ""} ${authUser?.apePat || ""} ${authUser?.apeMat || ""}`.trim();

    const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
    const hojaPath = curso?.hoja || contenidoPrincipal?.hoja || curso?.contenidos?.[0]?.hoja || "";
    let firmaUrl = "";
    if (hojaPath) {
      const normalized = String(hojaPath).replace(/^\/+/, "");
      const fileName = normalized.split(/[\\/]/).pop() || normalized;
      firmaUrl = `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`;
    } else if (user?.dni) {
      firmaUrl = `${apiBase}/recibir/getfile/${user.dni}.png`;
    }

    const fecha =
      localStorage.getItem(`aprobado-fecha-${id}`) ||
      new Date().toLocaleDateString();

    const hora =
      localStorage.getItem(`aprobado-hora-${id}`) ||
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

    setCertificadoData({
      usuario: nombreUsuario || "Usuario ASA",
      dni: user?.dni || "",
      fecha,
      hora,
      cursoNombre: curso?.curso || "",
      firmaUrl,
      fechaCapacitacion: null,
      razonSocial: user?.razonSocial || "",
      empresaCapacitacion: user?.empresaCapacitacion || "",
      sedeCapacitacion: user?.sedeCapacitacion || "",
    });
  };

  const aprendizajes = [
    `Comprender los fundamentos de ${curso?.curso?.toLowerCase() || "este curso"}.`,
    "Aplicar buenas practicas en escenarios reales de trabajo.",
    "Tomar decisiones seguras siguiendo procedimientos claros.",
    "Evaluar riesgos y responder ante situaciones criticas.",
  ];

  const obtenerResumenLeccion = (tituloLeccion, nombreCurso) => {
    const texto = (tituloLeccion || "").toLowerCase();

    if (
      texto.includes("bienvenida") ||
      texto.includes("introducción") ||
      texto.includes("objetivo")
    ) {
      return "Presenta el contexto inicial, objetivos de aprendizaje y recomendaciones para avanzar en el curso.";
    }

    if (
      texto.includes("reglamento") ||
      texto.includes("normativa") ||
      texto.includes("permiso")
    ) {
      return "Explica las reglas clave, criterios de cumplimiento y controles que debes aplicar durante la actividad.";
    }

    if (
      texto.includes("inspección") ||
      texto.includes("uso") ||
      texto.includes("epp")
    ) {
      return "Describe la preparación previa, la verificación de condiciones y el uso correcto de los elementos de seguridad.";
    }

    if (
      texto.includes("emergencia") ||
      texto.includes("rescate") ||
      texto.includes("evacuación")
    ) {
      return "Detalla el protocolo de respuesta, roles del equipo y acciones para actuar de forma segura ante incidentes.";
    }

    return `Lección enfocada en ${tituloLeccion.toLowerCase()} dentro del curso ${nombreCurso.toLowerCase()}, con aplicación práctica en el trabajo diario.`;
  };

  const resumenLeccion = obtenerResumenLeccion(
    contenidoActual.titulo,
    curso?.curso || "curso",
  );

  const obtenerPuntosLeccion = (tituloLeccion, cursoActual) => {
    return [
      `Tema clave: ${tituloLeccion}.`,
      `Enfoque del curso: ${cursoActual.categoria || "General"} (${cursoActual.nivel || "Básico"}).`,
      `Aplicación práctica para ${cursoActual.curso.toLowerCase()}.`,
      `Objetivo de la lección: comprender y ejecutar ${tituloLeccion.toLowerCase()} con criterios de seguridad.`,
      `Buenas prácticas recomendadas: seguir procedimientos, validar condiciones y reportar desviaciones.`,
      `Competencia desarrollada: toma de decisiones preventivas durante la operación.`,
      `Relación con el curso: esta lección aporta al cumplimiento de los estándares del curso.`,
      `Resultado esperado: aplicar lo aprendido en escenarios reales del entorno laboral.`,
    ];
  };

  const puntosLeccionActual = obtenerPuntosLeccion(
    contenidoActual.titulo,
    curso || { categoria: "General", nivel: "Básico", curso: "Curso" },
  );

  const objetivosLeccion = [
    `Comprender ${contenidoActual.titulo.toLowerCase()} en el contexto de ${(curso?.curso || "curso").toLowerCase()}.`,
    `Aplicar controles de ${(curso?.categoria || "seguridad").toLowerCase()} con enfoque ${(curso?.nivel || "basico").toLowerCase()}.`,
    "Identificar buenas practicas para ejecutar la actividad de forma segura.",
    "Preparar la siguiente lección con una base operativa clara.",
  ];

  const flujoLeccion = [
    "Revisar el contexto y los riesgos principales de la actividad.",
    "Aplicar el procedimiento recomendado paso a paso.",
    "Validar criterios de seguridad y cumplimiento.",
    "Cerrar con un checklist practico para ejecucion en campo.",
  ];

  const marcarTodoVisto = () => {
    const todosIds = contenidos.map((contenido) => contenido.id);
    localStorage.setItem(`vistos-${id}`, JSON.stringify(todosIds));
  };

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

  if (loading) {
    return (
      <section className="py-16 text-center text-slate-300">
        <p className="text-lg font-semibold">Cargando lección...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 text-center text-slate-300">
        <p className="text-lg font-semibold text-rose-300">{error}</p>
        <Link
          to="/dashboard/cursos"
          className="mt-4 inline-block text-sm font-semibold text-sky-300 hover:underline"
        >
          Volver a cursos
        </Link>
      </section>
    );
  }

  if (!curso) {
    return (
      <section className="py-16 text-center text-slate-300">
        <p className="text-lg font-semibold">Curso no encontrado.</p>
        <Link
          to="/dashboard/cursos"
          className="mt-4 inline-block text-sm font-semibold text-sky-300 hover:underline"
        >
          Volver a cursos
        </Link>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto grid max-w-screen-2xl gap-6 lg:grid-cols-[1fr_332px]">
        <nav
          ref={videoTopRef}
          className="col-[1/2] row-[1/2] mb-0! flex flex-wrap gap-2 px-2 text-slate-400 lg:col-[1/3] lg:px-0"
        >
          <Link
            to="/dashboard/cursos"
            className="transition-colors hover:underline"
          >
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <span className="w-[20ch] overflow-hidden text-ellipsis whitespace-nowrap text-sky-300 md:w-auto">
            {curso.curso}
          </span>
        </nav>

        <div className="relative col-[1/2] row-[2/3]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl">
            <Suspense
              fallback={
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                  <svg
                    className="mb-3 h-8 w-8 animate-spin text-sky-400"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <p className="text-sm font-semibold">
                    Cargando visor de PDF...
                  </p>
                </div>
              }
            >
              <FlipBookPDF
                key={contenidoActual.pdf}
                pdfUrl={contenidoActual.pdf || "/pdf/documento.pdf"}
              />
            </Suspense>
          </div>
        </div>

        <section className="col-[1/2] row-[4/5] mx-2 h-fit rounded-2xl border border-white/10 bg-slate-900/60 p-4 sm:p-5 lg:col-[2/3] lg:row-[2/6] lg:mx-0">
          <h2 className="text-lg font-bold md:text-xl">Contenido del curso:</h2>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <span className="text-slate-300">
              Después de leer todos los PDF's puedes pasar a resolver el
              cuestionario para obtener tu certificado.
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {cursoCompleto ? (
              tienePreguntas ? (
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/cursos/${id}/formulario`)}
                  className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/25 cursor-pointer"
                >
                  Ir a la evaluación del curso
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200/10 bg-slate-900/70 px-4 py-3 text-sm text-slate-300">
                  No hay preguntas disponibles para este curso.
                </div>
              )
            ) : (
              <CronometroCurso
                minutos={minutosCronometro}
                id={id}
                onFin={marcarTodoVisto}
              />
            )}
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
            <img
              src={obtenerImagenCurso(curso.curso)}
              alt={curso.curso}
              className="h-48 w-full object-cover"
            />
          </div>
        </section>

        <div className="col-[1/2] row-[3/4] px-2 lg:px-0">
          <h1 className="text-balance text-2xl font-bold sm:text-3xl md:text-4xl">
            {curso.curso}
          </h1>

          <section className="mt-6 rounded-2xl bg-slate-900/60 p-4 sm:p-5">
            <div className="grid gap-6">
              <h2 className="text-pretty text-2xl font-bold md:text-3xl">
                {videoActual + 1}. {contenidoActual.titulo}
              </h2>

              {/*   <section className="mb-1 flex gap-3">
                <img
                  src={obtenerImagenCurso(curso.curso)}
                  className="h-10 w-10 rounded-2xl object-cover"
                  alt="Portada del curso"
                  width="60"
                  height="60"
                />
                <div>
                  <h4 className="text-sky-300">Academia ASA</h4>
                  <p className="text-sm text-slate-400">Instructor del curso</p>
                </div>
              </section> */}

              <div className="max-w-211.5 space-y-5 text-slate-300">
                <div>
                  <h3 className="mb-2 text-lg font-bold text-slate-100">
                    Introducción
                  </h3>
                  <p>
                    {resumenLeccion} En esta lección trabajas una duración
                    estimada de {contenidoActual.duracion}.
                    {contenidos[videoActual + 1]
                      ? ` Luego continúas con: ${contenidos[videoActual + 1].titulo}.`
                      : " Esta es la última lección del curso."}
                  </p>
                </div>

                <div>
                  <h3 className="mb-2 text-lg font-bold text-slate-100">
                    Objetivos de la lección
                  </h3>
                  <ul className="list-disc space-y-1 pl-5">
                    {objetivosLeccion.map((objetivo) => (
                      <li key={`objetivo-${objetivo}`}>{objetivo}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-2 text-lg font-bold text-slate-100">
                    Flujo recomendado
                  </h3>
                  <ol className="list-decimal space-y-1 pl-5">
                    {flujoLeccion.map((paso) => (
                      <li key={`paso-${paso}`}>{paso}</li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="mb-2 text-lg font-bold text-slate-100">
                    Puntos clave
                  </h3>
                  <ul className="list-disc space-y-1 pl-5">
                    {puntosLeccionActual.map((punto) => (
                      <li key={`punto-${punto}`}>{punto}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>

        {mostrarQuiz && (
          <div className="col-[1/2] row-[6/7] px-2 lg:col-[1/3] lg:px-0">
            <section className="rounded-2xl border border-white/15 bg-slate-900/60 p-5 shadow-sm backdrop-blur-md sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-100">
                    Cuestionario final
                  </h3>
                  <p className="text-xs text-slate-400">
                    Las preguntas se presentan en orden aleatorio
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setMostrarQuiz(false)}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800/70"
                >
                  Volver al contenido
                </button>
              </div>

              <Cuestionario
                preguntas={contenidoPrincipal?.preguntas || []}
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
    </section>
  );
}

export default CursoLeccion;
