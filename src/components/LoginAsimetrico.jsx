import { useState } from "react";
import { Eye, EyeOff, Zap } from "lucide-react";
import Canvas3D from "./Canvas3D";

export default function LoginAsimetrico() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <main className="relative w-full min-h-screen flex items-center justify-between overflow-hidden bg-slate-950">
      {/* Fondo 3D */}
      <div className="absolute inset-0 z-0">
        <Canvas3D />
      </div>

      {/* Sección izquierda - Contenido */}
      <div className="relative z-10 w-1/2 px-16 max-w-2xl hidden lg:block">
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-blue-400/50 bg-blue-400/10 backdrop-blur-sm">
              <Zap size={16} className="text-blue-400" />
              <span className="text-sm font-semibold text-blue-300">PLATAFORMA ASA 2026</span>
            </div>
            <h1 className="text-6xl font-black text-white leading-tight">
              Desarrolla tu <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">potencial</span>
            </h1>
            <p className="text-lg text-slate-300 leading-relaxed max-w-lg">
              Accede a cursos especializados, certificaciones profesionales y crece junto a tu equipo.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-8">
            <div className="space-y-2">
              <p className="text-3xl font-bold text-blue-400">50+</p>
              <p className="text-sm text-slate-400">Cursos disponibles</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-cyan-400">100%</p>
              <p className="text-sm text-slate-400">Certificados</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-blue-400">24/7</p>
              <p className="text-sm text-slate-400">Disponible</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sección derecha - Formulario */}
      <div className="relative z-10 w-full lg:w-1/2 flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="mb-12">
            <h2 className="text-4xl font-black text-white mb-2">Ingresa</h2>
            <p className="text-slate-400">A tu cuenta de entrenamiento</p>
          </div>

          <form className="space-y-6">
            {/* DNI */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-3 uppercase tracking-widest">DNI</label>
              <input
                type="text"
                placeholder="12345678"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-4 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
              />
            </div>

            {/* Contraseña */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-3 uppercase tracking-widest">Contraseña</label>
              <div className="relative">
                <input
                  type={isPasswordVisible ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-4 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition pr-12"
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
            <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-blue-500" />
              Recordar datos
            </label>

            {/* Botón */}
            <button
              type="button"
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-lg hover:shadow-2xl hover:shadow-blue-600/50 transition transform hover:scale-105 active:scale-100 uppercase tracking-wide text-sm mt-8"
            >
              Acceder Ahora
            </button>

            {/* Footer */}
            <p className="text-center text-xs text-slate-500 pt-4">
              ¿Necesitas ayuda? <a href="#" className="text-blue-400 hover:text-blue-300 transition">Contacta soporte</a>
            </p>
          </form>
        </div>
      </div>

      {/* Gradiente decorativo derecha */}
      <div className="absolute -right-1/3 top-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -z-10" />
    </main>
  );
}
