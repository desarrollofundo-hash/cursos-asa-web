import { Link } from "react-router-dom";
import { useEffect, useMemo, useState, useCallback } from "react";
import { getCursosUsuario } from "../services/get/getCursosUsuario";
import { obtenerImagenCurso } from "../data/imagenesCursos";
import {
  IconBadgePuzzle,
  IconLock,
  IconPlayOutline,
  IconPlaySolid,
  IconAlertCircle,
} from "./icons";
import { RefreshCw, X, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const toTitleCase = (texto = "") =>
  texto
    ? texto.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
    : "";

function SkeletonCard() {
  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 animate-pulse">
      <div className="relative aspect-video bg-slate-800/60">
        <div className="absolute top-2 right-2 h-6 w-20 rounded-lg bg-slate-700/70" />
        <div className="absolute bottom-0 left-0 right-0 p-3 space-y-2">
          <div className="h-3.5 w-3/4 rounded bg-slate-700/70" />
          <div className="h-3 w-1/2 rounded bg-slate-700/50" />
        </div>
      </div>
    </article>
  );
}

const ESTADO_LABELS = {
  FINALIZADO:  "Finalizado",
  COMPLETADO:  "Completado",
  EN_PROGRESO: "En progreso",
  INICIADO:    "Iniciado",
  PENDIENTE:   "Pendiente",
};

const ESTADO_PCT = {
  FINALIZADO:  100,
  COMPLETADO:  100,
  EN_PROGRESO: 50,
  INICIADO:    20,
};

