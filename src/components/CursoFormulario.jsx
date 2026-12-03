import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  ShieldX,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  BookOpen,
  ClipboardList,
  Send,
  RotateCcw,
  Target,
  X,
} from "lucide-react";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import { getIdCursoProgramado } from "../services/get/getIdCursoProgramado";
import ModalFirma from "./ModalFirma";
import ModalFirmaRitran from "./ModalFirmaRitran";
import CertificadoDescarga from "./CertificadoDescarga";
import { subirFirma } from "../services/post/subirFirma";
import { subirPdfFirmado } from "../services/post/subirPdfFirmado";
import { guardarDocumentoFirmado } from "../services/post/guardarDocumentoFirmado";
import { esRespuestaCorrecta } from "../lib/utils";
import {
  guardarCursoCapacitadoCab,
  guardarCursoCapacitadoDet,
} from "../services/post/guardarCursoCapacitado";
import {
  construirDatosCertificadoDesdeCurso,
  construirFirmaUrlCertificado,
} from "../utils/certificadoData";
import { useAuth } from "../context/AuthContext";
import { getQuizAttempts, getVistosByCourse, setQuizAttempts } from "../utils/sessionState";
import { IconAlertCircle } from "./icons";

const toTitleCase = (texto = "") =>
  texto ? texto.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const createSeededRandom = (seed) => {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffleWithSeed = (array, seed) => {
  const result = [...array];
  const random = createSeededRandom(seed);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const MAX_INTENTOS = 3;

function SkeletonFormulario() {
  return (
    <div className="mx-auto max-w-screen-2xl animate-pulse space-y-5 text-slate-100">
      {/* Breadcrumb */}
      <div className="h-4 w-48 rounded bg-slate-700/60" />
      {/* Header card */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
        <div className="h-8 w-2/3 rounded bg-slate-700/60" />
        <div className="h-4 w-1/2 rounded bg-slate-700/40" />
      </div>
      {/* Question cards */}
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 rounded-full bg-slate-700/60 shrink-0" />
            <div className="h-5 w-3/4 rounded bg-slate-700/60" />
          </div>
          {[1, 2, 3].map((j) => (
            <div key={j} className="h-10 rounded-xl bg-slate-800/60" />
          ))}
        </div>
      ))}
    </div>
  );
}

function EstadoVacio({ icono: Icono, mensaje, error = false }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center text-slate-300">
      <div className={`flex h-14 w-14 items-center justify-center rounded-full border ${error ? "border-rose-500/30 bg-rose-950/50" : "border-white/10 bg-slate-800/60"}`}>
        <Icono className={`h-7 w-7 ${error ? "text-rose-400" : "text-slate-400"}`} />
      </div>
      <p className={`text-base font-semibold ${error ? "text-rose-300" : "text-slate-300"}`}>{mensaje}</p>
      <Link
        to="/dashboard/cursos"
        className="mt-2 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10"
      >
        <ArrowLeft size={15} /> Volver a cursos
      </Link>
    </div>
  );
}

