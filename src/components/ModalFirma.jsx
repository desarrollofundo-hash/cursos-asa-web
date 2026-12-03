import { useEffect, useRef, useState } from "react";
import {
  FileSignature,
  Lock,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Loader2,
  X,
  Eraser,
} from "lucide-react";
import { esRespuestaCorrecta } from "../lib/utils";

function ModalFirma({ preguntas = [], respuestas = {}, onClose, onConfirmar }) {
  const canvasRef  = useRef(null);
  const containerRef = useRef(null);

  const [isDrawing,      setIsDrawing]      = useState(false);
  const [hasSigned,      setHasSigned]      = useState(false);
  const [aceptaFirma,    setAceptaFirma]    = useState(false);
  const [enviando,       setEnviando]       = useState(false);
  const [resumenAbierto, setResumenAbierto] = useState(false);

  // ── Inicializar / redimensionar canvas ──────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const inicializar = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width  || 500;
      const h = rect.height || 180;

      if (canvas.width !== w || canvas.height !== h) {
        const tmp = document.createElement("canvas");
        tmp.width  = canvas.width;
        tmp.height = canvas.height;
        tmp.getContext("2d").drawImage(canvas, 0, 0);

        canvas.width  = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(tmp, 0, 0);
      }
    };

    const t = setTimeout(inicializar, 250);
    window.addEventListener("resize", inicializar);
    return () => { clearTimeout(t); window.removeEventListener("resize", inicializar); };
  }, []);

  // ── Touch events (passive: false para evitar scroll mientras firma) ─────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onTouchStart = (e) => { if (!aceptaFirma) return; e.preventDefault(); iniciarDibujo(e); };
    const onTouchMove  = (e) => { if (!aceptaFirma) return; e.preventDefault(); dibujar(e); };
    const onTouchEnd   = ()  => detenerDibujo();

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove",  onTouchMove,  { passive: false });
    canvas.addEventListener("touchend",   onTouchEnd);

    return () => {
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove",  onTouchMove);
      canvas.removeEventListener("touchend",   onTouchEnd);
    };
  }, [aceptaFirma, isDrawing]);

  // Limpiar canvas si desmarca la conformidad
  useEffect(() => { if (!aceptaFirma) limpiarCanvas(); }, [aceptaFirma]);

  // ── Helpers de dibujo ───────────────────────────────────────────────────────
  const coords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    if (e.touches?.length) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const iniciarDibujo = (e) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = coords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const dibujar = (e) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = coords(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth   = 2.5;
    ctx.lineCap     = "round";
    ctx.lineJoin    = "round";
    ctx.stroke();
    setHasSigned(true);
  };

  const detenerDibujo = () => setIsDrawing(false);

  const limpiarCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  // ── Enviar ──────────────────────────────────────────────────────────────────
  const handleEnviar = async () => {
    if (!aceptaFirma || !hasSigned || enviando) return;
    const firmaBase64 = canvasRef.current?.toDataURL("image/png");
    if (!firmaBase64) return;
    setEnviando(true);
    try {
      await onConfirmar(firmaBase64);
    } finally {
      setEnviando(false);
    }
  };

  // ── Helpers de resumen ──────────────────────────────────────────────────────
  const respuestaTexto = (pregunta, index) => {
    const idx = respuestas[index];
    if (idx === undefined || idx === null) return "Sin respuesta";
    return pregunta.respuestas?.[Number(idx)]?.opcion || "Sin respuesta";
  };

  const esCorrecta = (pregunta, index) => {
    const idx = Number(respuestas[index]);
    const idxCorrecta = pregunta.respuestas?.findIndex((r) => esRespuestaCorrecta(r));
    return idx === idxCorrecta;
  };

  const totalCorrectas   = preguntas.filter((p, i) => esCorrecta(p, i)).length;
  const totalIncorrectas = preguntas.length - totalCorrectas;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-md">
      <div
        ref={containerRef}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-white/10 bg-slate-900 shadow-2xl"
      >
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2
              className="flex items-center gap-2 text-lg font-bold text-slate-100"
              style={{ fontFamily: "var(--font-login)" }}
            >
              <FileSignature size={18} className="shrink-0 text-sky-400" />
              Registro de firma
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Aprobaste la evaluación. Firma para generar tu constancia de capacitación.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={enviando}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Cuerpo scrollable ── */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">

          {/* Resumen colapsable */}
          <div className="rounded-xl border border-white/10 bg-slate-950/40">
            <button
              type="button"
              onClick={() => setResumenAbierto((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-slate-200">
                Resumen de respuestas
                <span className="flex items-center gap-1.5 text-xs font-normal text-slate-400">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 size={11} /> {totalCorrectas}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-rose-400">
                    <XCircle size={11} /> {totalIncorrectas}
                  </span>
                </span>
              </div>
              <ChevronDown
                size={15}
                className={`shrink-0 text-slate-500 transition-transform duration-200 ${resumenAbierto ? "rotate-180" : ""}`}
              />
            </button>

            {resumenAbierto && (
              <div className="border-t border-white/8 px-4 pb-4 pt-3">
                <div className="flex flex-col gap-2">
                  {preguntas.map((pregunta, index) => {
                    const correcta = esCorrecta(pregunta, index);
                    return (
                      <div
                        key={`${pregunta.item}-${index}`}
                        className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-xs ${
                          correcta
                            ? "border-emerald-500/20 bg-emerald-950/20"
                            : "border-rose-500/20 bg-rose-950/20"
                        }`}
                      >
                        {correcta
                          ? <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-400" />
                          : <XCircle     size={13} className="mt-0.5 shrink-0 text-rose-400" />}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-200">
                            {index + 1}. {pregunta.pregunta}
                          </p>
                          <p className={`mt-0.5 ${correcta ? "text-emerald-300" : "text-rose-300"}`}>
                            {respuestaTexto(pregunta, index)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Conformidad — más destacada */}
          <label className={`flex cursor-pointer select-none items-start gap-3 rounded-xl border p-4 text-sm transition ${
            aceptaFirma
              ? "border-sky-400/40 bg-sky-500/10 text-sky-100"
              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/8"
          }`}>
            <input
              type="checkbox"
              checked={aceptaFirma}
              onChange={(e) => setAceptaFirma(e.target.checked)}
              className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-sky-400"
            />
            <span className="leading-snug">
              Acepto firmar este cuestionario en señal de conformidad, certificando
              que he comprendido y completado la capacitación en su totalidad.
            </span>
          </label>

          {/* Canvas de firma */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Firma aquí:</span>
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

            <div className={`relative overflow-hidden rounded-xl border bg-white transition-all duration-300 ${
              aceptaFirma ? "border-sky-400/30 opacity-100" : "border-white/5 opacity-40"
            }`} style={{ height: "clamp(144px, 22vw, 200px)" }}>
              <canvas
                ref={canvasRef}
                onMouseDown={iniciarDibujo}
                onMouseMove={dibujar}
                onMouseUp={detenerDibujo}
                onMouseLeave={detenerDibujo}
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

        {/* ── Footer ── */}
        <div className="flex items-center justify-end gap-3 border-t border-white/10 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={enviando}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleEnviar}
            disabled={!aceptaFirma || !hasSigned || enviando}
            className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold transition ${
              !aceptaFirma || !hasSigned || enviando
                ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                : "cursor-pointer border-emerald-400/40 bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
            }`}
          >
            {enviando
              ? <><Loader2 size={15} className="animate-spin" /> Enviando...</>
              : <><FileSignature size={15} /> Enviar y finalizar</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalFirma;
