import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Canvas3D from "./Canvas3D";

export default function LoginMinimalista() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <main className="relative w-full min-h-screen flex items-center justify-center overflow-hidden bg-slate-950">
      {/* Fondo 3D */}
      <div className="absolute inset-0 z-0">
        <Canvas3D />
      </div>

      {/* Contenido */}
      <div className="relative z-10 w-full max-w-sm px-4">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-2">ASA</h1>
          <p className="text-slate-300 text-sm tracking-wider">PLATAFORMA DE CAPACITACIÓN</p>
        </div>

        <form className="space-y-5">
          {/* DNI */}
          <div>
            <input
              type="text"
              placeholder="DNI"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/50 transition"
            />
          </div>

          {/* Contraseña */}
          <div className="relative">
            <input
              type={isPasswordVisible ? "text" : "password"}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/50 transition pr-12"
            />
            <button
              type="button"
              onClick={() => setIsPasswordVisible(!isPasswordVisible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
            >
              {isPasswordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Checkbox */}
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-500" />
            Recordar mis datos
          </label>

          {/* Botón */}
          <button
            type="button"
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-400 text-slate-950 font-bold rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition transform hover:-translate-y-0.5 active:translate-y-0 uppercase tracking-wider text-sm"
          >
            Inicia Sesión
          </button>
        </form>

        <p className="text-center text-slate-400 text-xs mt-8">
          © 2026 ASA - Todos los derechos reservados
        </p>
      </div>
    </main>
  );
}
