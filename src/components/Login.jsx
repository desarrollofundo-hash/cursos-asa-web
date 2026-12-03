import { useMemo, useState, useEffect, useRef } from "react";
import { animate } from "animejs";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Check, Loader2, AlertCircle, X, ShieldCheck, FileText, BarChart2 } from "lucide-react";
import WavyButton from "./WavyButton";
import { loginCursos } from "../services/get/getLogin";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  { icon: FileText,    text: "Cursos con PPT, video y evaluación" },
  { icon: ShieldCheck, text: "Constancias de aprobación automáticas" },
  { icon: BarChart2,   text: "Seguimiento de progreso en tiempo real" },
];

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const savedUser = (() => { try { return localStorage.getItem("remember-user") || ""; } catch { return ""; } })();

  const [username, setUsername]               = useState(savedUser);
  const [password, setPassword]               = useState("");
  const [rememberMe, setRememberMe]           = useState(!!savedUser);
  const [error, setError]                     = useState("");
  const [isLoading, setIsLoading]             = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const panelRef   = useRef(null);
  const counterRef = useRef(null);
  const errorRef   = useRef(null);

  const canSubmit = useMemo(
    () => !isLoading && username.trim() !== "" && password.trim() !== "",
    [isLoading, username, password],
  );

  // 1. Clip-path wipe + contador al montar
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      if (panelRef.current) {
        panelRef.current.style.clipPath = "polygon(0 0, 100% 0, 88% 100%, 0 100%)";
      }
      return;
    }

    // Wipe del panel izquierdo
    if (panelRef.current) {
      const proxy = { v: 0 };
      animate(proxy, {
        v: 1,
        duration: 900,
        ease: "outExpo",
        onUpdate: () => {
          if (!panelRef.current) return;
          const p = proxy.v;
          panelRef.current.style.clipPath =
            `polygon(0 0, ${p * 100}% 0, ${p * 88}% 100%, 0 100%)`;
        },
      });
    }

    // Contador 0 → 500+
    if (counterRef.current) {
      counterRef.current.textContent = "0+";
      const cProxy = { n: 0 };
      animate(cProxy, {
        n: 500,
        duration: 1200,
        delay: 450,
        ease: "outExpo",
        onUpdate: () => {
          if (!counterRef.current) return;
          counterRef.current.textContent = Math.round(cProxy.n) + "+";
        },
      });
    }
  }, []);

  // 2. Shake cuando aparece un error de login
  useEffect(() => {
    if (!error || !errorRef.current) return;
    animate(errorRef.current, {
      keyframes: [
        { translateX: 0 },
        { translateX: -10 },
        { translateX: 10 },
        { translateX: -7 },
        { translateX: 7 },
        { translateX: 0 },
      ],
      duration: 450,
      ease: "linear",
    });
  }, [error]);

  const handleUsernameChange = (e) => {
    setUsername(e.target.value);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const userData = await loginCursos({
        usuario: username.trim(),
        contrasena: password.trim(),
        app: 1,
      });

      login(userData, { usuario: username.trim(), contrasena: password.trim() });

      if (rememberMe) {
        localStorage.setItem("remember-user", username.trim());
      } else {
        localStorage.removeItem("remember-user");
      }

      setTimeout(() => navigate("/dashboard/cursos"), 100);
    } catch (err) {
      setError(err.message || "Usuario o contraseña incorrectos");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFieldFocus = (event) => {
    if (window.innerWidth >= 1024) return;
    const target = event.currentTarget;
    setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  return (
    <main
      className="login-viewport relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#0a0f1e] px-4 py-8 motion-safe:*:[animation-fill-mode:both]"
      style={{ fontFamily: "var(--font-login)" }}
    >
      {/* Glows de fondo */}
      <div className="pointer-events-none absolute -top-48 -left-48 h-[500px] w-[500px] rounded-full bg-sky-600/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-32 h-[400px] w-[400px] rounded-full bg-indigo-700/10 blur-[90px]" />

      {/* Tarjeta principal */}
      <div className="relative z-10 w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 shadow-[0_32px_80px_rgba(0,0,0,0.6)]"
        style={{ minHeight: 520 }}
      >
        <div className="grid h-full grid-cols-1 lg:grid-cols-[1.15fr_1fr]">

          {/* ── Panel izquierdo con diagonal ── */}
          <section
            ref={panelRef}
            className="relative hidden flex-col justify-between overflow-hidden px-10 py-12 lg:flex"
            style={{
              background: "linear-gradient(150deg, #0ea5e9 0%, #0369a1 45%, #1e3a8a 100%)",
              clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)",
              zIndex: 10,
            }}
          >
            {/* Textura de puntos */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />

            {/* Glow interno */}
            <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-blue-900/30 blur-2xl" />

            {/* Contenido */}
            <div className="relative z-10">
              {/* Logo */}
              <img
                src="/img/asa.png"
                alt="Agrícola Santa Azul"
                className="animate-fade-up mb-10 h-9 w-auto object-contain brightness-0 invert"
                style={{ animationDelay: "0ms" }}
                draggable={false}
              />

              <h1
                className="animate-fade-up mt-2 max-w-xs text-3xl font-bold leading-tight text-white xl:text-4xl"
                style={{ fontFamily: "var(--font-display)", animationDelay: "60ms" }}
              >
                Capacitación que protege y certifica
              </h1>

              <p
                className="animate-fade-up mt-3 max-w-xs text-sm leading-relaxed text-blue-100/80"
                style={{ animationDelay: "120ms" }}
              >
                Accede a todos tus cursos, evaluaciones y constancias desde un solo lugar.
              </p>

              {/* Features */}
              <ul className="mt-8 flex flex-col gap-3">
                {FEATURES.map(({ icon: Icon, text }, idx) => (
                  <li
                    key={text}
                    className="animate-fade-up motion-reduce:animate-none flex items-center gap-3"
                    style={{ animationDelay: `${180 + idx * 60}ms` }}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 shadow-[0_0_0_2px_rgba(255,255,255,0.15)]">
                      <Icon size={12} className="text-white" strokeWidth={2} />
                    </span>
                    <span className="text-sm font-medium text-white/90">{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Footer del panel */}
            <div className="relative z-10 flex items-center gap-3 border-t border-white/15 pt-6">
              <div className="flex -space-x-2">
                {[bg1, bg2, bg3].map((bg, i) => (
                  <div
                    key={i}
                    className="h-7 w-7 rounded-full border-2 border-white/30 flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ background: bg }}
                  >
                    {["CM", "RV", "LT"][i]}
                  </div>
                ))}
              </div>
              <p className="text-xs text-blue-100/70">
                <span ref={counterRef} className="font-semibold text-white">500+</span> colaboradores capacitados
              </p>
            </div>
          </section>

          {/* ── Panel derecho (formulario) ── */}
          <section className="flex flex-col justify-center bg-[#0d1526] px-8 py-12 sm:px-12">

            {/* Header móvil */}
            <div className="mb-8 lg:hidden">
              <div className="flex justify-center mb-4">
                <img
                  src="/img/asa.png"
                  alt="Agrícola Santa Azul"
                  className="h-8 w-auto object-contain brightness-0 invert"
                  draggable={false}
                />
              </div>
              <ul className="flex flex-col gap-2">
                {FEATURES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/15 border border-sky-500/20">
                      <Icon size={10} className="text-sky-400" strokeWidth={2} />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="animate-fade-up motion-reduce:animate-none">
              <h2
                className="text-2xl font-bold text-slate-100 sm:text-3xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Bienvenido
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Ingresa con tu DNI para acceder a tus cursos
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-10 space-y-5">
              {/* Usuario */}
              <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: "80ms" }}>
                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Usuario:
                </label>
                <input
                  id="username"
                  type="text"
                  placeholder="Ingrese su DNI"
                  autoComplete="username"
                  value={username}
                  onFocus={handleFieldFocus}
                  onChange={handleUsernameChange}
                  className="app-input w-full rounded-xl border px-4 py-3 text-sm text-slate-100 outline-none transition-all duration-200 placeholder:text-slate-500"
                  required
                />
              </div>

              {/* Contraseña */}
              <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: "140ms" }}>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Contraseña:
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={isPasswordVisible ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onFocus={handleFieldFocus}
                    onChange={(e) => { setPassword(e.target.value); setError(""); }}
                    className="app-input w-full rounded-xl border px-4 py-3 pr-12 text-sm text-slate-100 outline-none transition-all duration-200 placeholder:text-slate-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setIsPasswordVisible((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-slate-300 cursor-pointer"
                    aria-label={isPasswordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {isPasswordVisible
                      ? <EyeOff size={17} strokeWidth={1.8} />
                      : <Eye    size={17} strokeWidth={1.8} />}
                  </button>
                </div>
              </div>

              {/* Recordar mis datos */}
              <div
                className="flex items-center gap-2.5 animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: "180ms" }}
              >
                <input
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-sky-400 rounded"
                />
                <label htmlFor="remember" className="cursor-pointer select-none text-sm text-slate-400">
                  Recordar mis datos
                </label>
              </div>

              {/* Error global */}
              {error && (
                <div ref={errorRef} className="animate-fade-up motion-reduce:animate-none flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-950/30 px-4 py-3">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-400" />
                  <p className="flex-1 text-sm text-rose-300">{error}</p>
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

              {/* Botón */}
              <div className="animate-fade-up motion-reduce:animate-none pt-2" style={{ animationDelay: "220ms" }}>
                <WavyButton
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full cursor-pointer"
                  disableTextAnimation={isLoading}
                  textClassName="text-white"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 size={15} className="animate-spin" />
                      Iniciando sesión...
                    </span>
                  ) : (
                    "Iniciar sesión"
                  )}
                </WavyButton>
              </div>
            </form>
          </section>

        </div>
      </div>
    </main>
  );
}

// Colores de avatares en el footer del panel
const bg1 = "linear-gradient(135deg,#0ea5e9,#3b82f6)";
const bg2 = "linear-gradient(135deg,#8b5cf6,#6366f1)";
const bg3 = "linear-gradient(135deg,#10b981,#0ea5e9)";

export default Login;