function CursoFormulario() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [seed] = useState(() => Date.now());
  const [respuestas, setRespuestas] = useState({});
  const [resultado, setResultado] = useState(null);
  const [mostrarModalFirma, setMostrarModalFirma] = useState(false);
  const [certificadoData, setCertificadoData] = useState(null);

  const { user } = useAuth();
  const [intentos, setIntentos] = useState(() => getQuizAttempts(id));
  const [errorGuardado, setErrorGuardado] = useState("");
  const [anexosRitran, setAnexosRitran] = useState([]);
  const preguntaRefs = useRef([]);
  const formTopRef = useRef(null);

  const haPasadoFecha = useMemo(() => {
    if (!user?.fechaInduccion) return false;
    const [year, month, day] = user.fechaInduccion.split("T")[0].split("-").map(Number);
    return new Date() > new Date(year, month - 1, day, 23, 59, 59, 999);
  }, [user?.fechaInduccion]);

  const vistos = useMemo(() => getVistosByCourse(id), [id]);

  const aprobado = useMemo(() => {
    if (!curso) return false;
    const estadoCurso = String(curso?.estadoCurso ?? curso?.estado ?? curso?.estadoCabecera ?? "").trim().toUpperCase();
    const estadoContenido = String(curso?.contenidos?.[0]?.estado ?? "").trim().toUpperCase();
    return (
      estadoCurso === "APROBADO" || estadoCurso === "FINALIZADO" ||
      estadoContenido === "APROBADO" || estadoContenido === "FINALIZADO"
    );
  }, [curso]);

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
          ).trim().toUpperCase();
          const estadoContenido = String(cursoEncontrado.contenidos?.[0]?.estado ?? "").trim().toUpperCase();
          const esAprobado =
            estadoCurso === "APROBADO" || estadoCurso === "FINALIZADO" ||
            estadoContenido === "APROBADO" || estadoContenido === "FINALIZADO";
          if (haPasadoFecha && !esAprobado) {
            setError("Inhabilitado. Comuníquese con el administrador para reprogramar.");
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
  }, [id, user?.dni, user?.fechaInduccion, user?.empresaCapacitacion, user?.sedeCapacitacion, haPasadoFecha]);

  // Cargar anexos RITRAN cuando el usuario aprueba (quiz o ya aprobado en BD)
  useEffect(() => {
    const esRitran = curso?.curso?.toUpperCase().trim() === "RITRAN";
    if ((!resultado?.aprobado && !aprobado) || !esRitran || !user) return;

    const cargarAnexos = async () => {
      try {
        const { anexos } = await getIdCursoProgramado({
          idCurso: curso.idCurso,
          sede: user?.sedeCapacitacion || user?.sede || "",
          tipoTrabajador: user?.tipoTrabajador || "",
        });
        if (anexos?.length) setAnexosRitran(anexos);
      } catch {
        // Si falla no bloqueamos el flujo principal
      }
    };

    cargarAnexos();
  }, [resultado?.aprobado, aprobado, curso?.idCurso, curso?.curso, user]);

  // Actualiza anexosRitran en certificadoData si cargaron después de que fue establecido
  useEffect(() => {
    if (!certificadoData || certificadoData.anexosRitran?.length) return;
    const efectivos = anexosRitran.length > 0
      ? anexosRitran
      : (curso?.contenidos?.[0]?.anexos || []);
    if (efectivos.length) {
      setCertificadoData((prev) => ({ ...prev, anexosRitran: efectivos }));
    }
  }, [anexosRitran, certificadoData, curso]);

  useEffect(() => {
    if (aprobado && curso && !certificadoData) {
      const datosApi = construirDatosCertificadoDesdeCurso(curso, [user]);
      const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
      const firmaUrl = construirFirmaUrlCertificado({
        apiBase,
        hojaPath: datosApi.hojaPath,
        dni: datosApi.dni,
        endpoint: "getfile",
      });
      const esRitran = curso?.curso?.toUpperCase().trim() === "RITRAN";
      const efectivosAnexos = esRitran
        ? (anexosRitran.length > 0 ? anexosRitran : (curso?.contenidos?.[0]?.anexos || []))
        : [];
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
        anexosRitran: efectivosAnexos,
        cursoAnexos: curso?.contenidos?.[0]?.anexos || [],
        user,
      });
    }
  }, [aprobado, curso, user, certificadoData, anexosRitran]);

  const contenidos = useMemo(
    () => (curso?.contenidos || []).filter((c) => c.cantPreguntas != null),
    [curso?.contenidos],
  );

  const allPreguntas = useMemo(
    () => contenidos.flatMap((contenido) => contenido.preguntas || []),
    [contenidos],
  );

  const preguntas = useMemo(() => {
    const totalPreguntas = allPreguntas.length;
    if (totalPreguntas === 0) return [];
    const cantidadApi = Number(
      curso?.cantPreguntas ?? curso?.contenidos?.[0]?.cantPreguntas ?? totalPreguntas,
    );
    const cantidad = Number.isFinite(cantidadApi)
      ? Math.min(totalPreguntas, Math.max(0, Math.floor(cantidadApi)))
      : totalPreguntas;
    const seleccionadas = shuffleWithSeed(allPreguntas, seed).slice(0, cantidad);
    return seleccionadas.map((pregunta, index) => {
      const vistas = new Set();
      const sinDuplicados = (pregunta.respuestas || []).filter((r) => {
        const clave = String(r.opcion ?? "").trim().toLowerCase();
        if (vistas.has(clave)) return false;
        vistas.add(clave);
        return true;
      });
      return {
        ...pregunta,
        respuestas: shuffleWithSeed(sinDuplicados, seed + index + 1),
      };
    });
  }, [allPreguntas, curso?.cantPreguntas, curso?.contenidos, seed]);

  const notaMinima = useMemo(() => {
    const notaApi = curso?.contenidos?.[0]?.notaMinAprob ?? curso?.notaMinAprob ?? null;
    const notaApiNum = Number(notaApi);
    if (notaApi != null && Number.isFinite(notaApiNum)) return notaApiNum;
    const notaMaxima = preguntas.reduce((acc, pregunta) => {
      const opcionCorrecta = pregunta.respuestas?.find((r) => esRespuestaCorrecta(r));
      return acc + Number(opcionCorrecta?.puntaje || 0);
    }, 0);
    return Math.round(notaMaxima * 0.7);
  }, [curso, preguntas]);

  const cursoCompleto =
    contenidos.length > 0 &&
    contenidos.every((c) => vistos.has(c.id) || vistos.has(String(c.id)));

  const handleConfirmarFirma = async (firmaBase64, documentosAnexos = [], pdfsFirmados = []) => {
    try {
      if (!firmaBase64) throw new Error("No se recibió la firma.");

      const firmaResponse = await subirFirma({ firmaBase64, dni: user?.dni || "" });

      const fileNameFirma =
        firmaResponse?.name ||
        firmaResponse?.fileNameUsado ||
        (typeof firmaResponse?.path === "string" ? firmaResponse.path.split(/[\\/]/).pop() : "") ||
        `${user?.dni || ""}.png`;

      const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
      const firmaPublica = `${apiBase}/recibir/getfirma/${encodeURIComponent(fileNameFirma)}?t=${Date.now()}`;

      let notaCurso = 0;
      preguntas.forEach((pregunta, index) => {
        const opcion = pregunta.respuestas?.[Number(respuestas[index])];
        if (esRespuestaCorrecta(opcion)) notaCurso += Number(opcion?.puntaje || 0);
      });

      const usuarioPayload = {
        codigo: user?.codigoTrabajador || user?.codigo || user?.dni || "",
        empresa: user?.empresaCapacitacion || user?.Empresa || "",
        sede: user?.sedeCapacitacion || user?.Sede || "",
        nombre: `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim(),
        tipoTrabajador: user?.tipoTrabajador || user?.TipoTrabajador || "",
        razonSocial: user?.razonSocial || user?.RazonSocial || "",
        dni: user?.dni || "",
        area: user?.areaTrabajo || user?.area || "",
        ruc: user?.ruc || "",
        cargo: user?.cargo || "",
        idUsuario: user?.id || 0,
        fechaProgramado: user?.fechaProgramado || "",
        fechaInduccion: user?.fechaInduccion || "",
      };

      const cabResponse = await guardarCursoCapacitadoCab({
        usuario: usuarioPayload,
        curso: { idCurso: curso.idCurso, curso: curso.curso },
        nota: notaCurso,
        hoja:
          firmaResponse?.path ||
          firmaResponse?.name ||
          firmaResponse?.fileNameUsado ||
          firmaResponse?.fileName ||
          fileNameFirma,
      });

      const idCabecera =
        cabResponse?.id ?? cabResponse?.idCodCab ?? cabResponse?.data?.id ?? cabResponse?.Id ?? null;

      if (!idCabecera) throw new Error("No se pudo obtener el ID de la cabecera guardada.");

      // codigo nuevo para guardar documentos firmados
      for (const pdf of pdfsFirmados) {
        if (pdf.bytes) {
          const { path } = await subirPdfFirmado({
            bytes: pdf.bytes,
            nombreAnexo: pdf.titulo,
            dni: user?.dni,
            idCabecera,
            id: pdf.id,
          });
          await guardarDocumentoFirmado({
            idCabecera,
            nombreAnexo: pdf.titulo,
            rutaFirmado: path,
            dni: user?.dni,
            useReg: user?.id,
          });
        }
      }

      await guardarCursoCapacitadoDet({
        usuario: usuarioPayload,
        idCabecera,
        curso: { idCurso: curso.idCurso, curso: curso.curso, comentario: curso.comentario || "" },
        preguntas,
        respuestas,
      });

      const cursosActualizados = await getCursosUsuario({
        dni: user.dni,
        fecha: user.fechaInduccion.split("T")[0],
      });

      const cursoActualizado = Array.isArray(cursosActualizados)
        ? cursosActualizados.find((c) => String(c.idCurso) === String(id))
        : null;

      const cursoParaCertificado = cursoActualizado || curso;
      if (cursoActualizado) setCurso(cursoActualizado);

      setMostrarModalFirma(false);

      const datosApi = construirDatosCertificadoDesdeCurso(cursoParaCertificado, [cabResponse, user]);
      const efectivosAnexos = documentosAnexos.length > 0
        ? documentosAnexos
        : (anexosRitran.length > 0 ? anexosRitran : (curso?.contenidos?.[0]?.anexos || []));

      setCertificadoData({
        usuario: datosApi.usuario,
        dni: datosApi.dni,
        fecha: datosApi.fecha,
        hora: datosApi.hora,
        cursoNombre: cursoParaCertificado?.curso || "",
        firmaUrl: firmaPublica,
        qrId: datosApi.qrId,
        fechaCapacitacion: datosApi.fechaCapacitacion,
        razonSocial: datosApi.razonSocial,
        empresaCapacitacion: datosApi.empresaCapacitacion,
        sedeCapacitacion: datosApi.sedeCapacitacion,
        anexosRitran: efectivosAnexos,
        cursoAnexos: curso?.contenidos?.[0]?.anexos || [],
        user,
      });
    } catch (err) {
      const detalle =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.response?.data?.detalle ||
        err?.message ||
        "Ocurrió un error al guardar la evaluación.";
      console.error("Error al guardar evaluación:", err);
      setErrorGuardado(detalle);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!cursoCompleto || preguntas.length === 0) return;

    const respondidas = Object.keys(respuestas).length;
    if (respondidas < preguntas.length) {
      setResultado({ incompleto: true, total: preguntas.length, respondidas, correctas: 0, aprobado: false });
      // Scroll a la primera pregunta sin responder
      const primeraSinResponder = preguntas.findIndex((_, i) => respuestas[i] === undefined);
      if (primeraSinResponder !== -1 && preguntaRefs.current[primeraSinResponder]) {
        preguntaRefs.current[primeraSinResponder].scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    let correctas = 0;
    let notaObtenida = 0;
    preguntas.forEach((pregunta, index) => {
      const opcion = pregunta.respuestas?.[Number(respuestas[index])];
      if (esRespuestaCorrecta(opcion)) {
        correctas += 1;
        notaObtenida += Number(opcion?.puntaje || 0);
      }
    });

    const total = preguntas.length;
    const aprobadoResult = total > 0 && notaObtenida >= notaMinima;
    if (!aprobadoResult && id) {
      const nuevosIntentos = intentos + 1;
      setQuizAttempts(id, nuevosIntentos);
      setIntentos(nuevosIntentos);
    }

    setResultado({ total, correctas, notaObtenida, notaMinima, aprobado: aprobadoResult, incompleto: false });
  };

  const handleRetry = () => {
    setRespuestas({});
    setResultado(null);
    setTimeout(() => {
      formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  if (loading) return <SkeletonFormulario />;
  if (error) return <EstadoVacio icono={IconAlertCircle} mensaje={error} error />;
  if (!curso) return <EstadoVacio icono={BookOpen} mensaje="Curso no encontrado." />;

  const nombreCurso = toTitleCase(curso.curso);

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 text-slate-100">

      {/* Breadcrumb */}
      <nav ref={formTopRef} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
        <Link
          to="/dashboard/cursos"
          className="inline-flex shrink-0 items-center gap-1.5 transition-colors hover:text-slate-200"
        >
          <ArrowLeft size={14} /> Cursos
        </Link>
        <span className="text-slate-600 hidden sm:inline">/</span>
        <Link
          to={`/dashboard/cursos/${curso.idCurso}`}
          className="hidden sm:inline max-w-[24ch] truncate transition-colors hover:text-slate-200"
        >
          {nombreCurso}
        </Link>
        <span className="text-slate-600">/</span>
        <span className="text-sky-300">Evaluación</span>
      </nav>

      {/* Header */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1
              className="text-2xl font-extrabold leading-tight text-slate-100 sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {nombreCurso}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Responde las preguntas para registrar tu aprendizaje y obtener tu constancia.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {preguntas.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                  <ClipboardList size={11} /> {preguntas.length} pregunta{preguntas.length !== 1 ? "s" : ""}
                </span>
              )}
              {notaMinima > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                  <Target size={11} /> Nota mínima: {notaMinima}
                </span>
              )}
              {intentos > 0 && intentos < MAX_INTENTOS && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-950/20 px-3 py-1 text-xs text-amber-300">
                  Intento {intentos} de {MAX_INTENTOS}
                </span>
              )}
            </div>
          </div>
          {(curso.nivel || curso.categoria) && (
            <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
              {curso.nivel || "—"} · {curso.categoria || "General"}
            </span>
          )}
        </div>
      </div>

      {/* Estado: aprobado */}
      {aprobado ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-950/60">
            <Award size={32} className="text-emerald-400" />
          </div>
          <h2
            className="text-xl font-bold text-emerald-300"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Curso aprobado y completado
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Ya completaste y aprobaste la evaluación de este curso. Puedes ver o descargar tu constancia.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to={`/dashboard/cursos/${curso.idCurso}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <ArrowLeft size={14} /> Volver al curso
            </Link>
          </div>
        </div>
      ) : intentos >= MAX_INTENTOS ? (
        /* Estado: intentos agotados */
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-rose-500/30 bg-rose-950/60">
            <ShieldX size={32} className="text-rose-400" />
          </div>
          <h2
            className="text-xl font-bold text-rose-300"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Evaluación bloqueada
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Has agotado los {MAX_INTENTOS} intentos permitidos. Debes volver a revisar todo el curso para habilitar la evaluación.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => navigate("/dashboard/cursos")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <ArrowLeft size={14} /> Volver a cursos
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Aviso: contenido incompleto */}
          {!cursoCompleto && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">
              <AlertTriangle size={16} className="shrink-0 text-amber-400" />
              Debes revisar todo el contenido del curso para habilitar la evaluación.
            </div>
          )}

          {/* Barra de progreso de respuestas */}
          {preguntas.length > 0 && !resultado && (
            <div>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3">
                <div className="flex-1">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span>Progreso de respuestas</span>
                    <span className="font-semibold text-slate-300">
                      {Object.keys(respuestas).length} / {preguntas.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/60">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-500"
                      style={{ width: `${(Object.keys(respuestas).length / preguntas.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {preguntas.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                Este curso no tiene preguntas registradas.
              </div>
            ) : (
              preguntas.map((pregunta, index) => {
                const respondida = respuestas[index] !== undefined;
                const bloqueado = !cursoCompleto || (resultado && !resultado.incompleto);
                const mostrarFeedback = resultado && !resultado.incompleto;
                const opcionSeleccionada = pregunta.respuestas?.[Number(respuestas[index])];
                const respondioCorrectamente = mostrarFeedback && esRespuestaCorrecta(opcionSeleccionada);

                return (
                  <fieldset
                    key={`${pregunta.item}-${index}-${pregunta.pregunta}`}
                    ref={(el) => { preguntaRefs.current[index] = el; }}
                    className={`min-w-0 w-full rounded-2xl border bg-slate-900/60 p-5 transition-colors ${
                      mostrarFeedback
                        ? respondioCorrectamente
                          ? "border-emerald-500/30 bg-emerald-950/10"
                          : "border-rose-500/30 bg-rose-950/10"
                        : resultado?.incompleto && !respondida
                        ? "border-rose-500/50 bg-rose-950/10"
                        : respondida
                        ? "border-sky-500/20"
                        : "border-white/10"
                    }`}
                    disabled={bloqueado}
                  >
                    {/* Encabezado pregunta */}
                    <div className="mb-4 flex items-start gap-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold transition-colors ${
                        mostrarFeedback
                          ? respondioCorrectamente
                            ? "bg-emerald-500 text-white"
                            : "bg-rose-500 text-white"
                          : resultado?.incompleto && !respondida
                          ? "bg-rose-500 text-white"
                          : respondida
                          ? "bg-sky-500 text-white"
                          : "bg-slate-700/60 text-slate-400"
                      }`}>
                        {mostrarFeedback
                          ? respondioCorrectamente
                            ? <CheckCircle2 size={14} />
                            : <XCircle size={14} />
                          : index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <legend className="pt-0.5 text-sm font-semibold leading-snug text-slate-100">
                          {pregunta.pregunta}
                        </legend>
                        {resultado?.incompleto && !respondida && (
                          <p className="mt-1 text-xs font-medium text-rose-400">
                            ↑ Esta pregunta requiere una respuesta
                          </p>
                        )}
                        {mostrarFeedback && !respondioCorrectamente && (
                          <p className="mt-1 text-xs font-medium text-emerald-400">
                            ↓ La respuesta correcta está marcada en verde
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-2 sm:pl-10">
                      {(pregunta.respuestas || []).slice(0, 5).map((opcion, opcionIdx) => {
                        const seleccionada = String(respuestas[index]) === String(opcionIdx);
                        const esCorrecta = esRespuestaCorrecta(opcion);

                        let opcionClases = "";
                        let indicador = null;

                        if (mostrarFeedback) {
                          if (seleccionada && esCorrecta) {
                            opcionClases = "border-emerald-400/50 bg-emerald-500/15 text-emerald-100";
                            indicador = <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />;
                          } else if (seleccionada && !esCorrecta) {
                            opcionClases = "border-rose-400/50 bg-rose-500/15 text-rose-100";
                            indicador = <XCircle size={15} className="mt-0.5 shrink-0 text-rose-400" />;
                          } else if (!seleccionada && esCorrecta) {
                            opcionClases = "border-emerald-400/30 bg-emerald-500/5 text-emerald-200";
                            indicador = <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-500/70" />;
                          } else {
                            opcionClases = "border-white/5 bg-slate-950/20 text-slate-500 opacity-40";
                            indicador = <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-slate-700" />;
                          }
                        } else {
                          opcionClases = seleccionada
                            ? "border-sky-400/40 bg-sky-500/10 text-sky-100"
                            : "border-white/10 bg-slate-950/40 text-slate-200 hover:border-white/20 hover:bg-slate-800/60";
                          indicador = (
                            <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                              seleccionada ? "border-sky-400 bg-sky-400" : "border-slate-500 bg-transparent"
                            }`}>
                              {seleccionada && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </span>
                          );
                        }

                        return (
                          <div
                            key={`${pregunta.item}-${index}-${opcionIdx}`}
                            role="radio"
                            aria-checked={seleccionada}
                            tabIndex={bloqueado ? -1 : 0}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              if (bloqueado) return;
                              setRespuestas((prev) => ({ ...prev, [index]: String(opcionIdx) }));
                            }}
                            onKeyDown={(e) => {
                              if (bloqueado) return;
                              if (e.key === " " || e.key === "Enter") {
                                e.preventDefault();
                                setRespuestas((prev) => ({ ...prev, [index]: String(opcionIdx) }));
                              }
                            }}
                            className={`flex min-w-0 select-none items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all ${
                              mostrarFeedback ? "" : (bloqueado ? "opacity-70" : "cursor-pointer")
                            } ${opcionClases}`}
                          >
                            {indicador}
                            <span className="min-w-0 flex-1 leading-snug">{opcion.opcion}</span>
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })
            )}

            {/* Resultado: incompleto */}
            {resultado?.incompleto && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                <span>
                  <span className="font-semibold">
                    {resultado.total - resultado.respondidas} pregunta{resultado.total - resultado.respondidas !== 1 ? "s" : ""} sin responder.
                  </span>{" "}
                  Las preguntas marcadas en rojo requieren una respuesta antes de enviar.
                </span>
              </div>
            )}

            {/* Resultado: reprobado o aprobado */}
            {resultado && !resultado.incompleto && (
              <div className={`rounded-2xl border p-5 ${
                resultado.aprobado
                  ? "border-emerald-500/30 bg-emerald-950/20"
                  : "border-rose-400/30 bg-rose-950/20"
              }`}>
                {/* Título */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                    resultado.aprobado
                      ? "border-emerald-500/30 bg-emerald-950/60"
                      : "border-rose-500/30 bg-rose-950/60"
                  }`}>
                    {resultado.aprobado
                      ? <CheckCircle2 size={20} className="text-emerald-400" />
                      : <XCircle size={20} className="text-rose-400" />}
                  </div>
                  <p className={`text-lg font-bold ${resultado.aprobado ? "text-emerald-300" : "text-rose-300"}`}
                    style={{ fontFamily: "var(--font-display)" }}>
                    {resultado.aprobado ? "¡Evaluación aprobada!" : "No alcanzaste la nota mínima"}
                  </p>
                </div>

                {/* Puntaje grande */}
                <div className="mb-1 flex items-end gap-2">
                  <span className={`text-5xl font-black leading-none ${resultado.aprobado ? "text-emerald-300" : "text-rose-300"}`}>
                    {resultado.notaObtenida}
                  </span>
                  <span className="mb-1 text-sm text-slate-500">/ {resultado.notaMinima} mín.</span>
                </div>

                {/* Barra de puntaje */}
                <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-700/60">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${resultado.aprobado ? "bg-emerald-500" : "bg-rose-500"}`}
                    style={{ width: `${Math.min(100, resultado.notaMinima > 0 ? (resultado.notaObtenida / resultado.notaMinima) * 100 : 100)}%` }}
                  />
                </div>

                {/* Chips de stats */}
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 size={11} /> {resultado.correctas} correctas
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300">
                    <XCircle size={11} /> {resultado.total - resultado.correctas} incorrectas
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-400">
                    {resultado.total} preguntas
                  </span>
                </div>

                {/* Anexos RITRAN */}
                {resultado.aprobado && anexosRitran.length > 0 && (
                  <div className="mt-4 space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Documentos RITRAN
                    </p>
                    {anexosRitran.map((anexo) => {
                      const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
                      const fileName = anexo.rutaServer?.split(/[\\/]/).pop();
                      const url = `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`;
                      return (
                        <div key={anexo.id} className="rounded-xl border border-sky-400/20 bg-sky-500/5 overflow-hidden">
                          <div className="flex items-center gap-3 px-4 py-2.5 border-b border-sky-400/10">
                            <BookOpen size={14} className="shrink-0 text-sky-300" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-sky-300">
                                {anexo.nombreAnexo || `Anexo ${anexo.id}`}
                              </p>
                              {anexo.comentario && (
                                <p className="truncate text-xs text-slate-400">{anexo.comentario}</p>
                              )}
                            </div>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 text-xs text-sky-400 hover:text-sky-200 transition"
                            >
                              Abrir ↗
                            </a>
                          </div>
                          <iframe
                            src={url}
                            title={anexo.nombreAnexo || `Anexo ${anexo.id}`}
                            className="w-full"
                            style={{ height: "500px", border: "none" }}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Info extra */}
                {resultado.aprobado ? (
                  <p className="mt-3 text-sm text-slate-400">
                    Firma el formulario para generar tu constancia de capacitación.
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-slate-400">
                    Intento {Math.min(intentos, MAX_INTENTOS)} de {MAX_INTENTOS}
                    {intentos < MAX_INTENTOS
                      ? ` · Te quedan ${MAX_INTENTOS - intentos} intento${MAX_INTENTOS - intentos === 1 ? "" : "s"}.`
                      : " · Debes volver a revisar el curso para habilitar la evaluación."}
                  </p>
                )}
              </div>
            )}

            {/* Error al guardar (reemplaza alert nativo) */}
            {errorGuardado && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                <span className="flex-1">{errorGuardado}</span>
                <button
                  type="button"
                  onClick={() => setErrorGuardado("")}
                  className="shrink-0 text-rose-400 transition hover:text-rose-200"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Acciones */}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:gap-3">
              {resultado?.aprobado ? (
                <button
                  type="button"
                  onClick={() => setMostrarModalFirma(true)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 sm:w-auto sm:py-2.5"
                >
                  <Send size={15} />
                  <span className="sm:hidden">Firmar evaluación</span>
                  <span className="hidden sm:inline">Enviar y firmar evaluación</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!cursoCompleto || preguntas.length === 0 || (resultado && !resultado.incompleto)}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold transition sm:w-auto sm:py-2.5 ${
                    !cursoCompleto || preguntas.length === 0 || (resultado && !resultado.incompleto)
                      ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                      : "cursor-pointer border-sky-400/40 bg-sky-500 text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400"
                  }`}
                >
                  <Send size={15} />
                  <span className="sm:hidden">Enviar</span>
                  <span className="hidden sm:inline">Enviar respuestas</span>
                </button>
              )}

              {resultado && !resultado.aprobado && intentos < MAX_INTENTOS && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 sm:w-auto sm:py-2.5"
                >
                  <RotateCcw size={14} />
                  <span className="sm:hidden">Reintentar</span>
                  <span className="hidden sm:inline">Intentar de nuevo</span>
                </button>
              )}

              <Link
                to={`/dashboard/cursos/${curso.idCurso}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 sm:w-auto sm:py-2.5"
              >
                <ArrowLeft size={14} />
                <span className="sm:hidden">Ir al curso</span>
                <span className="hidden sm:inline">Volver al curso</span>
              </Link>
            </div>
          </form>
        </>
      )}

      {mostrarModalFirma && curso?.curso?.toUpperCase().trim() === "RITRAN" ? (
        <ModalFirmaRitran
          user={user}
          anexos={
            anexosRitran.length > 0
              ? anexosRitran
              : (curso?.contenidos?.[0]?.anexos || [])
          }
          preguntas={preguntas}
          respuestas={respuestas}
          onClose={() => setMostrarModalFirma(false)}
          onConfirmar={handleConfirmarFirma}
        />
      ) : mostrarModalFirma ? (
        <ModalFirma
          preguntas={preguntas}
          respuestas={respuestas}
          onClose={() => setMostrarModalFirma(false)}
          onConfirmar={handleConfirmarFirma}
        />
      ) : null}

      {certificadoData && (
        <CertificadoDescarga
          {...certificadoData}
          onClose={() => navigate(`/dashboard/cursos/${curso.idCurso}`)}
        />
      )}
    </div>
  );
}

export default CursoFormulario;
