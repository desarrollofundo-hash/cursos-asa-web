import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { esRespuestaCorrecta } from "../lib/utils";
import { getQuizAttempts, setQuizAttempts } from "../utils/sessionState";

const MAX_INTENTOS = 3;

function Cuestionario({ preguntas = [], notaMinima, cursoId = "", onVolver }) {
  const navigate = useNavigate();

  const [shuffled] = useState(() =>
    [...preguntas].sort(() => Math.random() - 0.5),
  );
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState({});
  const [seleccionada, setSeleccionada] = useState(null);
  const [finalizado, setFinalizado] = useState(false);
  const [intentos, setIntentos] = useState(() => getQuizAttempts(cursoId));

  const total = shuffled.length;
  const preguntaActual = shuffled[indice] || {
    pregunta: "Pregunta no disponible",
    opciones: [],
  };

  // Puntaje máximo posible si se respondieran todas las preguntas correctamente.
  const notaMaxima = shuffled.reduce((acc, p) => {
    const opcionCorrecta = p.respuestas?.find((r) => esRespuestaCorrecta(r));
    return acc + Number(opcionCorrecta?.puntaje || 0);
  }, 0);

  // La nota mínima siempre debe venir del API (notaMinAprob del curso). Solo si el
  // API no la envía se calcula un 70% del puntaje máximo como respaldo, en vez de
  // usar un número fijo que podría ser inalcanzable.
  const notaMinimaNum = Number(notaMinima);
  const notaMinimaFinal =
    notaMinima != null && Number.isFinite(notaMinimaNum)
      ? notaMinimaNum
      : Math.round(notaMaxima * 0.7);

  const calcularNota = (respuestasObj) =>
    Object.entries(respuestasObj).reduce((acc, [i, r]) => {
      const opcion = shuffled[Number(i)]?.respuestas?.[Number(r)];
      return esRespuestaCorrecta(opcion) ? acc + Number(opcion?.puntaje || 0) : acc;
    }, 0);

  if (total === 0) {
    return (
      <div className="py-6 text-center text-slate-300">
        No hay preguntas disponibles para este curso.
      </div>
    );
  }

  if (intentos >= MAX_INTENTOS && !finalizado) {
    return (
      <div className="py-6 text-center">
        <div className="mx-auto mb-4 grid h-24 w-24 place-content-center rounded-full bg-rose-100 text-4xl">
          🚫
        </div>
        <p className="text-lg font-bold text-slate-900">Examen bloqueado</p>
        <p className="mt-2 text-sm text-slate-500">
          Has agotado los {MAX_INTENTOS} intentos permitidos. Debes volver a
          llevar todo el curso para habilitar nuevamente la evaluación.
        </p>
        <button
          type="button"
          onClick={() => navigate("/dashboard/cursos")}
          className="mt-6 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          Volver a cursos
        </button>
      </div>
    );
  }

  const notaObtenida = calcularNota(respuestas);

  const correctas = Object.entries(respuestas).filter(([i, r]) => {
    const opcion = shuffled[Number(i)]?.respuestas?.[Number(r)];
    return esRespuestaCorrecta(opcion);
  }).length;

  const confirmar = () => {
    if (seleccionada === null) return;
    const nuevasRespuestas = { ...respuestas, [indice]: seleccionada };
    setRespuestas(nuevasRespuestas);
    if (indice + 1 >= total) {
      const nota = calcularNota(nuevasRespuestas);
      const aprobado = nota >= notaMinimaFinal;
      if (!aprobado && cursoId) {
        const nuevosIntentos = intentos + 1;
        setQuizAttempts(cursoId, nuevosIntentos);
        setIntentos(nuevosIntentos);
      }
      setFinalizado(true);
    } else {
      setIndice((i) => i + 1);
      setSeleccionada(null);
    }
  };

  const reintentar = () => {
    setIndice(0);
    setRespuestas({});
    setFinalizado(false);
    setSeleccionada(null);
  };

  if (finalizado) {
    const aprobado = notaObtenida >= notaMinimaFinal;
    return (
      <div className="py-6 text-center">
        <div
          className={`mx-auto mb-4 grid h-24 w-24 place-content-center rounded-full text-3xl font-bold ${aprobado ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"}`}
        >
          {notaObtenida}
        </div>
        <p className="text-lg font-bold text-slate-900">
          {correctas} de {total} respuestas correctas
        </p>
        <p className="text-sm text-slate-500">Nota mínima para aprobar: {notaMinimaFinal}</p>
        {aprobado ? (
          <p className="mt-2 font-semibold text-emerald-600">
            ¡Felicitaciones, aprobaste el cuestionario!
          </p>
        ) : (
          <>
            <p className="mt-2 font-semibold text-rose-500">
              No alcanzaste la nota mínima de {notaMinimaFinal}. ¡Sigue practicando!
            </p>
            {intentos < MAX_INTENTOS ? (
              <p className="mt-1 text-xs text-slate-400">
                Intento {intentos} de {MAX_INTENTOS} — te queda{" "}
                {MAX_INTENTOS - intentos} intento{MAX_INTENTOS - intentos !== 1 ? "s" : ""}.
              </p>
            ) : (
              <p className="mt-1 text-xs font-semibold text-rose-400">
                Has agotado todos tus intentos. Debes volver a ver el contenido
                del curso para habilitar el examen.
              </p>
            )}
          </>
        )}
        <div className="mt-4 space-y-2">
          {shuffled.map((p, i) => {
            const respuestaUsuario = respuestas[i];
            const opcionSeleccionada = p.respuestas?.[Number(respuestaUsuario)];
            const esCorrecta = esRespuestaCorrecta(opcionSeleccionada);
            const opcionCorrecta = p.respuestas?.find((r) =>
              esRespuestaCorrecta(r),
            );
            return (
              <div
                key={i}
                className={`rounded-xl border px-4 py-3 text-left text-sm ${esCorrecta ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}
              >
                <p className="font-semibold text-slate-800">{p.pregunta}</p>
                <p
                  className={`mt-1 text-xs ${esCorrecta ? "text-emerald-700" : "text-rose-600"}`}
                >
                  {esCorrecta
                    ? `✓ Correcto (+${opcionSeleccionada?.puntaje ?? 0} pts)`
                    : `✗ Tu respuesta: ${opcionSeleccionada?.opcion ?? "—"} — Correcta: ${opcionCorrecta?.opcion ?? "—"}`}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex justify-center gap-3">
          {!aprobado && intentos < MAX_INTENTOS && (
            <button
              type="button"
              onClick={reintentar}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reintentar
            </button>
          )}
          {!aprobado && intentos >= MAX_INTENTOS ? (
            <button
              type="button"
              onClick={() => navigate("/dashboard/cursos")}
              className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              Volver a cursos
            </button>
          ) : (
            <button
              type="button"
              onClick={onVolver}
              className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              Volver a videos
            </button>
          )}
        </div>
      </div>
    );
  }

  const progresoPct = Math.round((indice / total) * 100);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>
          Pregunta {indice + 1} de {total}
        </span>
        <span>
          Intento {intentos + 1} de {MAX_INTENTOS} · {progresoPct}% completado
        </span>
      </div>
      <div className="mb-5 h-1.5 w-full rounded-full bg-slate-100">
        <div
          className="h-1.5 rounded-full bg-cyan-500 transition-all"
          style={{ width: `${progresoPct}%` }}
        />
      </div>

      <p className="mb-5 text-base font-semibold text-slate-900">
        {preguntaActual.pregunta}
      </p>

      <div className="space-y-3">
        {(preguntaActual.respuestas || []).slice(0, 5).map((respuesta, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSeleccionada(i)}
            className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
              seleccionada === i
                ? "border-cyan-400 bg-cyan-50 text-cyan-800 ring-1 ring-cyan-300"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <span
              className={`mr-3 inline-grid h-5 w-5 place-content-center rounded-full text-xs font-bold ${seleccionada === i ? "bg-cyan-600 text-white" : "bg-slate-200 text-slate-600"}`}
            >
              {String.fromCharCode(65 + i)}
            </span>
            {respuesta.opcion}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={confirmar}
        disabled={seleccionada === null}
        className="mt-6 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {indice + 1 >= total
          ? "Finalizar cuestionario"
          : "Siguiente pregunta →"}
      </button>
    </div>
  );
}

export default Cuestionario;
