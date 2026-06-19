import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import ModalFirma from "./ModalFirma";
import CertificadoDescarga from "./CertificadoDescarga";
import { subirFirma } from "../services/post/subirFirma";
import {
  guardarCursoCapacitadoCab,
  guardarCursoCapacitadoDet,
} from "../services/post/guardarCursoCapacitado";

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

function CursoFormulario() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userData, setUserData] = useState(null);
  const [seed] = useState(() => Date.now());
  const [respuestas, setRespuestas] = useState({});
  const [resultado, setResultado] = useState(null);
  const [mostrarModalFirma, setMostrarModalFirma] = useState(false);
  const [certificadoData, setCertificadoData] = useState(null);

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

  const vistos = useMemo(() => {
    try {
      const guardados = localStorage.getItem(`vistos-${id}`);
      const ids = guardados ? JSON.parse(guardados) : [];
      return new Set(ids);
    } catch {
      return new Set();
    }
  }, [id]);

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
            estadoContenido === "FINALIZADO" ||
            localStorage.getItem(`aprobado-${id}`) === "true";

          if (haPasadoFecha && !esAprobado) {
            setError(
              "Inhabilitado los cursos , comuníquese con el administrador para la reprogramación de cursos.",
            );
            setLoading(false);
            return;
          }
        }

        setCurso(cursoEncontrado || null);
      } catch (err) {
 /*        console.error(err); */
        setError(err.message || "No se pudo cargar el curso.");
      } finally {
        setLoading(false);
      }
    };

    cargarCurso();
  }, [
    id,
    user?.dni,
    user?.fechaInduccion,
    user?.empresaCapacitacion,
    user?.sedeCapacitacion,
    haPasadoFecha,
  ]);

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
  }, [curso]);

  useEffect(() => {
    if (aprobado && curso && !certificadoData) {
      const contenidoPrincipal = curso?.contenidos?.[0];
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
        firmaUrl = `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`;
      } else if (user?.dni) {
        firmaUrl = `${apiBase}/recibir/getfile/${user.dni}.png`;
      }

      setCertificadoData({
        usuario:
          `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim() ||
          "Usuario ASA",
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
    }
  }, [aprobado, curso, user, certificadoData]);

  /*   useEffect(() => {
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

        // Guarda los datos del usuario si el API devuelve un array
        if (Array.isArray(data) && data.length > 0) {
          setUserData(data[0]); // ← Guarda datos del usuario del API
        }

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
  }, [id, user?.dni, user?.fechaInduccion]); */
  /*   useEffect(() => {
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

        console.log("[DEBUG] Respuesta de getCursosUsuario:", data); // ← AÑADE ESTO

        // Guarda los datos del usuario si el API devuelve un array
        if (Array.isArray(data) && data.length > 0) {
          console.log("[DEBUG] userData guardado:", data[0]); // ← Y ESTO
          setUserData(data[0]);
        }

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
  }, [id, user?.dni, user?.fechaInduccion]); */

  const contenidos = useMemo(
    () => curso?.contenidos || [],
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
      curso?.cantPreguntas ??
        curso?.contenidos?.[0]?.cantPreguntas ??
        totalPreguntas,
    );
    const cantidad = Number.isFinite(cantidadApi)
      ? Math.min(totalPreguntas, Math.max(0, Math.floor(cantidadApi)))
      : totalPreguntas;

    const seleccionadas = shuffleWithSeed(allPreguntas, seed).slice(
      0,
      cantidad,
    );

    return seleccionadas.map((pregunta, index) => ({
      ...pregunta,
      respuestas: shuffleWithSeed(pregunta.respuestas || [], seed + index + 1),
    }));
  }, [allPreguntas, curso?.cantPreguntas, curso?.contenidos, seed]);

  const cursoCompleto =
    contenidos.length > 0 &&
    contenidos.every(
      (contenido) =>
        vistos.has(contenido.id) || vistos.has(String(contenido.id)),
    );

  /*  const handleConfirmarFirma = async (firmaBase64) => {
    try {
      console.log("🖊️ Iniciando guardado de firma...");

      if (!firmaBase64) {
        throw new Error("No se recibió la firma.");
      }

      // 1) Subir firma al servidor
      const firmaResponse = await subirFirma({
        firmaBase64,
        dni: user?.dni || "",
      });

      console.log("✅ Firma guardada:", firmaResponse);

      const fechaCapacitacion =
        curso?.contenidos?.find((contenido) => contenido.fechaCapacitacion)
          ?.fechaCapacitacion || null;

      const fechaBase = fechaCapacitacion
        ? new Date(fechaCapacitacion)
        : new Date();

      const fechaStr = fechaBase.toLocaleDateString();
      const horaStr = fechaBase.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      // 2) Calcular nota
      let notaCurso = 0;

      preguntas.forEach((pregunta) => {
        const respuestaSeleccionada = Number(respuestas[pregunta.item]);
        const opcion = pregunta.respuestas?.[respuestaSeleccionada];
        notaCurso += Number(opcion?.puntaje || 0);
      });

      // 3) Preparar usuario para guardar cabecera
      const usuarioPayload = {
        codigo: user?.codigoTrabajador || user?.codigo || user?.dni || "",
        empresa: user?.empresaCapacitacion || user?.Empresa || "",
        sede: user?.sedeCapacitacion || user?.Sede || "",
        nombre:
          `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim(),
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

      console.log("[CursoFormulario] usuarioPayload:", usuarioPayload);

      // 4) Guardar cabecera, guardando el nombre de la firma en "hoja"
      const cabResponse = await guardarCursoCapacitadoCab({
        usuario: usuarioPayload,
        curso: {
          idCurso: curso.idCurso,
          curso: curso.curso,
        },
        nota: notaCurso,
        hoja: firmaResponse?.path || "",
      });

      console.log("✅ Cabecera guardada:", cabResponse);

      const idCabecera =
        cabResponse?.id ??
        cabResponse?.idCodCab ??
        cabResponse?.data?.id ??
        cabResponse?.Id ??
        null;

      if (!idCabecera) {
        throw new Error("No se pudo obtener el ID de la cabecera guardada.");
      }

      // 5) Guardar detalle
      await guardarCursoCapacitadoDet({
        idCabecera,
        curso: {
          idCurso: curso.idCurso,
          curso: curso.curso,
          comentario: curso.comentario || "",
        },
        preguntas,
        respuestas,
      });

      // 6) Cerrar modal y mostrar certificado
      setMostrarModalFirma(false);

      const usuarioNombre =
        `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim();

      // Guardar en localStorage para persistencia local del estado
      localStorage.setItem(`aprobado-${curso.idCurso}`, "true");
      localStorage.setItem(`aprobado-fecha-${curso.idCurso}`, fechaStr);
      localStorage.setItem(`aprobado-hora-${curso.idCurso}`, horaStr);

      const apiBase = String(
        import.meta.env.VITE_PRODUCTION_BASE_URL || "",
      ).replace(/\/+$/, "");
      let firmaUrl = firmaBase64;
      if (firmaResponse?.path) {
        const normalized = String(firmaResponse.path).replace(/^\/+/, "");
        const fileName = normalized.split(/[\\/]/).pop() || normalized;
        firmaUrl = `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`;
      } else if (user?.dni) {
        firmaUrl = `${apiBase}/recibir/getfile/${user.dni}.png`;
      }

      setCertificadoData({
        usuario: usuarioNombre || "Usuario ASA",
        dni: user?.dni || "",
        fecha: fechaStr,
        hora: horaStr,
        cursoNombre: curso?.curso || "",
        firmaUrl,
        fechaCapacitacion,
        razonSocial: user?.razonSocial || "",
        empresaCapacitacion: user?.empresaCapacitacion || "",
        sedeCapacitacion: user?.sedeCapacitacion || "",
      });
    } catch (error) {
      console.error("❌ Error al guardar evaluación:", error);
      alert("Ocurrió un error al guardar la evaluación.");
    }
  };
 */
  const handleConfirmarFirma = async (firmaBase64) => {
    try {
/*       console.log("🖊️ Iniciando guardado de firma..."); */

      if (!firmaBase64) {
        throw new Error("No se recibió la firma.");
      }

      // 1) Subir firma al servidor
      const firmaResponse = await subirFirma({
        firmaBase64,
        dni: user?.dni || "",
      });

      /* console.log("✅ Firma guardada:", firmaResponse); */

      // URL pública para mostrar la firma
      const firmaPublica = `http://190.119.200.124:45490/recibir/getfirma/${user?.dni}.png?t=${Date.now()}`;

      const fechaCapacitacion =
        curso?.contenidos?.find((contenido) => contenido.fechaCapacitacion)
          ?.fechaCapacitacion || null;

      const fechaBase = fechaCapacitacion
        ? new Date(fechaCapacitacion)
        : new Date();

      const fechaStr = fechaBase.toLocaleDateString();
      const horaStr = fechaBase.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      // 2) Calcular nota
      let notaCurso = 0;

      preguntas.forEach((pregunta) => {
        const respuestaSeleccionada = Number(respuestas[pregunta.item]);
        const opcion = pregunta.respuestas?.[respuestaSeleccionada];
        notaCurso += Number(opcion?.puntaje || 0);
      });

      // 3) Preparar usuario para guardar cabecera
      const usuarioPayload = {
        codigo: user?.codigoTrabajador || user?.codigo || user?.dni || "",
        empresa: user?.empresaCapacitacion || user?.Empresa || "",
        sede: user?.sedeCapacitacion || user?.Sede || "",
        nombre:
          `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim(),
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

      /* console.log("[CursoFormulario] usuarioPayload:", usuarioPayload); */

      // 4) Guardar cabecera
      const cabResponse = await guardarCursoCapacitadoCab({
        usuario: usuarioPayload,
        curso: {
          idCurso: curso.idCurso,
          curso: curso.curso,
        },
        nota: notaCurso,
        hoja: firmaResponse?.path || "",
      });

    /*   console.log("✅ Cabecera guardada:", cabResponse); */

      const idCabecera =
        cabResponse?.id ??
        cabResponse?.idCodCab ??
        cabResponse?.data?.id ??
        cabResponse?.Id ??
        null;

      if (!idCabecera) {
        throw new Error("No se pudo obtener el ID de la cabecera guardada.");
      }

      // 5) Guardar detalle
      await guardarCursoCapacitadoDet({
        idCabecera,
        curso: {
          idCurso: curso.idCurso,
          curso: curso.curso,
          comentario: curso.comentario || "",
        },
        preguntas,
        respuestas,
      });

      // 6) Guardar en localStorage
      localStorage.setItem(`firma-${id}`, firmaPublica);
      localStorage.setItem(`aprobado-${id}`, "true");
      localStorage.setItem(`aprobado-fecha-${id}`, fechaStr);
      localStorage.setItem(`aprobado-hora-${id}`, horaStr);

      // 7) Cerrar modal
      setMostrarModalFirma(false);

      const usuarioNombre =
        `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim();

      // 8) Mostrar certificado inmediatamente
      setCertificadoData({
        usuario: usuarioNombre || "Usuario ASA",
        fecha: fechaStr,
        hora: horaStr,
        cursoNombre: curso?.curso || "",
        firmaUrl: firmaPublica,
        fechaCapacitacion,
        razonSocial: user?.razonSocial || "",
        empresaCapacitacion: user?.empresaCapacitacion || "",
        sedeCapacitacion: user?.sedeCapacitacion || "",
      });

      /* console.log("📄 Certificado generado con firma:", firmaPublica); */
    } catch (error) {
    /*   console.error("❌ Error al guardar evaluación:", error); */
      alert("Ocurrió un error al guardar la evaluación.");
    }
  };
  const handleSubmit = (event) => {
    event.preventDefault();

    if (!cursoCompleto || preguntas.length === 0) return;

    let correctas = 0;

    preguntas.forEach((pregunta) => {
      const respuestaSeleccionada = Number(respuestas[pregunta.item]);
      const opcionSeleccionada = pregunta.respuestas?.[respuestaSeleccionada];

      if (opcionSeleccionada?.correcto === "Correcto") {
        correctas += 1;
      }
    });

    const total = preguntas.length;
    const aprobado = total > 0 && correctas === total;

    setResultado({ total, correctas, aprobado });
  };

  const handleRetry = () => {
    setRespuestas({});
    setResultado(null);
  };

  if (loading) {
    return (
      <section className="py-16 text-center text-slate-300">
        <p className="text-lg font-semibold">Cargando formulario...</p>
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
      <div className="mx-auto grid max-w-screen-2xl gap-6">
        <nav className="flex flex-wrap gap-2 px-2 text-slate-400 lg:px-0">
          <Link
            to="/dashboard/cursos"
            className="transition-colors hover:underline"
          >
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={`/dashboard/cursos/${curso.idCurso}`}
            className="transition-colors hover:underline"
          >
            {curso.curso}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-sky-300">Formulario</span>
        </nav>

        <section className="mx-2 rounded-2xl border border-white/10 bg-slate-900/60 p-4 sm:p-6 lg:mx-0">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-balance text-2xl font-bold sm:text-3xl">
                Evaluación de {curso.curso}
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Responde las preguntas para registrar tu aprendizaje.
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
              {curso.nivel || "—"} · {curso.categoria || "General"}
            </span>
          </div>

          {aprobado ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
              <span className="text-4xl">🏆</span>
              <h3 className="mt-3 text-lg font-bold text-emerald-400">
                Curso Aprobado y Completado
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Ya has completado y aprobado la evaluación de este curso. Puedes
                ver o descargar tu certificado.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Link
                  to={`/dashboard/cursos/${curso.idCurso}`}
                  className="rounded-xl border border-white/10 px-5 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                >
                  Volver al curso
                </Link>
              </div>
            </div>
          ) : (
            <>
              {!cursoCompleto ? (
                <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  Debes revisar todo el contenido del curso para habilitar la
                  evaluación.
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
                <div className="grid gap-4">
                  {preguntas.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                      Este curso no tiene preguntas registradas.
                    </div>
                  ) : (
                    preguntas.map((pregunta, index) => (
                      <fieldset
                        key={`${pregunta.item}-${pregunta.pregunta}`}
                        className="rounded-2xl border border-white/10 bg-slate-900/60 p-4"
                        disabled={!cursoCompleto}
                      >
                        <legend className="text-sm font-semibold text-slate-100">
                          {index + 1}. {pregunta.pregunta}
                        </legend>

                        <div className="mt-3 grid gap-2">
                          {(pregunta.respuestas || []).map(
                            (opcion, opcionIdx) => (
                              <label
                                key={`${pregunta.item}-${opcionIdx}`}
                                className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800/60"
                              >
                                <input
                                  type="radio"
                                  name={`pregunta-${pregunta.item}`}
                                  value={opcionIdx}
                                  checked={
                                    String(respuestas[pregunta.item]) ===
                                    String(opcionIdx)
                                  }
                                  onChange={(event) =>
                                    setRespuestas((prev) => ({
                                      ...prev,
                                      [pregunta.item]: event.target.value,
                                    }))
                                  }
                                  className="mt-1 h-4 w-4 accent-sky-400"
                                />
                                <span>{opcion.opcion}</span>
                              </label>
                            ),
                          )}
                        </div>
                      </fieldset>
                    ))
                  )}
                </div>

                {resultado ? (
                  <div
                    className={`rounded-2xl border px-4 py-3 text-sm ${
                      resultado.aprobado
                        ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-400/30 bg-rose-500/10 text-rose-200"
                    }`}
                  >
                    {resultado.aprobado
                      ? "Aprobado con éxito. Por favor, proceda a firmar la evaluación."
                      : "Desaprobado. Vuelve a intentarlo y revisa el curso."}
                    <div className="mt-2 text-xs text-slate-300">
                      Resultado: {resultado.correctas} de {resultado.total}{" "}
                      correctas.
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3">
                  {resultado?.aprobado ? (
                    <button
                      type="button"
                      onClick={() => setMostrarModalFirma(true)}
                      className="cursor-pointer rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                    >
                      Enviar evaluación
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!cursoCompleto || preguntas.length === 0}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                        !cursoCompleto || preguntas.length === 0
                          ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                          : "cursor-pointer border-sky-400/30 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                      }`}
                    >
                      Enviar respuestas
                    </button>
                  )}

                  {resultado && !resultado.aprobado ? (
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                    >
                      Intentar de nuevo
                    </button>
                  ) : null}

                  <Link
                    to={`/dashboard/cursos/${curso.idCurso}`}
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                  >
                    Volver al curso
                  </Link>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {mostrarModalFirma && (
        <ModalFirma
          preguntas={preguntas}
          respuestas={respuestas}
          onClose={() => setMostrarModalFirma(false)}
          onConfirmar={handleConfirmarFirma}
        />
      )}

      {certificadoData && (
        <CertificadoDescarga
          {...certificadoData}
          onClose={() => navigate(`/dashboard/cursos/${curso.idCurso}`)}
        />
      )}
    </section>
  );
}

export default CursoFormulario;
