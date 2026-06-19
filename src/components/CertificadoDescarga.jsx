import { useRef, useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import CodigoQR from "./CodigoQR";

const logointeradina = "/img/interandina1.webp";
const logosantaazul = "/img/santazul.webp";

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
}) {
  const certificadoRef = useRef(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

/*   console.log("DNI:", dni);
 */  useEffect(() => {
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

  const API_URL = import.meta.env.VITE_API_URL;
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

  const urlVerificacion = qrId
    ? `${API_URL}/cursos/PreguntasRespuestas?qr=${qrId}`
    : "";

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
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();

        return new Promise((resolve) => {
          const terminar = () => resolve();

          img.onload = terminar;
          img.onerror = terminar;
        });
      }),
    );
  };

  const handleDescargarPDF = async () => {
    if (!certificadoRef.current) return;

    try {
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

      const safeName = (cursoNombre || "certificado")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      pdf.save(`certificado-${safeName}.pdf`);
    } catch (error) {
     /*  console.error("Error generando el PDF:", error); */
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
    padding: "24px 16px",
  };

  const previewContainerStyle = {
    marginTop: "24px",
    width: "100%",
    maxWidth: "calc(52vh * 1.414)",
    maxHeight: "52vh",
    aspectRatio: "1.414 / 1",
    position: "relative",
    overflow: "hidden",
    borderRadius: "20px",
    border: "2px solid rgba(234, 179, 8, 0.20)",
    backgroundColor: "#ffffff",
    boxShadow: "0 10px 15px -3px rgba(0,0,0,0.10)",
    margin: "24px auto 0",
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
  };

  const subtitleStyle = {
    textAlign: "center",
    color: "#64748b",
    fontSize: "12.5px",
    marginTop: "10px",
    marginBottom: 0,
  };

  /* console.log("firmaUrl =>", firmaUrl); */
  return (
    <div style={modalStyle}>
      <div className="w-full max-w-4xl rounded-3xl border border-white/10 bg-[#0f172a] p-4 sm:p-6 md:p-8 shadow-2xl my-auto mx-auto">
        <div className="text-center">
          <h2 className="mt-2 text-xs md:text-2xl font-bold text-sky-400">
            ¡Felicitaciones por culminar el curso!
          </h2>
          <p className="mt-1 text-xs md:text-sm text-slate-400">
            Tu certificado ha sido generado con vigencia de 1 año.
          </p>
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
                <div
                  style={{
                    height: "10px",
                    width: "100%",
                    borderRadius: "9999px",
                    background:
                      "linear-gradient(90deg, #0ea5e9 0%, #2563eb 50%, #eab308 100%)",
                    marginBottom: "22px",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "40px",
                    marginBottom: "18px",
                  }}
                >
                  <img
                    src={logointeradina}
                    alt="Logo Interandina"
                    crossOrigin="anonymous"
                    style={{
                      height: "70px",
                      width: "70px",
                      objectFit: "contain",
                    }}
                  />
                  <img
                    src={logosantaazul}
                    alt="Logo Santa Azul"
                    crossOrigin="anonymous"
                    style={{
                      height: "70px",
                      width: "70px",
                      objectFit: "contain",
                    }}
                  />
                </div>

                <h3
                  style={{
                    margin: 0,
                    color: "#0f172a",
                    fontSize: "24px",
                    fontWeight: 800,
                    letterSpacing: "0.22em",
                    textTransform: "uppercase",
                  }}
                >
                  CERTIFICADO DE APROBACIÓN
                </h3>

                <p style={subtitleStyle}>
                  Se otorga con orgullo el presente certificado a:
                </p>

                <p
                  style={{
                    marginTop: "16px",
                    marginBottom: 0,
                    color: "#ca8a04",
                    fontSize: "34px",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    lineHeight: 1.1,
                  }}
                >
                  {formatearNombre(usuario)}
                </p>

                <p
                  style={{
                    marginTop: "8px",
                    marginBottom: 0,
                    color: "#475569",
                    fontSize: "15px",
                    lineHeight: 1.8,
                  }}
                >
                  Identificado con DNI: <strong>{dni}</strong>, que pertenece a
                  la empresa:{" "}
                  <span
                    style={{
                      color: "#2563eb",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {formatearNombre(razonSocial)}
                  </span>
                </p>

                <p
                  style={{
                    margin: "20px auto 0",
                    maxWidth: "680px",
                    color: "#334155",
                    fontSize: "14px",
                    lineHeight: 1.6,
                  }}
                >
                  Por haber culminado satisfactoriamente la capacitación:
                </p>

                <div
                  style={{
                    margin: "18px auto 0",
                    maxWidth: "620px",
                    borderRadius: "16px",
                    border: "2px solid #bfdbfe",
                    background:
                      "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
                    padding: "16px 18px",
                    boxShadow: "0 6px 20px rgba(37,99,235,0.08)",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#0369a1",
                      fontSize: "24px",
                      fontWeight: 800,
                      lineHeight: 1.35,
                    }}
                  >
                    {cursoNombre}
                  </p>
                </div>

                <div
                  style={{
                    margin: "22px auto 0",
                    maxWidth: "700px",
                    borderRadius: "14px",
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#f8fafc",
                    padding: "18px",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      margin: "4px 0 0",
                      color: "#64748b",
                      fontSize: "13px",
                      fontStyle: "italic",
                    }}
                  >
                    Fecha Emisión: {fechaCertificado} {horaCertificado} | Fecha
                    Caduca: {fechaExpiracion}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  marginTop: "8px",
                }}
              >
                <div
                  style={{
                    width: "280px",
                    borderTop: "2px solid #cbd5e1",
                    paddingTop: "10px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      height: "64px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: "8px",
                    }}
                  >
                    {firmaUrl ? (
                      <img
                        src={firmaUrl}
                        alt="Firma del alumno"
                        crossOrigin={
                          firmaUrl.startsWith("data:") ? undefined : "anonymous"
                        }
                        style={{
                          height: "56px",
                          objectFit: "contain",
                          backgroundColor: "#ffffff",
                          padding: "4px 16px",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          height: "56px",
                          width: "160px",
                          borderBottom: "1px solid #64748b",
                        }}
                      />
                    )}
                  </div>

                  <span
                    style={{
                      fontSize: "10px",
                      color: "#64748b",
                      fontWeight: 600,
                    }}
                  >
                    Firma del Participante
                  </span>

                  <div
                    style={{
                      marginTop: "14px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CodigoQR valor={urlVerificacion} />
                    <span
                      style={{
                        fontSize: "9px",
                        color: "#64748b",
                      }}
                    >
                      Escanee para verificar autenticidad
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={handleDescargarPDF}
            className="cursor-pointer rounded-xl bg-yellow-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-yellow-500/20 transition hover:bg-yellow-400"
          >
            <span className="sm:hidden">📥 Descargar</span>
            <span className="hidden sm:inline">
              📥 Descargar Certificado (PDF)
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <span className="sm:hidden">Cursos</span>
            <span className="hidden sm:inline">Volver a Cursos</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default CertificadoDescarga;
