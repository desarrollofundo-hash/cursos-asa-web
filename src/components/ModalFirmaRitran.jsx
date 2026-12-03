import { useEffect, useRef, useState } from "react";
import {
  FileSignature,
  ChevronRight,
  ChevronLeft,
  Check,
  Lock,
  Eraser,
  Loader2,
  X,
  AlertCircle,
  Download,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { obtenerPdfBytesDesdeServidor } from "../utils/pdfHelpers";
import { autoRellenarPDF, incrustarFirmaEnPDF } from "../utils/pdfAutoFill";


const buildAnexoUrl = (rutaServer) => {
  const apiBase = String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(/\/+$/, "");
  const fileName = String(rutaServer || "").split(/[/\\]/).pop();
  return fileName ? `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}` : "";
};

function VisorPDFAnexo({ rutaServer, user, firmaDataUrl, onBlobUrlReady, onFilledBytesReady }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const containerRef = useRef(null);
  const [width, setWidth] = useState(500);
  const filledBytesRef = useRef(null); // bytes rellenados, sin firma aún

  useEffect(() => {
    if (!rutaServer) {
      setError(true);
      setLoading(false);
      return;
    }
    let objectUrl = null;
    obtenerPdfBytesDesdeServidor(buildAnexoUrl(rutaServer)).then(async (result) => {
      if (result?.bytes) {
        const filled = await autoRellenarPDF(result.bytes, user);
        filledBytesRef.current = filled;
        onFilledBytesReady?.(filled); // notificar al padre los bytes pre-firma
        const blob = new Blob([filled], { type: "application/pdf" });
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
        onBlobUrlReady?.(objectUrl, filled);
      } else {
        setError(true);
      }
      setLoading(false);
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [rutaServer]);

  // Cuando llega la firma, incrustarla en el PDF ya rellenado
  useEffect(() => {
    if (!firmaDataUrl || !filledBytesRef.current) return;
    let objectUrl = null;
    incrustarFirmaEnPDF(filledBytesRef.current, firmaDataUrl).then((signed) => {
      const blob = new Blob([signed], { type: "application/pdf" });
      objectUrl = URL.createObjectURL(blob);
      setBlobUrl((prev) => { URL.revokeObjectURL(prev); return objectUrl; });
      onBlobUrlReady?.(objectUrl, signed); // también pasa los bytes para descarga posterior
    });
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [firmaDataUrl]);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setWidth(Math.floor(entries[0].contentRect.width));
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="min-h-[200px]">
      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
          <Loader2 size={24} className="animate-spin text-sky-400" />
          <p className="text-sm">Cargando documento...</p>
        </div>
      )}
      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-xl border border-rose-500/20 bg-rose-950/20">
          <AlertCircle size={22} className="text-rose-400" />
          <p className="text-sm text-rose-300">No se pudo cargar el documento.</p>
        </div>
      )}
      {blobUrl && !error && (
        <Document
          file={blobUrl}
          onLoadSuccess={({ numPages: n }) => setNumPages(n)}
          loading={null}
          className="flex flex-col items-center"
        >
          {Array.from({ length: numPages }, (_, i) => (
            <Page
              key={i + 1}
              pageNumber={i + 1}
              width={width > 0 ? width - 2 : undefined}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              className="mb-2 last:mb-0"
            />
          ))}
        </Document>
      )}
    </div>
  );
}

