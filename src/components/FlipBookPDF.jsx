import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Maximize2, X, ChevronLeft, ChevronRight } from "lucide-react";
import HTMLFlipBook from "@vuvandinh203/react-flipbook";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import {
  getPdfCandidates,
  obtenerPdfBytesDesdeServidor,
} from "../utils/pdfHelpers";
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.js",
  import.meta.url,
).href;

// ── Helpers de video ──────────────────────────────────────────────────────────

const YOUTUBE_RE =
  /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const VIMEO_RE = /(?:vimeo\.com\/)([0-9]+)/;
const VIDEO_EXT_RE = /\.(mp4|webm|ogg|mov)(\?.*)?$/i;

function detectarVideo(href) {
  if (!href) return null;

  const ytMatch = href.match(YOUTUBE_RE);
  if (ytMatch) {
    return {
      tipo: "youtube",
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  const vmMatch = href.match(VIMEO_RE);
  if (vmMatch) {
    return {
      tipo: "vimeo",
      src: `https://player.vimeo.com/video/${vmMatch[1]}?autoplay=1`,
    };
  }

  if (VIDEO_EXT_RE.test(href)) {
    return { tipo: "directo", src: href };
  }

  return null;
}

// ── Modal de video ────────────────────────────────────────────────────────────

function VideoModal({ video, onClose }) {
  // Bloquear scroll de fondo mientras el modal está abierto
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-4xl mx-4">
        {/* Botón cerrar */}
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white transition hover:bg-white/20"
        >
          <span className="text-lg leading-none">✕</span>
          Volver al curso
        </button>

        {/* Contenedor del video */}
        <div className="overflow-hidden rounded-2xl bg-black shadow-2xl">
          {video.tipo === "directo" ? (
            <video
              src={video.src}
              controls
              autoPlay
              className="w-full"
              style={{ maxHeight: "70vh" }}
            />
          ) : (
            <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
              <iframe
                src={video.src}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Video del curso"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Modal pantalla completa ───────────────────────────────────────────────────

function ModalPantallaCompleta({ pdfSource, paginaActual, numPages, onCambiarPagina, onCerrar, onContainerClick }) {
  const [dims, setDims] = useState({
    w: typeof window !== "undefined" ? window.innerWidth  : 375,
    h: typeof window !== "undefined" ? window.innerHeight : 812,
  });
  const [mostrarHint, setMostrarHint] = useState(false);

  // Bloquear scroll y orientación al abrir
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const lockLandscape = async () => {
      try {
        await screen?.orientation?.lock?.("landscape");
      } catch {
        // No soportado (iOS Safari) — mostrar hint si aún está en portrait
        if (window.innerWidth <= window.innerHeight) {
          setMostrarHint(true);
        }
      }
    };
    lockLandscape();

    return () => {
      document.body.style.overflow = prev;
      try { screen?.orientation?.unlock?.(); } catch { /* ignorar */ }
    };
  }, []);

  // Actualizar dimensiones al rotar el dispositivo
  useEffect(() => {
    const update = () => {
      setDims({ w: window.innerWidth, h: window.innerHeight });
      // Ocultar hint cuando el usuario rota a landscape
      if (window.innerWidth > window.innerHeight) setMostrarHint(false);
    };
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Auto-ocultar hint después de 3 s
  useEffect(() => {
    if (!mostrarHint) return;
    const t = setTimeout(() => setMostrarHint(false), 3000);
    return () => clearTimeout(t);
  }, [mostrarHint]);

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCerrar]);

  const TOOLBAR = 96;
  const esLandscape = dims.w > dims.h;
  // En landscape la pantalla es ancha → la página usa toda la altura disponible
  const pageWidth  = esLandscape ? undefined   : dims.w - 16;
  const pageHeight = esLandscape ? dims.h - TOOLBAR : undefined;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-black">

      {/* Hint: gira el celular (solo iOS cuando orientation.lock falla) */}
      {mostrarHint && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-black/90 backdrop-blur-sm"
          onClick={() => setMostrarHint(false)}
        >
          {/* Ícono de celular con animación de giro */}
          <div style={{ animation: "rotar-celular 1.2s ease-in-out infinite" }}>
            <svg viewBox="0 0 40 64" width="48" height="76" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="1" y="1" width="38" height="62" rx="6" stroke="white" strokeWidth="2.5"/>
              <rect x="13" y="56" width="14" height="3" rx="1.5" fill="white" opacity="0.5"/>
              <rect x="14" y="4" width="12" height="2" rx="1" fill="white" opacity="0.4"/>
            </svg>
          </div>
          <p className="text-center text-base font-semibold text-white">
            Gira tu dispositivo
          </p>
          <p className="text-center text-sm text-slate-400">
            Rota el celular para ver el PDF completo
          </p>
          <style>{`
            @keyframes rotar-celular {
              0%   { transform: rotate(0deg);   }
              40%  { transform: rotate(-90deg); }
              60%  { transform: rotate(-90deg); }
              100% { transform: rotate(0deg);   }
            }
          `}</style>
        </div>
      )}

      {/* Barra superior */}
      <div className="flex shrink-0 items-center justify-between px-4 py-2">
        <span className="text-sm text-slate-400">{paginaActual} / {numPages}</span>
        <button
          type="button"
          onClick={onCerrar}
          className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white transition hover:bg-white/20"
        >
          <X size={14} /> Cerrar
        </button>
      </div>

      {/* Página */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-auto"
        onClick={onContainerClick}
      >
        <div className="overflow-hidden rounded-lg bg-white shadow-2xl">
          <Document file={pdfSource} loading={null}>
            <Page
              pageNumber={paginaActual}
              width={pageWidth}
              height={pageHeight}
              renderTextLayer={false}
              renderAnnotationLayer={true}
            />
          </Document>
        </div>
      </div>

      {/* Navegación inferior */}
      <div className="flex shrink-0 items-center justify-center gap-4 px-4 pb-4 pt-2">
        <button
          type="button"
          disabled={paginaActual <= 1}
          onClick={() => onCambiarPagina((p) => Math.max(1, p - 1))}
          className="flex items-center gap-1.5 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-30 enabled:hover:bg-white/20 enabled:active:scale-95"
        >
          <ChevronLeft size={16} /> Anterior
        </button>
        <button
          type="button"
          disabled={paginaActual >= numPages}
          onClick={() => onCambiarPagina((p) => Math.min(numPages, p + 1))}
          className="flex items-center gap-1.5 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-30 enabled:hover:bg-white/20 enabled:active:scale-95"
        >
          Siguiente <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ── FlipBookPDF ───────────────────────────────────────────────────────────────

const FlipBookPDF = ({ pdfUrl }) => {
  const [numPages, setNumPages] = useState(0);
  const [pdfRatio, setPdfRatio] = useState(0.7);
  const [pdfSource, setPdfSource] = useState(null);
  const [pdfError, setPdfError] = useState("");
  const [videoModal, setVideoModal] = useState(null); // { tipo, src }
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 1024,
  );
  const [containerWidth, setContainerWidth] = useState(
    () => typeof window !== "undefined" ? window.innerWidth : 375,
  );
  const [paginaActual, setPaginaActual] = useState(1);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const [orientacion, setOrientacion] = useState(
    () => typeof window !== "undefined" && window.innerWidth > window.innerHeight ? "landscape" : "portrait",
  );

  const containerRef = useRef(null);
  const pageCardRoRef = useRef(null);
  const [pageCardWidth, setPageCardWidth] = useState(0);

  // Callback ref: se llama exactamente cuando el card DOM entra/sale del árbol.
  // Funciona aunque el card solo exista cuando numPages > 0 (PDF ya cargado).
  const pageCardRef = useCallback((node) => {
    if (pageCardRoRef.current) {
      pageCardRoRef.current.disconnect();
      pageCardRoRef.current = null;
    }
    if (node) {
      setPageCardWidth(node.offsetWidth);
      const ro = new ResizeObserver(([entry]) => setPageCardWidth(entry.contentRect.width));
      ro.observe(node);
      pageCardRoRef.current = ro;
    }
  }, []);

  // Medir sincrónicamente antes del primer pintado para evitar flash de ancho incorrecto
  useLayoutEffect(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
  }, []);

  const [bookSize, setBookSize] = useState({
    width: 600,
    height: 850,
  });

  const finalCandidates = useMemo(
    () => getPdfCandidates({ pdf: pdfUrl }),
    [pdfUrl],
  );

  // Detectar cambios de tamaño/orientación
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
      setOrientacion(window.innerWidth > window.innerHeight ? "landscape" : "portrait");
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);


  // Medir ancho real del contenedor (para mobilePageWidth)
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);


  const updateBookSize = (ratio) => {
    if (typeof window === "undefined") return;
    const width = ratio > 1 ? 850 : 600;
    setBookSize({ width, height: Math.round(width / ratio) });
  };

  useEffect(() => {
    let objectUrl = null;

    const loadPdf = async () => {
      try {
        setPdfError("");
        setNumPages(0);

        if (!finalCandidates.length) {
          throw new Error("No se recibió una ruta válida del PDF.");
        }

        for (const candidate of finalCandidates) {
          const result = await obtenerPdfBytesDesdeServidor(candidate);

          if (result?.bytes?.length) {
            const blob = new Blob([result.bytes], {
              type: result.contentType || "application/pdf",
            });

            objectUrl = URL.createObjectURL(blob);
            setPdfSource(objectUrl);
            return;
          }
        }

        throw new Error("No  se cargó ningún PDF");
      } catch (error) {
        setPdfError(error.message || "No se pudo cargar el PDF.");
      }
    };

    loadPdf();

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [finalCandidates, pdfUrl]);

  const onDocumentLoadSuccess = async (pdf) => {
    setPaginaActual(1);
    try {
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const ratio = viewport.width / viewport.height;

      setPdfRatio(ratio);
      updateBookSize(ratio);
    } catch (error) {
      /*   console.error("Error loading page dimensions:", error); */
    } finally {
      setNumPages(pdf.numPages);
    }
  };

  useEffect(() => {
    const handleResize = () => updateBookSize(pdfRatio);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [pdfRatio]);

  // Interceptar clics en links del PDF
  const handleContainerClick = (e) => {
    const anchor = e.target.closest("a");
    if (!anchor) return;

    const video = detectarVideo(anchor.href);
    if (video) {
      e.preventDefault();
      e.stopPropagation();
      setVideoModal(video);
    }
    // Si no es video, el link se abre normalmente (target="_blank" por react-pdf)
  };

  if (pdfError) {
    return (
      <div className="flex justify-center py-6">
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {pdfError}
        </div>
      </div>
    );
  }

  if (!pdfSource) {
    return (
      <div className="flex justify-center py-10 text-white">
        Cargando PDF...
      </div>
    );
  }

  const mobilePageWidth = Math.max(280, containerWidth - 24);

  return (
    <>
      {videoModal && (
        <VideoModal video={videoModal} onClose={() => setVideoModal(null)} />
      )}

      <div
        ref={containerRef}
        className="w-full overflow-hidden"
        onClick={handleContainerClick}
      >
        <Document
          file={pdfSource}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={() => setPdfError("No se pudo cargar el PDF.")}
          loading={<p className="py-10 text-center text-white">Cargando PDF...</p>}
        >
          {numPages > 0 && (
            isMobile ? (
              /* Móvil: una página a la vez con navegación */
              <div className="flex flex-col items-center gap-2 p-3">
                {/* Página */}
                <div ref={pageCardRef} className="relative w-full overflow-hidden rounded-xl bg-white shadow-lg">
                  <Page
                    key={pageCardWidth || mobilePageWidth}
                    pageNumber={paginaActual}
                    width={pageCardWidth || mobilePageWidth}
                    renderTextLayer={false}
                    renderAnnotationLayer={true}
                  />
                  {/* Botón pantalla completa superpuesto */}
                  <button
                    type="button"
                    onClick={() => setPantallaCompleta(true)}
                    className="absolute bottom-2 right-2 flex items-center justify-center rounded-lg bg-black/50 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/70"
                    title="Pantalla completa"
                  >
                    <Maximize2 size={14} />
                  </button>
                </div>

                {/* Controles de navegación */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={paginaActual <= 1}
                    onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-white/15 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 transition disabled:opacity-30 enabled:hover:bg-slate-700 enabled:active:scale-95"
                  >
                    ←
                  </button>

                  <span className="text-xs text-slate-400">
                    {paginaActual} / {numPages}
                  </span>

                  <button
                    type="button"
                    disabled={paginaActual >= numPages}
                    onClick={() => setPaginaActual((p) => Math.min(numPages, p + 1))}
                    className="rounded-lg border border-white/15 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 transition disabled:opacity-30 enabled:hover:bg-slate-700 enabled:active:scale-95"
                  >
                    →
                  </button>
                </div>

                {/* Modal pantalla completa */}
                {pantallaCompleta && (
                  <ModalPantallaCompleta
                    pdfSource={pdfSource}
                    paginaActual={paginaActual}
                    numPages={numPages}
                    onCambiarPagina={setPaginaActual}
                    onCerrar={() => setPantallaCompleta(false)}
                    onContainerClick={handleContainerClick}
                  />
                )}
              </div>
            ) : (
              /* Escritorio: flipbook */
              <div className="flex justify-center py-5">
                <HTMLFlipBook
                  key={`${bookSize.width}x${bookSize.height}`}
                  width={bookSize.width}
                  height={bookSize.height}
                  minWidth={250}
                  maxWidth={1200}
                  minHeight={300}
                  maxHeight={1400}
                  showCover={true}
                  className="overflow-hidden rounded-xl shadow-2xl"
                >
                  {Array.from({ length: numPages }, (_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-center overflow-hidden bg-white"
                    >
                      <Page
                        pageNumber={index + 1}
                        width={bookSize.width}
                        renderTextLayer={false}
                        renderAnnotationLayer={true}
                      />
                    </div>
                  ))}
                </HTMLFlipBook>
              </div>
            )
          )}
        </Document>
      </div>
    </>
  );
};

export default FlipBookPDF;
