import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Canvas3D from "./Canvas3D";

export default function LoginGlassmorphism() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <main className="relative w-full min-h-screen flex items-center justify-center overflow-hidden bg-slate-950">
      {/* Fondo 3D */}
      <div className="absolute inset-0 z-0">
        <Canvas3D />
      </div>

      {/* Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-3xl border border-white/20 bg-white/10 backdrop-blur-2xl shadow-2xl p-8 space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-cyan-300 mb-4">
              <span className="text-2xl font-bold text-slate-950">A</span>
            </div>
            <h1 className="text-3xl font-black text-white">Bienvenido</h1>
            <p className="text-sm text-slate-300">Accede a tu cuenta ASA Academy</p>
          </div>

          <form className="space-y-4">
            {/* DNI */}
            <div className="group">
              <label className="block text-xs font-semibold text-slate-200 mb-2 uppercase tracking-wider">DNI</label>
              <input
                type="text"
                placeholder="Ingrese su DNI"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 backdrop-blur-sm transition"
              />
            </div>

            {/* Contraseña */}
            <div className="group">
              <label className="block text-xs font-semibold text-slate-200 mb-2 uppercase tracking-wider">Contraseña</label>
              <div className="relative">
                <input
                  type={isPasswordVisible ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 backdrop-blur-sm transition pr-12"
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                >
                  {isPasswordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Checkbox */}
            <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer group">
              <input type="checkbox" className="w-5 h-5 accent-blue-400 cursor-pointer rounded" />
              <span>Mantener sesión abierta</span>
            </label>

            {/* Botón */}
            <button
              type="button"
              className="w-full py-3 bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-400 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-blue-500/50 transition transform hover:-translate-y-1 active:translate-y-0 uppercase tracking-wider text-sm mt-6"
            >
              Iniciar Sesión
            </button>

            {/* Links */}
            <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
              <a href="#" className="hover:text-blue-400 transition">¿Olvidaste tu contraseña?</a>
              <a href="#" className="hover:text-blue-400 transition">Contactar soporte</a>
            </div>
          </form>
        </div>

        {/* Decoración inferior */}
        <div className="absolute inset-x-0 -bottom-20 h-32 bg-gradient-to-t from-blue-500/10 to-transparent blur-3xl -z-10" />
      </div>
    </main>
  );
}