function ProgressBar({ finalizado, estado }) {
  const pct = finalizado
    ? 100
    : (ESTADO_PCT[estado?.toUpperCase()] ?? 0);

  const color = finalizado
    ? "bg-green-400"
    : pct > 0
    ? "bg-sky-400"
    : "bg-sky-500/40";

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/5">
      <div
        className={`h-full transition-all duration-700 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function Cursos() {
  const { user, refreshUser } = useAuth();

  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fullName = user?.nombres
    ? `${user.nombres} ${user.apePat} ${user.apeMat}`
    : "Perfil";

  const razonSocial = user?.razonSocial || "—";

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
    let cancelled = false;

    const cargarCursos = async () => {
      if (!user?.dni || !user?.fechaInduccion) {
        setError("No se encontró un usuario válido en sesión.");
        setLoading(false);
        return;
      }

      // Intentar obtener datos frescos del ERP; si falla, usar sesión actual
      const userFresco = await refreshUser();
      const userActual = userFresco || user;

      if (cancelled) return;

      try {
        const data = await getCursosUsuario({
          dni: userActual.dni,
          fecha: userActual.fechaInduccion.split("T")[0],
        });
        if (!cancelled) setCursos(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setError(err.message || "No se pudieron cargar los cursos.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    cargarCursos();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const esFinalizado = (curso) => {
    const estadoContenido = curso.contenidos?.[0]?.estado;
    return (
      estadoContenido === "FINALIZADO" ||
      estadoContenido === "COMPLETADO" ||
      curso.estadoCurso === 2
    );
  };

  const getBadge = (curso) => {
    const finalizado = esFinalizado(curso);

    if (finalizado) {
      return {
        text: "Finalizado",
        className:
          "from-green-500 via-green-400 to-green-500 border-green-300/50 text-green-950",
      };
    }

    const estadoRaw = curso.contenidos?.[0]?.estado?.toUpperCase() || "PENDIENTE";
    const estadoLabel = ESTADO_LABELS[estadoRaw] || "Pendiente";

    return {
      text: estadoLabel,
      className:
        "from-amber-500 via-amber-400 to-amber-500 border-amber-300/50 text-amber-950",
    };
  };

  const hayCursosPendientesVencidos = useMemo(
    () => haPasadoFecha && cursos.some((curso) => !esFinalizado(curso)),
    [haPasadoFecha, cursos],
  );

  const cursosFinalizados = useMemo(
    () => cursos.filter(esFinalizado).length,
    [cursos],
  );

  const pctProgreso = cursos.length > 0
    ? Math.round((cursosFinalizados / cursos.length) * 100)
    : 0;

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      const userFresco = await refreshUser();
      const userActual = userFresco || user;
      if (!userActual?.dni || !userActual?.fechaInduccion) return;
      const data = await getCursosUsuario({
        dni: userActual.dni,
        fecha: userActual.fechaInduccion.split("T")[0],
      });
      setCursos(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "No se pudieron actualizar los cursos.");
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, refreshUser, user]);

  if (loading) {
    return (
      <section className="px-1 pt-6 sm:pt-2 text-slate-200 sm:px-2">
        {/* Skeleton welcome */}
        <div className="mb-6 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60 p-5">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-slate-700/60 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 rounded bg-slate-700/60" />
              <div className="h-3 w-32 rounded bg-slate-700/40" />
            </div>
            <div className="hidden sm:block h-8 w-32 rounded-xl bg-slate-700/40" />
          </div>
        </div>
        {/* Skeleton grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
        </div>
      </section>
    );
  }

  return (
    <section className="px-1 pt-6 sm:pt-2 text-slate-200 sm:px-2">

      {/* ── Welcome card ── */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-sm">

        {/* Fila única: identidad · progreso · stats · actualizar */}
        <div className="flex items-center gap-4 px-5 py-4">
          {/* Avatar */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-sm font-bold text-white select-none">
            {user?.nombres?.charAt(0)?.toUpperCase() || "U"}
          </div>

          {/* Nombre + empresa */}
          <div className="min-w-0 flex-1 sm:flex-none sm:shrink-0">
            <p className="truncate text-sm font-semibold capitalize text-slate-100 leading-tight">
              {fullName.toLowerCase()}
            </p>
            <p className="truncate text-xs text-slate-500 leading-tight mt-0.5">
              <span className="text-slate-600">Empresa: </span>{razonSocial}
            </p>
          </div>

          {/* Separador — solo desktop */}
          <div className="hidden h-8 w-px shrink-0 bg-white/10 sm:block" />

          {/* Progreso — solo desktop */}
          <div className="hidden sm:block flex-1 min-w-[120px]">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">Progreso</span>
              <span className="text-[11px] font-medium text-slate-400 shrink-0">
                {cursosFinalizados}/{cursos.length}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-400 transition-all duration-700"
                style={{ width: `${pctProgreso}%` }}
              />
            </div>
          </div>

          {/* Separador — solo desktop */}
          <div className="hidden h-8 w-px shrink-0 bg-white/10 sm:block" />

          {/* Stats — solo desktop */}
          <div className="hidden sm:flex shrink-0 items-center divide-x divide-white/[0.06]">
            <div className="pr-4 text-center">
              <p className="text-lg font-bold leading-none text-sky-400" style={{ fontFamily: "var(--font-display)" }}>{cursos.length}</p>
              <p className="mt-1 text-[10px] text-slate-500">Cursos</p>
            </div>
            <div className="px-4 text-center">
              <p className="text-lg font-bold leading-none text-green-400" style={{ fontFamily: "var(--font-display)" }}>{cursosFinalizados}</p>
              <p className="mt-1 text-[10px] text-slate-500">Completados</p>
            </div>
            <div className="pl-4 text-center">
              <p className="text-lg font-bold leading-none text-amber-400" style={{ fontFamily: "var(--font-display)" }}>{cursos.length - cursosFinalizados}</p>
              <p className="mt-1 text-[10px] text-slate-500">Pendientes</p>
            </div>
          </div>

          {/* Separador — solo desktop */}
          <div className="hidden h-8 w-px shrink-0 bg-white/10 sm:block" />

          {/* Botón actualizar */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-400 transition hover:bg-white/10 hover:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Actualizar cursos"
          >
            <RefreshCw size={11} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">{refreshing ? "Actualizando…" : "Actualizar"}</span>
          </button>
        </div>

        {/* Barra de progreso — solo móvil */}
        <div className="sm:hidden px-5 pb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-slate-500">Progreso general</span>
            <span className="text-[11px] font-medium text-slate-400">{cursosFinalizados}/{cursos.length} completados</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-400 transition-all duration-700"
              style={{ width: `${pctProgreso}%` }}
            />
          </div>
        </div>

        {/* Alerta vencimiento */}
        {hayCursosPendientesVencidos && (
          <div className="flex items-center gap-3 border-t border-red-500/20 bg-red-950/20 px-5 py-3 text-sm text-red-200">
            <AlertCircle size={15} className="shrink-0 text-red-400" />
            <span className="flex-1">
              Cursos inhabilitados por fecha vencida. Comuníquese con el administrador para reprogramar.
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 border-t border-rose-400/20 bg-rose-950/20 px-5 py-3">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-400" />
            <p className="flex-1 text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 text-rose-400/60 hover:text-rose-300 transition"
              aria-label="Cerrar"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* ── Grid de cursos ── */}
      <section>
        <h2 className="sr-only">Cursos disponibles</h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cursos.map((curso) => {
            const badge = getBadge(curso);
            const contenidoPrincipal = curso.contenidos?.[0];

            const finalizado =
              badge.text === "Finalizado" ||
              contenidoPrincipal?.estado === "FINALIZADO" ||
              contenidoPrincipal?.estado === "COMPLETADO" ||
              curso.estadoCurso === 2;

            const isDisabled = haPasadoFecha && !finalizado;
            const CardLink = isDisabled ? "div" : Link;
            const linkProps = isDisabled
              ? {}
              : { to: `/dashboard/cursos/${curso.idCurso}` };

            return (
              <article
                key={curso.idCurso}
                className={`group relative h-full overflow-hidden rounded-2xl border transition ${
                  isDisabled
                    ? "border-red-900/30 opacity-70"
                    : "border-white/15 hover:border-white/25 hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
                } focus-within:ring-2 focus-within:ring-sky-400/20`}
              >
                <CardLink
                  {...linkProps}
                  className={`relative isolate flex aspect-video h-full flex-col p-3 ${
                    isDisabled ? "cursor-not-allowed" : ""
                  }`}
                >
                  {/* Fondo imagen */}
                  <div className="absolute inset-0 z-0 bg-linear-to-br from-[#0b2447] via-[#10386a] to-[#021934]" />
                  <img
                    src={obtenerImagenCurso(curso.curso)}
                    alt={curso.curso}
                    className="absolute inset-0 z-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />

                  {/* Gradiente inferior */}
                  <div className="absolute inset-x-0 bottom-0 z-10 h-3/4 bg-gradient-to-t from-black/80 via-black/50 to-transparent" />

                  {/* Badge estado */}
                  <div className="absolute top-2.5 right-2.5 z-20">
                    <span
                      className={`inline-flex items-center gap-1 overflow-hidden rounded-lg border bg-linear-to-br px-2.5 py-1 text-xs font-bold whitespace-nowrap shadow-sm backdrop-blur-sm ${badge.className}`}
                    >
                      <IconBadgePuzzle className="h-3 w-3 flex-none" />
                      {badge.text}
                    </span>
                  </div>

                  {/* Contenido inferior — siempre visible */}
                  <div className="relative z-20 mt-auto flex flex-col gap-2">
                    <h3 className="max-w-[28ch] text-balance text-sm font-semibold leading-snug text-white drop-shadow-sm">
                      {toTitleCase(curso.curso)}
                    </h3>

                    <div className="flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs text-slate-300">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-white/5">
                          <IconPlayOutline className="ml-0.5 h-auto w-1.5 text-slate-300" />
                        </span>
                        Duración:{" "}
                        <span className="font-medium">
                          {contenidoPrincipal?.duracion || "—"}
                        </span>
                      </p>

                      {isDisabled ? (
                        <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-red-500/30 bg-red-950/60 px-2.5 text-xs font-semibold text-red-300">
                          <IconLock className="h-3 w-auto" />
                          Inhabilitado
                        </span>
                      ) : (
                        <span className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-2.5 text-xs font-semibold text-white backdrop-blur-sm transition group-hover:border-white/40 group-hover:bg-white/10">
                          <IconPlaySolid className="h-3 w-auto" />
                          {finalizado ? "Ver curso" : "Ir al curso"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Barra de progreso */}
                  <ProgressBar
                    finalizado={finalizado}
                    estado={contenidoPrincipal?.estado}
                  />
                </CardLink>
              </article>
            );
          })}

          {/* Card próximamente */}
          <article className="group relative h-full overflow-hidden rounded-2xl border border-white/10 opacity-60 pointer-events-none">
            <div className="relative isolate flex aspect-video h-full flex-col">
              <div className="absolute inset-0 z-0 bg-linear-to-br from-slate-900 via-slate-950 to-black" />
              <img
                src="/img/seguridad.webp"
                alt="Curso en desarrollo"
                className="absolute inset-0 z-0 h-full w-full object-cover opacity-50 blur-sm"
                loading="lazy"
                decoding="async"
              />
              <div className="absolute inset-x-0 bottom-0 z-10 h-2/3 bg-linear-to-t from-black/70 to-transparent" />
              <div className="absolute inset-0 z-20 flex items-center justify-center">
                <p className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-2 text-xs font-semibold text-slate-100 backdrop-blur-sm">
                  <IconLock className="h-4 w-4" />
                  Nuevos cursos próximamente
                </p>
              </div>
            </div>
          </article>

          {/* Empty state — sin cursos asignados */}
          {cursos.length === 0 && (
            <article className="col-span-full flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-slate-900/30 p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/60 text-slate-400">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">
                  No tienes cursos asignados
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Comuníquese con el administrador para que le asignen cursos.
                </p>
              </div>
            </article>
          )}
        </div>
      </section>
    </section>
  );
}

export default Cursos;