function ModalFirmaRitran({ user, anexos = [], onClose, onConfirmar }) {
  const [paso, setPaso] = useState(0);
  const [aceptados, setAceptados] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [aceptaFirma, setAceptaFirma] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [firmaDataUrl, setFirmaDataUrl] = useState(null);
  const [allSignedData, setAllSignedData] = useState({}); // { [docId]: { url, bytes } } para descarga y subida

  const canvasRef = useRef(null);
  const docScrollRef = useRef(null);
  const filledBytesMapRef = useRef({}); // bytes rellenados (pre-firma) por doc.id

  const documentos = anexos.map((a) => ({
    id: a.id,
    titulo: a.nombreAnexo,
    comentario: a.comentario || "",
    rutaServer: a.rutaServer,
  }));

  const esPasoFirma = paso === documentos.length;
  const docActual = documentos[paso];
  const aceptoDocActual = aceptados[paso] ?? false;
  const currentBlobUrl = allSignedData[docActual?.id]?.url ?? null;

  useEffect(() => {
    if (docScrollRef.current) docScrollRef.current.scrollTop = 0;
  }, [paso]);

  useEffect(() => {
    if (!esPasoFirma) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const init = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 400;
      const h = rect.height || 160;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
      }
    };

    const t = setTimeout(init, 100);
    window.addEventListener("resize", init);

    let drawing = false;

    const getXY = (e) => {
      const r = canvas.getBoundingClientRect();
      const src = e.touches?.[0] ?? e;
      return { x: src.clientX - r.left, y: src.clientY - r.top };
    };

    const onStart = (e) => {
      if (!aceptaFirma) return;
      e.preventDefault();
      const { x, y } = getXY(e);
      const ctx = canvas.getContext("2d");
      ctx.beginPath();
      ctx.moveTo(x, y);
      drawing = true;
    };

    const onMove = (e) => {
      if (!drawing || !aceptaFirma) return;
      e.preventDefault();
      const { x, y } = getXY(e);
      const ctx = canvas.getContext("2d");
      ctx.lineTo(x, y);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      setHasSigned(true);
    };

    const onEnd = () => {
      drawing = false;
      if (canvas.getContext) setFirmaDataUrl(canvas.toDataURL("image/png"));
    };

    canvas.addEventListener("touchstart", onStart, { passive: false });
    canvas.addEventListener("touchmove", onMove, { passive: false });
    canvas.addEventListener("touchend", onEnd);

    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", init);
      canvas.removeEventListener("touchstart", onStart);
      canvas.removeEventListener("touchmove", onMove);
      canvas.removeEventListener("touchend", onEnd);
    };
  }, [esPasoFirma, aceptaFirma]);

  useEffect(() => {
    if (!aceptaFirma && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setHasSigned(false);
    }
  }, [aceptaFirma]);

  const toggleAceptado = (checked) => {
    const nuevo = [...aceptados];
    nuevo[paso] = checked;
    setAceptados(nuevo);
  };

  const limpiarCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
    setFirmaDataUrl(null);
  };

  const handleMouseDown = (e) => {
    if (!aceptaFirma) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing || !aceptaFirma) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ctx = canvasRef.current.getContext("2d");
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setHasSigned(true);
  };

  const handleEnviar = async () => {
    if (!aceptaFirma || !hasSigned || enviando) return;
    // Reducir resolución antes de exportar: canvas pequeño → JPEG liviano
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;
    const small = document.createElement("canvas");
    small.width = 200;
    small.height = 80;
    const ctx2 = small.getContext("2d");
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(0, 0, 200, 80);
    ctx2.drawImage(srcCanvas, 0, 0, 200, 80);
    const firmaBase64 = small.toDataURL("image/jpeg", 0.5);
    if (!firmaBase64) return;
    setEnviando(true);
    try {
      // Incrustar la firma en el momento del envío para evitar race conditions:
      // filledBytesMapRef tiene los bytes ya rellenados (sin firma) de cada doc.
      // Embebemos la firma del canvas ahora mismo, garantizando que la versión
      // final firmada refleja exactamente el trazo actual.
      const pdfsFirmados = await Promise.all(
        documentos.map(async (doc) => {
          const filledBytes = filledBytesMapRef.current[doc.id] || null;
          let bytes = null;
          if (filledBytes) {
            bytes = await incrustarFirmaEnPDF(filledBytes, firmaBase64);
          } else {
            bytes = allSignedData[doc.id]?.bytes || null;
          }
          return { id: doc.id, titulo: doc.titulo, rutaServer: doc.rutaServer, bytes };
        })
      );
      await onConfirmar(firmaBase64, anexos, pdfsFirmados);
    } finally {
      setEnviando(false);
    }
  };

  if (documentos.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 text-center">
          <AlertCircle size={32} className="mx-auto mb-3 text-amber-400" />
          <p className="text-sm text-slate-300">No hay documentos para firmar en este momento.</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
          >
            <X size={14} /> Cerrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-md sm:items-center sm:justify-center sm:p-4">
      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-slate-900 sm:h-auto sm:max-h-[94vh] sm:rounded-2xl sm:border sm:border-white/10 sm:shadow-2xl">

        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2
              className="flex items-center gap-2 text-sm font-bold text-slate-100 sm:text-base"
              style={{ fontFamily: "var(--font-login)" }}
            >
              <FileSignature size={16} className="shrink-0 text-sky-400" />
              Firma de documentos RITRAN
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Revisa y acepta cada documento antes de firmar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={enviando}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Stepper */}
        <div className="shrink-0 border-b border-white/8 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {documentos.map((doc, i) => (
              <div key={doc.id} className="flex shrink-0 items-center gap-1">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    i < paso
                      ? "bg-emerald-500 text-white"
                      : i === paso
                      ? "bg-sky-500 text-white"
                      : "bg-slate-700/60 text-slate-500"
                  }`}
                >
                  {i < paso ? <Check size={13} /> : i + 1}
                </div>
                <span
                  className={`hidden max-w-[70px] text-[10px] font-medium leading-tight sm:block ${
                    i === paso ? "text-sky-300" : i < paso ? "text-emerald-400" : "text-slate-500"
                  }`}
                >
                  {doc.titulo}
                </span>
                <div className={`h-px w-3 shrink-0 ${i < paso ? "bg-emerald-500" : "bg-slate-700"}`} />
              </div>
            ))}
            {/* Paso firma */}
            <div className="flex shrink-0 items-center gap-1">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  esPasoFirma ? "bg-sky-500 text-white" : "bg-slate-700/60 text-slate-500"
                }`}
              >
                <FileSignature size={12} />
              </div>
              <span className={`hidden text-[10px] font-medium sm:block ${esPasoFirma ? "text-sky-300" : "text-slate-500"}`}>
                Firma
              </span>
            </div>
          </div>

          <div className="mt-2">
            <p className="text-xs font-semibold text-slate-200">
              {esPasoFirma
                ? "Paso final: Firma digital"
                : `Documento ${paso + 1} de ${documentos.length}: ${docActual.titulo}`}
            </p>
            {!esPasoFirma && docActual.comentario && (
              <p className="text-[10px] text-slate-500">{docActual.comentario}</p>
            )}
          </div>
        </div>

        {/* Cuerpo scrollable */}
        <div ref={docScrollRef} className="flex-1 overflow-y-auto">
          {/* Todos los visores montados siempre para recibir firmaDataUrl en background */}
          {documentos.map((doc, i) => (
            <div key={doc.id} className={`p-3 sm:p-4 ${(esPasoFirma || i !== paso) ? "hidden" : ""}`}>
              <div className="overflow-hidden rounded-xl border border-white/10 shadow-lg bg-white">
                <VisorPDFAnexo
                  rutaServer={doc.rutaServer}
                  user={user}
                  firmaDataUrl={firmaDataUrl}
                  onBlobUrlReady={(url, bytes) => {
                    setAllSignedData((prev) => ({ ...prev, [doc.id]: { url, bytes } }));
                  }}
                  onFilledBytesReady={(bytes) => {
                    filledBytesMapRef.current[doc.id] = bytes;
                  }}
                />
              </div>
            </div>
          ))}

          {esPasoFirma && (
            <div className="space-y-4 p-4 sm:p-6">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 px-4 py-3">
                <p className="text-sm font-semibold text-emerald-200">¡Documentos revisados!</p>
                <p className="mt-0.5 text-xs text-emerald-300/80">
                  Has revisado los {documentos.length} documentos obligatorios. Acepta y firma para completar tu registro.
                </p>
              </div>

              <label
                className={`flex cursor-pointer select-none items-start gap-3 rounded-xl border p-4 text-sm transition ${
                  aceptaFirma
                    ? "border-sky-400/40 bg-sky-500/10 text-sky-100"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/8"
                }`}
              >
                <input
                  type="checkbox"
                  checked={aceptaFirma}
                  onChange={(e) => setAceptaFirma(e.target.checked)}
                  className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-sky-400"
                />
                <span className="leading-snug">
                  Acepto los {documentos.length} documentos revisados y firmo en señal de conformidad
                  con el Reglamento Interno de Tránsito RITRAN.
                </span>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Dibuja tu firma:</span>
                  <button
                    type="button"
                    onClick={limpiarCanvas}
                    disabled={!aceptaFirma}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition ${
                      aceptaFirma
                        ? "cursor-pointer text-slate-400 hover:bg-white/10 hover:text-white"
                        : "cursor-not-allowed text-slate-700"
                    }`}
                  >
                    <Eraser size={12} /> Limpiar
                  </button>
                </div>

                <div
                  className={`relative overflow-hidden rounded-xl border bg-white transition-all ${
                    aceptaFirma ? "border-sky-400/30 opacity-100" : "border-white/5 opacity-40"
                  }`}
                  style={{ height: "clamp(140px, 22vw, 190px)" }}
                >
                  <canvas
                    ref={canvasRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={() => {
                      setIsDrawing(false);
                      if (canvasRef.current) setFirmaDataUrl(canvasRef.current.toDataURL("image/png"));
                    }}
                    onMouseLeave={() => setIsDrawing(false)}
                    className={`block h-full w-full touch-none ${aceptaFirma ? "cursor-crosshair" : "pointer-events-none"}`}
                  />
                  {!aceptaFirma && (
                    <div className="pointer-events-none absolute inset-0 flex select-none items-center justify-center gap-2 bg-white/80 text-xs font-medium text-slate-500 backdrop-blur-[1px]">
                      <Lock size={13} /> Acepta la conformidad para habilitar la firma
                    </div>
                  )}
                  {aceptaFirma && !hasSigned && (
                    <div className="pointer-events-none absolute inset-0 flex select-none items-center justify-center text-xs text-slate-400">
                      Dibuja tu firma aquí
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/10 px-4 py-3 sm:px-6 sm:py-4">
          {!esPasoFirma ? (
            <div className="space-y-3">
              <label
                className={`flex cursor-pointer select-none items-start gap-3 rounded-xl border p-3 text-sm transition ${
                  aceptoDocActual
                    ? "border-sky-400/40 bg-sky-500/10 text-sky-100"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/8"
                }`}
              >
                <input
                  type="checkbox"
                  checked={aceptoDocActual}
                  onChange={(e) => toggleAceptado(e.target.checked)}
                  className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-sky-400"
                />
                <span className="text-sm leading-snug">He leído y entendido el contenido de este documento.</span>
              </label>

              <div className="flex items-center gap-2">
                {paso > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaso((p) => p - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
                  >
                    <ChevronLeft size={15} /> Anterior
                  </button>
                )}
                {currentBlobUrl && (
                  <a
                    href={currentBlobUrl}
                    download={`${docActual?.titulo || "documento"}.pdf`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
                    title="Descargar documento"
                  >
                    <Download size={15} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => { if (aceptoDocActual) setPaso((p) => p + 1); }}
                  disabled={!aceptoDocActual}
                  className={`ml-auto inline-flex items-center gap-1.5 rounded-xl border px-5 py-2.5 text-sm font-bold transition ${
                    aceptoDocActual
                      ? "cursor-pointer border-sky-400/40 bg-sky-500 text-white hover:bg-sky-400"
                      : "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                  }`}
                >
                  {paso + 1 >= documentos.length ? "Ir a firmar" : "Siguiente documento"}
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaso((p) => p - 1)}
                disabled={enviando}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-40"
              >
                <ChevronLeft size={15} /> Anterior
              </button>
              <button
                type="button"
                onClick={handleEnviar}
                disabled={!aceptaFirma || !hasSigned || enviando}
                className={`ml-auto inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold transition ${
                  !aceptaFirma || !hasSigned || enviando
                    ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                    : "cursor-pointer border-emerald-400/40 bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
                }`}
              >
                {enviando ? (
                  <><Loader2 size={15} className="animate-spin" /> Enviando...</>
                ) : (
                  <><FileSignature size={15} /> Firmar y finalizar</>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ModalFirmaRitran;
