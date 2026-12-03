import { useRef, useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import CodigoQR from "./CodigoQR";
import { IconCertificate, IconCloudDownload } from "./icons";
import { IconArrowLeft } from "./icons";
import {
  Award,
  X,
  CalendarCheck,
  User,
  Clock,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  ArrowDownToLine,
} from "lucide-react";
import API from "../services/api";
import { obtenerPdfBytesDesdeServidor } from "../utils/pdfHelpers";
import { autoRellenarPDF, incrustarFirmaEnPDF } from "../utils/pdfAutoFill";
import { getDocumentoFirmado } from "../services/get/getDocumentoFirmado";

const logointeradina = "/img/interandina1.webp";
const logosantaazul = "/img/santazul.webp";
const firma1Img = "/img/firma1.webp";
const firma2Img = "/img/firma2.webp";
const firma3Img = "/img/firma3.webp";

const EMPRESAS_POR_TIPO = {
  asa: "Agrícola Santa Azul S.R.L.",
  interandina: "Agrícola Interandina S.A.C.",
};

const firmasAutorizadas = [
  {
    src: firma3Img,
    nombre: "Guisela Bravo Caqui",
    cargo: "Coordinador de SST,",
  },

  {
    src: firma2Img,
    nombre: "Abel Guevara Lozano ",
    cargo: " Jefe Sigma",
  },
  {
    src: firma1Img,
    nombre: "Paul Jimenez Z.",
    cargo: "Gerente de Capital Humano",
  },
];

const buildAnexoUrl = (rutaServer) => {
  const apiBase = String(
    import.meta.env.VITE_PRODUCTION_BASE_URL || "",
  ).replace(/\/+$/, "");
  const fileName = String(rutaServer || "")
    .split(/[/\\]/)
    .pop();
  return fileName
    ? `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`
    : "";
};

function CertificadoDescarga({
  usuario,
  dni,
  fecha,
  hora,
  razonSocial,
  fechaCapacitacion,
  cursoNombre,
  firmaUrl,
  qrId,
  onClose,
  anexosRitran = [],
  cursoAnexos = [],
  idCabecera = null,
  vehiculo = "",
  user,
}) {
  const certificadoRef = useRef(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [tipoConstanciaVista, setTipoConstanciaVista] = useState("asa");
  const [descargando, setDescargando] = useState(null); // "asa" | "interandina" | null
  const [exitoso, setExitoso] = useState(null); // "asa" | "interandina" | null
  const [errorDescarga, setErrorDescarga] = useState(null);
  const [descargandoRitran, setDescargandoRitran] = useState(null); // id del anexo descargando
  const [errorRitran, setErrorRitran] = useState(null);

  // documentosRitran: usa los ya firmados (props), si no los del curso original
  const documentosRitran = anexosRitran.length > 0 ? anexosRitran : cursoAnexos;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const width = containerRef.current.offsetWidth;
        setScale(width / 1000);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    handleResize();

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const formatearNombre = (nombre = "") => {
    return nombre
      .toString()
      .toLowerCase()
      .split(" ")
      .filter(Boolean)
      .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
      .join(" ");
  };

  const formatearFecha = (valor) => {
    if (!valor) return "";

    const fechaObj = new Date(valor);

    if (Number.isNaN(fechaObj.getTime())) return valor;

    return fechaObj.toLocaleDateString("es-PE");
  };

  const formatearHora = (valor) => {
    if (!valor) return "";

    const fechaObj = new Date(valor);

    if (Number.isNaN(fechaObj.getTime())) return valor;

    return fechaObj.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const fechaCertificado = fechaCapacitacion
    ? formatearFecha(fechaCapacitacion)
    : fecha || "";

  const horaCertificado = fechaCapacitacion
    ? formatearHora(fechaCapacitacion)
    : hora || "";

  const urlVerificacion = qrId ? String(qrId) : dni;

  const normalizarTipoConstancia = (tipoConstancia = "asa") => {
    const valor = String(tipoConstancia).trim().toLowerCase();

    if (valor === "ia" || valor === "interandina") {
      return "interandina";
    }

    return "asa";
  };

  const obtenerNombreEmpresa = (tipoConstancia = "asa") =>
    EMPRESAS_POR_TIPO[normalizarTipoConstancia(tipoConstancia)];

  const normalizarTexto = (valor = "") =>
    valor
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const empresaConstancia = obtenerNombreEmpresa(tipoConstanciaVista);
  const cursoYaIncluyeEmpresa = (() => {
    const cursoNormalizado = normalizarTexto(cursoNombre);
    const empresaNormalizada = normalizarTexto(empresaConstancia);

    if (!cursoNormalizado || !empresaNormalizada) return false;

    return cursoNormalizado.includes(empresaNormalizada);
  })();

  const calcularExpiracion = () => {
    if (!fechaCertificado) return "";

    const partes = fechaCertificado.split("/").map(Number);

    let date = new Date();

    if (partes.length === 3) {
      const [dia, mes, anio] = partes;

      if (!Number.isNaN(dia) && !Number.isNaN(mes) && !Number.isNaN(anio)) {
        date = new Date(anio, mes - 1, dia);
      }
    }

    date.setFullYear(date.getFullYear() + 1);

    return date.toLocaleDateString("es-PE");
  };

  const fechaExpiracion = calcularExpiracion();

  const esperarImagenes = async (elemento) => {
    const imgs = Array.from(elemento.querySelectorAll("img"));

    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) {
          return Promise.resolve();
        }

        return new Promise((resolve) => {
          const terminar = () => resolve();

          img.onload = terminar;
          img.onerror = terminar;
        });
      }),
    );
  };

  const handleDescargarPDF = async (tipoConstancia = "asa") => {
    if (!certificadoRef.current || descargando) return;

    const tipo = normalizarTipoConstancia(tipoConstancia);
    setDescargando(tipo);
    setExitoso(null);
    setErrorDescarga(null);

    try {
      const tipoConstanciaNormalizado = tipo;
      const elementoOriginal = certificadoRef.current;

      const clon = elementoOriginal.cloneNode(true);

      clon.style.position = "fixed";
      clon.style.left = "-99999px";
      clon.style.top = "0";
      clon.style.background = "#ffffff";
      clon.style.color = "#000000";
      clon.style.width = "1000px";
      clon.style.height = "707px";
      clon.style.transform = "none";

      const logoSantaAzulClon = clon.querySelector('[data-logo="santazul"]');

      const logoInterandinaClon = clon.querySelector(
        '[data-logo="interandina"]',
      );

      const firmaParticipanteClon = clon.querySelector(
        '[data-firma="participante"]',
      );
      const empresaTextoClon = clon.querySelector(
        '[data-empresa="constancia"]',
      );

      if (empresaTextoClon) {
        empresaTextoClon.textContent = obtenerNombreEmpresa(
          tipoConstanciaNormalizado,
        );
      }

      if (tipoConstanciaNormalizado === "asa") {
        if (logoInterandinaClon) {
          logoInterandinaClon.style.display = "none";
        }
      } else {
        if (logoSantaAzulClon) {
          logoSantaAzulClon.style.display = "none";
        }
      }

      if (firmaParticipanteClon) {
        firmaParticipanteClon.style.display = "flex";
      }

      document.body.appendChild(clon);

      await esperarImagenes(clon);

      const canvas = await html2canvas(clon, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        foreignObjectRendering: false,
      });

      document.body.removeChild(clon);

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      pdf.addImage(imgData, "PNG", 0, 0, 297, 210);

      const slugify = (texto) =>
        (texto || "")
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

      const nombreArchivo = slugify(usuario) || "usuario";
      const safeName = slugify(cursoNombre) || "curso";
      const marca = tipoConstanciaNormalizado;

      pdf.save(`constancia-${marca}-${nombreArchivo}-${safeName}.pdf`);

      setExitoso(tipo);
      setTimeout(() => setExitoso(null), 2500);
    } catch {
      setErrorDescarga("No se pudo generar el PDF. Intenta nuevamente.");
    } finally {
      setDescargando(null);
    }
  };

  const modalStyle = {
    position: "fixed",
    inset: 0,
    zIndex: 50,
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    overflowY: "auto",
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    backdropFilter: "blur(10px)",
    padding: "16px",
    paddingTop: "max(env(safe-area-inset-top, 0px), 16px)",
  };

  const previewContainerStyle = {
    width: "100%",
    aspectRatio: "1.414 / 1",
    position: "relative",
    overflow: "hidden",
    borderRadius: "10px",
    backgroundColor: "#ffffff",
    boxShadow:
      "0 0 0 1px rgba(14,165,233,0.2), 0 8px 32px rgba(14,165,233,0.15)",
    fontFamily: "Aharoni",
  };

  const certificadoContentStyle = {
    position: "absolute",
    top: 0,
    left: 0,
    width: "1000px",
    height: "707px",
    padding: "32px",
    boxSizing: "border-box",
    backgroundColor: "#ffffff",
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    fontFamily: "Aharoni",
  };

  const subtitleStyle = {
    textAlign: "center",
    color: "#64748b",
    fontSize: "12.5px",
    marginTop: "10px",
    marginBottom: 0,
    fontFamily: "Aharoni",
  };

  return (
    <div style={modalStyle}>
      <div
        className="w-full max-w-5xl rounded-2xl mx-auto overflow-hidden"
        style={{
          background: "linear-gradient(160deg, #0d1a35 0%, #07101f 100%)",
          boxShadow:
            "0 32px 80px -16px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.06)",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            background: "rgba(255,255,255,0.04)",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* Barra gradiente — rhyme visual con la barra del certificado */}
          <div
            style={{
              height: "3px",
              background:
                "linear-gradient(90deg, #0ea5e9 0%, #2563eb 50%, #eab308 100%)",
            }}
          />
          <div className="flex items-center gap-3 px-5 py-4">
            {/* Award */}
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                background: "rgba(251,191,36,0.15)",
                border: "1px solid rgba(251,191,36,0.25)",
              }}
            >
              <Award size={18} className="text-amber-300" />
            </div>
            {/* Nombre */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white leading-tight truncate">
                  {formatearNombre(usuario)}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-900/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <CheckCircle2 size={9} /> Aprobado
                </span>
              </div>
              <p
                className="mt-0.5 text-[11px] leading-none"
                style={{ color: "rgba(255,255,255,0.45)" }}
              >
                Vigencia 1 año
                {fechaExpiracion && <> · Vence {fechaExpiracion}</>}
              </p>
            </div>
            {/* Cerrar */}
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 transition cursor-pointer hover:bg-white/10"
              style={{ color: "rgba(255,255,255,0.4)" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.color = "rgba(255,255,255,0.9)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color = "rgba(255,255,255,0.4)")
              }
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="p-5">
          {/* Layout de dos columnas en md+ */}
          <div className="flex flex-col md:flex-row md:gap-5 md:items-start">
            {/* ── Columna izquierda: Vista previa ── */}
            <div className="md:flex-1 min-w-0">
              {/* Toggle ASA/IA */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <span
                  className="text-xs font-medium"
                  style={{ color: "rgba(255,255,255,0.4)" }}
                >
                  Vista previa
                </span>
                <div
                  className="flex rounded-lg p-0.5 text-[11px] font-semibold"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                >
                  <button
                    type="button"
                    onClick={() => setTipoConstanciaVista("asa")}
                    className="rounded-md px-3 py-1 transition  cursor-pointer"
                    style={
                      tipoConstanciaVista === "asa"
                        ? {
                            background: "rgba(255,255,255,0.12)",
                            color: "#ffffff",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                          }
                        : { color: "rgba(255,255,255,0.35)" }
                    }
                  >
                    ASA
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoConstanciaVista("interandina")}
                    className="rounded-md px-3 py-1 transition   cursor-pointer "
                    style={
                      tipoConstanciaVista === "interandina"
                        ? {
                            background: "rgba(255,255,255,0.12)",
                            color: "#ffffff",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                          }
                        : { color: "rgba(255,255,255,0.35)" }
                    }
                  >
                    Interandina
                  </button>
                </div>
              </div>

              {/* Vista previa y captura */}
              <div ref={containerRef} style={previewContainerStyle}>
                <div ref={certificadoRef} style={certificadoContentStyle}>
                  <div
                    style={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      textAlign: "center",
                      position: "relative",
                    }}
                  >
                    <div>
                      {/* Línea superior */}
                      <div
                        style={{
                          height: "10px",
                          width: "100%",
                          borderRadius: "9999px",
                          background:
                            "linear-gradient(90deg, #0ea5e9 0%, #2563eb 50%, #eab308 100%)",
                        }}
                      />

                      {/* Logos */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <img
                          src={logointeradina}
                          alt="Logo Interandina"
                          data-logo="interandina"
                          crossOrigin="anonymous"
                          style={{
                            width: "292px",
                            height: "86px",
                            objectFit: "contain",
                          }}
                        />
                        <img
                          src={logosantaazul}
                          alt="Logo Santa Azul"
                          data-logo="santazul"
                          crossOrigin="anonymous"
                          style={{ objectFit: "contain" }}
                        />
                      </div>

                      {/* Título */}
                      <h3
                        style={{
                          margin: 0,
                          color: "black",
                          fontSize: "45px",
                          fontWeight: 900,
                          textTransform: "uppercase",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "12px",
                          whiteSpace: "nowrap",
                          lineHeight: 1,
                        }}
                      >
                        <span
                          style={{
                            width: "28px",
                            height: "28px",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <IconCertificate size={28} />
                        </span>
                        <span
                          style={{
                            display: "inline-block",
                            lineHeight: 1.05,
                            color: "#002060",
                          }}
                        >
                          CONSTANCIA DE ASISTENCIA
                        </span>
                      </h3>

                      <p
                        style={{
                          ...subtitleStyle,
                          color: "#002060",
                          textTransform: "uppercase",
                        }}
                      >
                        Se extiende a la presente constancia a:
                      </p>

                      {/* Nombre */}
                      <p
                        style={{
                          marginTop: "20px",
                          marginBottom: 0,
                          color: "#002060",
                          fontSize: "20px",
                          fontWeight: 900,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          lineHeight: 1.1,
                          fontFamily: "Aharoni",
                        }}
                      >
                        {formatearNombre(usuario)}
                      </p>

                      {/* DNI / Empresa */}
                      <p
                        style={{
                          margin: "20px auto 0",
                          maxWidth: "680px",
                          color: "#002060",
                          fontSize: "15px",
                          lineHeight: 1.8,
                          textTransform: "uppercase",
                          textAlign: "justify",
                          textAlignLast: "left",
                          letterSpacing: "0.08em",
                        }}
                      >
                        con DNI: <strong>{dni}</strong>, DE LA EMPRESA:{" "}
                        <span
                          style={{
                            color: "#002060",
                            fontWeight: 700,
                            letterSpacing: "0.09em",
                          }}
                        >
                          {formatearNombre(razonSocial)}
                        </span>
                      </p>

                      {/* Texto */}
                      <p
                        style={{
                          margin: "1px auto 0",
                          maxWidth: "680px",
                          color: "#002060",
                          fontSize: "14px",
                          textAlign: "justify",
                          textAlignLast: "left",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                        }}
                      >
                        por asistir al curso de{" "}
                        <span
                          className="text-blue-700 font-extrabold"
                          style={{ color: "#002060" }}
                        >
                          {cursoNombre}
                        </span>
                        {!cursoYaIncluyeEmpresa && (
                          <>
                            {" "}
                            de{" "}
                            <span
                              data-empresa="constancia"
                              className="text-blue-700 font-extrabold"
                              style={{ color: "#002060" }}
                            >
                              {empresaConstancia}
                            </span>
                          </>
                        )}
                      </p>

                      {/* Vehículos autorizados (solo RITRAN) */}
                      {vehiculo &&
                        cursoNombre?.toUpperCase().trim() === "RITRAN" && (
                          <p
                            style={{
                              margin: "26px auto 0",
                              maxWidth: "680px",
                              color: "#002060",
                              fontSize: "13px",
                              textAlign: "center",
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>
                              Vehículos autorizados:
                            </span>{" "}
                            <span className="font-extrabold">{vehiculo}</span>
                          </p>
                        )}

                      {/* Fechas */}
                      <div
                        style={{
                          margin: `${vehiculo && cursoNombre?.toUpperCase().trim() === "RITRAN" ? "8px" : "22px"} auto 0`,
                          maxWidth: "700px",
                          padding: "18px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            width: "100%",
                          }}
                        >
                          <p
                            style={{
                              margin: 10,
                              color: "black",
                              fontSize: "13px",
                              textAlign: "left",
                              paddingLeft: "35px",
                            }}
                          >
                            Fecha Emisión: {fechaCertificado}
                          </p>
                          <p
                            style={{
                              margin: 0,
                              color: "black",
                              fontSize: "13px",
                              textAlign: "right",
                              paddingRight: "35px",
                            }}
                          >
                            Fecha Vencimiento: {fechaExpiracion}
                          </p>
                        </div>
                      </div>

                      {/* FIRMAS + QR */}
                      <div
                        style={{
                          marginTop: "6px",
                          width: "100%",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          padding: "8px 4px 0",
                        }}
                      >
                        <div
                          style={{
                            width: "100%",
                            display: "grid",
                            gridTemplateColumns: "repeat(3, 1fr)",
                            alignItems: "end",
                            gap: "20px",
                            minWidth: 0,
                            fontFamily: "Aharoni",
                          }}
                        >
                          {firmasAutorizadas.map((firma, index) => (
                            <div
                              key={firma.src}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "flex-end",
                                minWidth: 0,
                              }}
                            >
                              <div
                                style={{
                                  width: "100%",
                                  height: "84px",
                                  display: "flex",
                                  alignItems: "flex-end",
                                  justifyContent: "center",
                                  marginBottom: "4px",
                                }}
                              >
                                <img
                                  src={firma.src}
                                  alt={`Firma ${index + 1}`}
                                  crossOrigin="anonymous"
                                  style={{
                                    maxWidth: "210px",
                                    maxHeight: "72px",
                                    width: "auto",
                                    height: "auto",
                                    objectFit: "contain",
                                    display: "block",
                                    imageRendering: "auto",
                                  }}
                                />
                              </div>
                              <div
                                style={{
                                  width: "170px",
                                  maxWidth: "100%",
                                  borderTop: "1.5px solid black",
                                  paddingTop: "5px",
                                  textAlign: "center",
                                  fontSize: "12px",
                                  lineHeight: "1.2",
                                  color: "black",
                                  fontWeight: 600,
                                  letterSpacing: "0.02em",
                                  textTransform: "uppercase",
                                }}
                              >
                                <div>{firma.nombre}</div>
                                <div
                                  style={{
                                    marginTop: "2px",
                                    fontSize: "9px",
                                    fontWeight: 500,
                                    color: "black",
                                    letterSpacing: "0.04em",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  {firma.cargo}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* QR */}
                        <div
                          style={{
                            marginTop: "30px",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <div
                            style={{
                              width: "75px",
                              height: "75px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              textAlign: "center",
                            }}
                          >
                            <CodigoQR valor={urlVerificacion} />
                          </div>
                          <span
                            style={{
                              width: "130px",
                              fontSize: "9px",
                              color: "black",
                              textAlign: "center",
                              lineHeight: 1.2,
                              fontWeight: 600,
                            }}
                          >
                            {/*  https://app.agsantaazul.com:45490 */}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Nota de calidad */}
              <p
                className="mt-2 text-center text-[11px]"
                style={{ color: "rgba(255,255,255,0.3)" }}
              >
                El PDF tendrá mayor resolución que esta vista previa.
              </p>
            </div>

            {/* ── Columna derecha: Acciones ── */}
            <div
              className="md:w-72 shrink-0 flex flex-col gap-3 mt-3 md:mt-9 rounded-xl p-4"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {/* Error de descarga */}
              {errorDescarga && (
                <div
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"
                  style={{
                    background: "rgba(239,68,68,0.12)",
                    border: "1px solid rgba(239,68,68,0.3)",
                    color: "#fca5a5",
                  }}
                >
                  <AlertCircle
                    size={13}
                    className="shrink-0"
                    style={{ color: "#f87171" }}
                  />
                  <span className="flex-1">{errorDescarga}</span>
                  <button
                    type="button"
                    onClick={() => setErrorDescarga(null)}
                    className="shrink-0"
                    style={{ color: "#f87171" }}
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {/* ── Botones de descarga ── */}
              <div className="flex flex-col gap-2">
                <p
                  className="text-[11px] font-medium"
                  style={{ color: "rgba(255,255,255,0.4)" }}
                >
                  Descargar constancia
                </p>

                {/* Botón ASA — ámbar con glow */}
                <button
                  type="button"
                  disabled={!!descargando}
                  onClick={() => {
                    setTipoConstanciaVista("asa");
                    handleDescargarPDF("asa");
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
                  style={
                    exitoso === "asa"
                      ? {
                          background:
                            "linear-gradient(135deg, #059669, #047857)",
                          color: "#ffffff",
                          boxShadow: "0 4px 16px rgba(5,150,105,0.35)",
                        }
                      : {
                          background:
                            "linear-gradient(135deg, #f59e0b, #d97706)",
                          color: "#0c0a09",
                          boxShadow: "0 4px 16px rgba(245,158,11,0.35)",
                        }
                  }
                >
                  {descargando === "asa" ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Generando…
                    </>
                  ) : exitoso === "asa" ? (
                    <>
                      <CheckCircle2 size={14} /> ¡Descargado!
                    </>
                  ) : (
                    <>
                      <IconCloudDownload size={14} /> Constancia ASA
                    </>
                  )}
                </button>

                {/* Botón IA — sky-blue con glow */}
                <button
                  type="button"
                  disabled={!!descargando}
                  onClick={() => {
                    setTipoConstanciaVista("interandina");
                    handleDescargarPDF("interandina");
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
                  style={
                    exitoso === "interandina"
                      ? {
                          background:
                            "linear-gradient(135deg, #059669, #047857)",
                          color: "#ffffff",
                          boxShadow: "0 4px 16px rgba(5,150,105,0.35)",
                        }
                      : {
                          background:
                            "linear-gradient(135deg, #0ea5e9, #0284c7)",
                          color: "#ffffff",
                          boxShadow: "0 4px 16px rgba(14,165,233,0.3)",
                        }
                  }
                >
                  {descargando === "interandina" ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Generando…
                    </>
                  ) : exitoso === "interandina" ? (
                    <>
                      <CheckCircle2 size={14} /> ¡Descargado!
                    </>
                  ) : (
                    <>
                      <IconCloudDownload size={14} /> Constancia Interandina
                    </>
                  )}
                </button>
              </div>

              {/* ── Documentos RITRAN ── */}
              {documentosRitran.length > 0 && (
                <div>
                  <div
                    className="border-t my-1"
                    style={{ borderColor: "rgba(255,255,255,0.08)" }}
                  />
                  <p
                    className="text-[11px] font-medium mb-2"
                    style={{ color: "rgba(255,255,255,0.4)" }}
                  >
                    Documentos RITRAN
                  </p>

                  {errorRitran && (
                    <div
                      className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
                      style={{
                        background: "rgba(239,68,68,0.12)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        color: "#fca5a5",
                      }}
                    >
                      <AlertCircle
                        size={13}
                        className="shrink-0"
                        style={{ color: "#f87171" }}
                      />
                      <span className="flex-1">{errorRitran}</span>
                      <button
                        type="button"
                        onClick={() => setErrorRitran(null)}
                        className="shrink-0"
                        style={{ color: "#f87171" }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    {documentosRitran.map((anexo) => {
                      const titulo = anexo.nombreAnexo || `Anexo ${anexo.id}`;
                      const isLoading = descargandoRitran === anexo.id;
                      return (
                        <button
                          key={anexo.id}
                          type="button"
                          disabled={!!descargandoRitran}
                          onClick={async () => {
                            setDescargandoRitran(anexo.id);
                            setErrorRitran(null);
                            try {
                              // 1. Intentar obtener el PDF ya firmado del servidor
                              const dniLimpio = String(dni || "")
                                .trim()
                                .replace(/[^0-9A-Za-z_-]/g, "");
                              const cabLimpio = String(
                                idCabecera || "",
                              ).replace(/[^0-9A-Za-z_-]/g, "");
                              const anexoLimpio = String(
                                anexo.nombreAnexo || "documento",
                              )
                                .trim()
                                .replace(/\.pdf$/i, "");
                              // Preferir rutaFirmado (nombre exacto del DB), fallback construido
                              const fileName = anexo.rutaFirmado
                                ? String(anexo.rutaFirmado).split(/[\\/]/).pop()
                                : cabLimpio
                                  ? `${cabLimpio}_${dniLimpio}_${anexoLimpio}.pdf`
                                  : null;
                              let descargado = false;
                              if (fileName) {
                                try {
                                  const bytes =
                                    await getDocumentoFirmado(fileName);
                                  const url = URL.createObjectURL(
                                    new Blob([bytes], {
                                      type: "application/pdf",
                                    }),
                                  );
                                  const a = document.createElement("a");
                                  a.href = url;
                                  a.download = fileName;
                                  document.body.appendChild(a);
                                  a.click();
                                  document.body.removeChild(a);
                                  setTimeout(
                                    () => URL.revokeObjectURL(url),
                                    10000,
                                  );
                                  descargado = true;
                                } catch {
                                  // PDF firmado no encontrado en servidor — usar fallback
                                }
                              }

                              // 2. Fallback: regenerar desde plantilla + firma
                              if (!descargado) {
                                const result =
                                  await obtenerPdfBytesDesdeServidor(
                                    buildAnexoUrl(anexo.rutaServer),
                                  );
                                if (!result?.bytes)
                                  throw new Error(
                                    "No se pudo obtener el documento.",
                                  );
                                const filled = await autoRellenarPDF(
                                  result.bytes,
                                  user,
                                );
                                let firmaBase64 = null;
                                if (firmaUrl) {
                                  try {
                                    const imgResp = await API.get(firmaUrl, {
                                      responseType: "arraybuffer",
                                    });
                                    const imgBytes = new Uint8Array(
                                      imgResp.data || [],
                                    );
                                    const binary = Array.from(imgBytes)
                                      .map((b) => String.fromCharCode(b))
                                      .join("");
                                    const contentType =
                                      imgResp.headers?.["content-type"] ||
                                      "image/png";
                                    firmaBase64 = `data:${contentType};base64,${btoa(binary)}`;
                                  } catch {
                                    // firma opcional — continuar sin ella
                                  }
                                }
                                const signed = firmaBase64
                                  ? await incrustarFirmaEnPDF(
                                      filled,
                                      firmaBase64,
                                    )
                                  : filled;
                                const url = URL.createObjectURL(
                                  new Blob([signed], {
                                    type: "application/pdf",
                                  }),
                                );
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `${titulo}.pdf`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                setTimeout(
                                  () => URL.revokeObjectURL(url),
                                  10000,
                                );
                              }
                            } catch (err) {
                              setErrorRitran(
                                err.message ||
                                  "No se pudo generar el documento.",
                              );
                            } finally {
                              setDescargandoRitran(null);
                            }
                          }}
                          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-60"
                          style={{
                            border: "1px solid rgba(255,255,255,0.08)",
                            background: "rgba(255,255,255,0.03)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.background =
                              "rgba(255,255,255,0.07)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background =
                              "rgba(255,255,255,0.03)")
                          }
                        >
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              background: "rgba(255,255,255,0.06)",
                              border: "1px solid rgba(255,255,255,0.1)",
                            }}
                          >
                            {isLoading ? (
                              <Loader2
                                size={13}
                                className="animate-spin"
                                style={{ color: "rgba(255,255,255,0.4)" }}
                              />
                            ) : (
                              <FileText
                                size={13}
                                style={{ color: "rgba(255,255,255,0.5)" }}
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-xs font-semibold leading-snug"
                              style={{ color: "rgba(255,255,255,0.85)" }}
                            >
                              {titulo}
                            </p>
                            <p
                              className="text-[10px] leading-none mt-0.5"
                              style={{ color: "rgba(255,255,255,0.35)" }}
                            >
                              {isLoading ? "Generando PDF…" : "Descargar"}
                            </p>
                          </div>
                          {!isLoading && (
                            <ArrowDownToLine
                              size={13}
                              className="shrink-0"
                              style={{ color: "rgba(255,255,255,0.35)" }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Volver ── */}
              <div
                className="pt-3 mt-auto"
                style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
              >
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition"
                  style={{
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "rgba(255,255,255,0.45)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                    e.currentTarget.style.color = "rgba(255,255,255,0.8)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "";
                    e.currentTarget.style.color = "rgba(255,255,255,0.45)";
                  }}
                >
                  <IconArrowLeft size={15} />
                  Volver a Cursos
                </button>
              </div>
            </div>
            {/* /columna derecha */}
          </div>
        </div>
        {/* /p-4 sm:p-5 */}
      </div>
    </div>
  );
}

export default CertificadoDescarga;
