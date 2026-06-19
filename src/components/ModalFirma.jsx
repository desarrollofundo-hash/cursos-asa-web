import { useEffect, useRef, useState } from "react";

function ModalFirma({ preguntas = [], respuestas = {}, onClose, onConfirmar }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [aceptaFirma, setAceptaFirma] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const inicializarCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const newWidth = rect.width || 500;
      const newHeight = rect.height || 144;

      if (canvas.width !== newWidth || canvas.height !== newHeight) {
        // Save current drawing to temp offscreen canvas before resizing
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext("2d");
        tempCtx.drawImage(canvas, 0, 0);

        canvas.width = newWidth;
        canvas.height = newHeight;

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, newWidth, newHeight);
        ctx.drawImage(tempCanvas, 0, 0);
      }
    };

    // Initialize after a delay to allow animations and layouts to settle
    const timer = setTimeout(inicializarCanvas, 250);

    window.addEventListener("resize", inicializarCanvas);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", inicializarCanvas);
    };
  }, []);

  const obtenerCoordenadas = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();

    if (e.touches && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }

    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const iniciarDibujo = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const { x, y } = obtenerCoordenadas(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const dibujar = (e) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const { x, y } = obtenerCoordenadas(e);

    ctx.lineTo(x, y);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    setHasSigned(true);
  };

  const detenerDibujo = () => {
    setIsDrawing(false);
  };

  // Add touch event listeners with passive: false to prevent mobile scrolling while signing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleTouchStart = (e) => {
      if (!aceptaFirma) return;
      e.preventDefault();
      iniciarDibujo(e);
    };

    const handleTouchMove = (e) => {
      if (!aceptaFirma) return;
      e.preventDefault();
      dibujar(e);
    };

    const handleTouchEnd = (e) => {
      detenerDibujo();
    };

    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd);

    return () => {
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
    };
  }, [aceptaFirma, isDrawing]);

  const limpiarCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  useEffect(() => {
    if (!aceptaFirma) {
      limpiarCanvas();
    }
  }, [aceptaFirma]);

  const handleEnviar = () => {
    if (!aceptaFirma || !hasSigned) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const firmaBase64 = canvas.toDataURL("image/png");
    onConfirmar(firmaBase64);
  };

  const obtenerRespuestaSeleccionada = (pregunta) => {
    const indexRespuesta = respuestas[pregunta.item];
    if (indexRespuesta === undefined || indexRespuesta === null) {
      return "Sin respuesta";
    }

    return (
      pregunta.respuestas?.[Number(indexRespuesta)]?.opcion || "Sin respuesta"
    );
  };

  const esCorrecta = (pregunta) => {
    const indexRespuesta = respuestas[pregunta.item];
    const indexCorrecta = pregunta.respuestas?.findIndex(
      (r) => r.correcto === "Correcto",
    );

    return Number(indexRespuesta) === indexCorrecta;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-md animate-fade-in">
      <div
        ref={containerRef}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-white/10 bg-slate-900 p-5 text-slate-100 shadow-2xl sm:p-6"
      >
        <div className="mb-4 border-b border-white/10 pb-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-sky-400">
            <span>📝</span> Registro de Aprobación y Firma
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Has aprobado la evaluación con éxito. Completa los datos para
            registrar tu firma.
          </p>
        </div>

        <div className="scrollbar-thin scrollbar-thumb-slate-700 flex-1 space-y-5 overflow-y-auto pr-1">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-300">
              Resumen de respuestas:
            </h3>

            <div className="grid gap-2">
              {preguntas.map((pregunta, index) => {
                const correcta = esCorrecta(pregunta);
                const respuestaUsuario = obtenerRespuestaSeleccionada(pregunta);

                return (
                  <div
                    key={`${pregunta.item}-${pregunta.pregunta}`}
                    className="rounded-xl border border-white/5 bg-slate-950/40 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-200">
                      {index + 1}. {pregunta.pregunta}
                    </p>
                    <p
                      className={`mt-1 font-medium ${
                        correcta ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      Tu respuesta: {respuestaUsuario}
                    </p>
                    <p className="mt-1 text-slate-400">
                      Estado: {correcta ? "Correcta" : "Incorrecta"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <label className="flex cursor-pointer select-none items-start gap-3 rounded-xl border border-sky-500/10 bg-sky-500/5 p-3 text-xs text-slate-300 transition hover:bg-sky-500/10">
              <input
                type="checkbox"
                checked={aceptaFirma}
                onChange={(e) => setAceptaFirma(e.target.checked)}
                className="mt-0.5 h-4 w-4 cursor-pointer rounded border-white/10 bg-slate-950 accent-sky-400"
              />
              <span>
                Acepto firmar este cuestionario en señal de conformidad,
                certificando que he comprendido y completado la capacitación en
                su totalidad.
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Firme manualmente aquí abajo:
              </span>
              <button
                type="button"
                onClick={limpiarCanvas}
                disabled={!aceptaFirma}
                className={`font-semibold transition ${
                  aceptaFirma
                    ? "cursor-pointer text-sky-400 hover:text-sky-300"
                    : "cursor-not-allowed text-slate-600"
                }`}
              >
                Limpiar firma
              </button>
            </div>

            <div
              className={`relative h-36 overflow-hidden rounded-xl border bg-white transition-all duration-300 ${
                aceptaFirma
                  ? "border-white/15 opacity-100"
                  : "border-white/5 opacity-40"
              }`}
            >
              <canvas
                ref={canvasRef}
                onMouseDown={iniciarDibujo}
                onMouseMove={dibujar}
                onMouseUp={detenerDibujo}
                onMouseLeave={detenerDibujo}
                className={`block h-full w-full touch-none ${
                  aceptaFirma ? "cursor-crosshair" : "pointer-events-none"
                }`}
              />
              {!aceptaFirma && (
                <div className="pointer-events-none absolute inset-0 flex select-none items-center justify-center bg-white/70 text-xs font-medium text-slate-400 backdrop-blur-[1px]">
                  🔒 Debe aceptar la conformidad para habilitar la firma
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/10 bg-transparent px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleEnviar}
            disabled={!aceptaFirma || !hasSigned}
            className={`rounded-xl border px-5 py-2 text-sm font-semibold transition ${
              !aceptaFirma || !hasSigned
                ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                : "cursor-pointer border-sky-400/30 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
            }`}
          >
            Enviar firma y finalizar
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalFirma;
