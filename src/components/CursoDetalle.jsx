import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  IconPlaySolid,
  IconShield,
  IconChecklist,
  IconAlertCircle,
  IconCheckCircle,
  IconLock,
} from "./icons.jsx";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import { obtenerImagenCurso } from "../data/imagenesCursos";
import CertificadoDescarga from "./CertificadoDescarga";

function CursoDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [certificadoData, setCertificadoData] = useState(null);
  const [error, setError] = useState("");

  const storedUser = JSON.parse(localStorage.getItem("user") || "null");
  const user = Array.isArray(storedUser) ? storedUser[0] : storedUser;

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

        const data = await getCursosUsuario({
          dni: user.dni,
          fecha: user.fechaInduccion.split("T")[0],
        });

        const cursoEncontrado = Array.isArray(data)
          ? data.find((c) => String(c.idCurso) === String(id))
          : null;

        setCurso(cursoEncontrado || null);
      } catch (err) {
        console.error(err);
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
  }, [curso]);

  const contenidoPrincipal = curso?.contenidos?.[0];

  const duracionTotal = useMemo(() => {
    const contenidos = curso?.contenidos || [];

    const totalSegundos = contenidos.reduce((acc, contenido) => {
      const duracion = contenido.duracion || "00:00:00";
      const partes = duracion.split(":").map(Number);

      if (partes.length !== 3 || partes.some(Number.isNaN)) {
        return acc;
      }

      const [hh, mm, ss] = partes;
      return acc + hh * 3600 + mm * 60 + ss;
    }, 0);

    const horas = Math.floor(totalSegundos / 3600);
    const minutos = Math.floor((totalSegundos % 3600) / 60);
    const segundos = totalSegundos % 60;

    if (horas > 0) {
      return `${horas}h ${minutos}m`;
    }

    if (minutos > 0) {
      return `${minutos}m ${segundos > 0 ? `${segundos}s` : ""}`.trim();
    }

    return `${segundos}s`;
  }, [curso]);

  const handleVerCertificado = () => {
    const authUser = JSON.parse(localStorage.getItem("user") || "null");
    const nombreUsuario = Array.isArray(authUser)
      ? `${authUser[0]?.nombres || ""} ${authUser[0]?.apePat || ""} ${authUser[0]?.apeMat || ""}`.trim()
      : `${authUser?.nombres || ""} ${authUser?.apePat || ""} ${authUser?.apeMat || ""}`.trim();

    const fechaCapacitacion = contenidoPrincipal?.fechaCapacitacion || null;

    const fecha = fechaCapacitacion
      ? new Date(fechaCapacitacion).toLocaleDateString()
      : new Date().toLocaleDateString();

    const hora = fechaCapacitacion
      ? new Date(fechaCapacitacion).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

    const apiBase = String(
      import.meta.env.VITE_PRODUCTION_BASE_URL || "",
    ).replace(/\/+$/, "");
    const hojaPath =
      curso?.hoja ||
      contenidoPrincipal?.hoja ||
      curso?.contenidos?.[0]?.hoja ||
      "";
    let firmaUrl = "";
    if (hojaPath) {
      const normalized = String(hojaPath).replace(/^\/+/, "");
      const fileName = normalized.split(/[\\/]/).pop() || normalized;
      firmaUrl = `${apiBase}/recibir/getfirma/${encodeURIComponent(fileName)}`;
    } else if (user?.dni) {
      firmaUrl = `${apiBase}/recibir/getfirma/${user.dni}.png`;
    }

    /* console.log("firma guardada:", firmaUrl); */
    setCertificadoData({
      usuario: nombreUsuario || "Usuario ASA",
      dni: user?.dni || "",
      fecha,
      hora,
      cursoNombre: curso?.curso || "",
      firmaUrl,
      fechaCapacitacion,
      razonSocial: user?.razonSocial || "",
      empresaCapacitacion: user?.empresaCapacitacion || "",
      sedeCapacitacion: user?.sedeCapacitacion || "",
    });
  };

  /*  const reiniciarCurso = () => {
    localStorage.removeItem(`aprobado-${id}`);
    localStorage.removeItem(`aprobado-fecha-${id}`);
    localStorage.removeItem(`aprobado-hora-${id}`);
    localStorage.removeItem(`firma-${id}`);
    localStorage.removeItem(`vistos-${id}`);
    navigate(`/dashboard/cursos/${curso.idCurso}/leccion/0`);
  };
 */
  const aprendizajes = [
    `Comprender los fundamentos de ${curso?.curso?.toLowerCase() || "este curso"}.`,
    "Aplicar buenas prácticas en escenarios reales de trabajo.",
    "Tomar decisiones seguras siguiendo procedimientos claros.",
    "Evaluar riesgos y responder ante situaciones críticas.",
  ];

  if (loading) {
    return (
      <section className="py-16 text-center text-slate-300">
        <p className="text-lg font-semibold">Cargando curso...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 text-center text-slate-300">
        {/*  <p className="text-lg font-semibold text-rose-300">{error}</p>
        <Link
          to="/dashboard/cursos"
          className="mt-4 inline-block text-sm font-semibold text-sky-300 hover:underline"
        >
          Volver a cursos
        </Link> */}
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

  const iniciarCurso = () => {
    navigate(`/dashboard/cursos/${curso.idCurso}/leccion/0`);
  };

  return (
    <section className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto grid max-w-screen-2xl gap-6 lg:grid-cols-[1fr_332px]">
        <nav className="col-[1/2] row-[1/2] mb-0! flex flex-wrap gap-2 px-2 text-slate-400 lg:col-[1/3] lg:px-0">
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

        {haPasadoFecha && !aprobado && (
          <div className="col-[1/2] lg:col-[1/3] rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200 flex items-center gap-3">
            <IconAlertCircle className="h-5 w-5 text-red-400 shrink-0" />
            <span>
              Inhabilitado los cursos , comuníquese con el administrador para la
              reprogramación de cursos.
            </span>
          </div>
        )}

        <div className="relative col-[1/2] row-[2/3] sm:border sm:border-white/10 md:rounded-[30px]">
          <img
            src={obtenerImagenCurso(curso.curso)}
            className="aspect-video w-full object-cover md:rounded-[30px]"
            alt={`Portada del curso ${curso.curso}`}
            width="1920"
            height="1080"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />

          {aprobado ? (
            <div className="absolute right-1/2 bottom-1/2 flex translate-x-1/2 translate-y-1/2 flex-col gap-3 rounded-[10px] md:right-5 md:bottom-5 md:translate-x-0 md:translate-y-0">
              <button
                type="button"
                onClick={handleVerCertificado}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-emerald-400/30 bg-emerald-600 px-4 py-2 text-white transition-transform hover:scale-110 cursor-pointer"
              >
                <IconCheckCircle size={20} />
                Ver Certificado
              </button>
            </div>
          ) : haPasadoFecha ? (
            <div className="absolute right-1/2 bottom-1/2 flex translate-x-1/2 translate-y-1/2 items-center gap-2 rounded-2xl border border-red-500/30 bg-red-950/80 px-4 py-3 text-xs font-semibold text-red-200 backdrop-blur-sm md:right-5 md:bottom-5 md:translate-x-0 md:translate-y-0 max-w-xs text-center">
              <IconAlertCircle className="h-4 w-4 text-red-400 shrink-0 inline-block" />
              <span>
                Inhabilitado los cursos , comuníquese con el administrador para
                la reprogramación de cursos.
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={iniciarCurso}
              className="absolute right-1/2 bottom-1/2 flex translate-x-1/2 translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-slate-900/85 px-4 py-2 transition-transform hover:scale-110 md:right-5 md:bottom-5 md:translate-x-0 md:translate-y-0"
            >
              <IconPlaySolid size={20} />
              Empezar curso
            </button>
          )}

          <div className="absolute left-5 bottom-5 z-10 sm:left-8 sm:bottom-8">
            <p className="mt-1 text-sm text-slate-300 sm:text-base">
              Un curso de <span className="text-slate-100">Academia ASA</span>
            </p>
          </div>
        </div>

        <div className="col-[1/2] row-[3/4] px-2 lg:px-0">
          <h1 className="text-balance text-2xl font-bold sm:text-3xl md:text-4xl">
            {curso.curso}
          </h1>
          <div className="mt-6">
            <p className="max-w-[80ch] text-slate-300">
              {curso.comentario || "Sin descripción."}
            </p>
          </div>
        </div>

        <section className="col-[1/2] row-[4/5] mx-2 flex h-fit flex-col gap-4 rounded-3xl border border-white/10 bg-slate-900/60 p-5 lg:col-[2/3] lg:row-[2/3] lg:mx-0">
          <h3 className="text-lg font-bold md:text-xl">El curso incluye:</h3>
          <ul className="flex flex-col text-base text-slate-300">
            <li className="flex items-center justify-between px-2 py-1">
              <p>Duración:</p>
              <span>{duracionTotal}</span>
            </li>
            {/*  <li className="flex items-center justify-between px-2 py-1">
              <p>Nivel:</p>
              <span>{curso.nivel || "—"}</span>
            </li> */}
            {/*  <li className="flex items-center justify-between px-2 py-1">
              <p>PDF'S:</p>
              <span>
                {contenidoPrincipal?.pdf ? "Descargable" : "No disponible"}
              </span>
            </li> */}
            {contenidoPrincipal?.cantPreguntas != null && (
              <li className="flex items-center justify-between px-2 py-1">
                <p>Preguntas:</p>
                <span>{contenidoPrincipal.cantPreguntas}</span>
              </li>
            )}
            {contenidoPrincipal?.notaMinAprob != null && (
              <li className="flex items-center justify-between px-2 py-1">
                <p>Nota mínima:</p>
                <span>{contenidoPrincipal.notaMinAprob}</span>
              </li>
            )}
            {aprobado && (
              <li className="flex items-center justify-between px-2 py-1 font-semibold text-emerald-400">
                <p>Estado:</p>
                <span className="flex items-center gap-1.5">
                  <IconCheckCircle size={16} />
                  Aprobado
                </span>
              </li>
            )}
          </ul>

          {aprobado ? (
            <button
              type="button"
              onClick={handleVerCertificado}
              className="flex justify-center gap-x-2.5 rounded-[10px] border border-emerald-500 bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all duration-300 hover:scale-105 hover:bg-emerald-500 cursor-pointer"
            >
              <IconCheckCircle size={20} />
              Ver Certificado
            </button>
          ) : haPasadoFecha ? (
            <div className="flex flex-col gap-2 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200 text-center">
              <span className="font-semibold flex items-center justify-center gap-1">
                <IconAlertCircle size={18} className="text-red-400" />
                Inhabilitado
              </span>
              <p className="text-xs text-slate-300 leading-snug">
                Comuníquese con el administrador para la reprogramación de
                cursos.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={iniciarCurso}
              className="flex justify-center gap-x-2.5 rounded-[10px] border border-sky-300 bg-sky-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all duration-300 hover:scale-105 hover:bg-sky-300 cursor-pointer"
            >
              <IconPlaySolid size={20} />
              Empezar curso
            </button>
          )}
        </section>

        <div className="col-[1/2] row-[5/5] px-2 lg:col-[1/3] lg:px-0">
          <div>
            <h2 className="text-lg font-bold md:text-xl">Stack:</h2>
            <ul className="mt-2.5 flex flex-wrap gap-3">
              <li className="flex items-center gap-2 rounded border border-white/10 bg-slate-900/60 px-4 py-2">
                <IconShield size={18} />
                Seguridad
              </li>
              <li className="flex items-center gap-2 rounded border border-white/10 bg-slate-900/60 px-4 py-2">
                <IconChecklist size={18} />
                Procedimientos
              </li>
              <li className="flex items-center gap-2 rounded border border-white/10 bg-slate-900/60 px-4 py-2">
                <IconAlertCircle size={18} />
                Prevención
              </li>
              <li className="flex items-center gap-2 rounded border border-white/10 bg-slate-900/60 px-4 py-2">
                <IconCheckCircle size={18} />
                Cumplimiento
              </li>
            </ul>
          </div>

          <div className="mt-6">
            <h2 className="text-lg font-bold md:text-xl">Lo que aprenderás:</h2>
            <ul className="mt-4 flex flex-wrap gap-4">
              {aprendizajes.map((item) => (
                <li
                  key={item}
                  className="max-w-[48ch] rounded border border-white/10 bg-slate-900/60 px-4 py-2"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {certificadoData && (
        <CertificadoDescarga
          {...certificadoData}
          onClose={() => setCertificadoData(null)}
        />
      )}
    </section>
  );
}

export default CursoDetalle;
