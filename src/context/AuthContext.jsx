/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setApiAuthToken } from "../services/api";
import { loginCursos } from "../services/get/getLogin";

const AuthContext = createContext(null);
const AUTH_SESSION_KEY = "asa-auth-session";
const AUTH_CREDS_KEY = "asa-auth-creds";

const LEGACY_LOCALSTORAGE_KEYS = ["user", "auth-token"];
const LEGACY_LOCALSTORAGE_PREFIXES = [
  "aprobado-",
  "aprobado-fecha-",
  "aprobado-hora-",
  "firma-",
  "vistos-",
  "intentos-quiz-",
  "asa-",
];

const purgeLegacyLocalStorage = () => {
  if (typeof window === "undefined") return;

  try {
    LEGACY_LOCALSTORAGE_KEYS.forEach((key) => {
      window.localStorage.removeItem(key);
    });

    const keysToRemove = [];

    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;

      const isLegacy = LEGACY_LOCALSTORAGE_PREFIXES.some((prefix) =>
        key.startsWith(prefix),
      );

      if (isLegacy) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // Ignorar errores de acceso al localStorage.
  }
};

const leerSesionGuardada = () => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
};

const guardarCreds = (usuario, contrasena) => {
  try {
    window.sessionStorage.setItem(AUTH_CREDS_KEY, JSON.stringify({ usuario, contrasena }));
  } catch { /* ignorar */ }
};

const leerCreds = () => {
  try {
    const raw = window.sessionStorage.getItem(AUTH_CREDS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

const borrarCreds = () => {
  try { window.sessionStorage.removeItem(AUTH_CREDS_KEY); } catch { /* ignorar */ }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => leerSesionGuardada());

  useEffect(() => {
    purgeLegacyLocalStorage();
  }, []);

  useEffect(() => {
    setApiAuthToken(user?.token || "");

    if (typeof window === "undefined") return;

    try {
      if (user) {
        window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
      } else {
        window.sessionStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // Ignorar errores de almacenamiento de sesión.
    }
  }, [user]);

  const login = useCallback((userData, creds = null) => {
    const nextUser = userData && typeof userData === "object" ? userData : null;
    purgeLegacyLocalStorage();
    if (creds?.usuario && creds?.contrasena) {
      guardarCreds(creds.usuario, creds.contrasena);
    }
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    purgeLegacyLocalStorage();
    borrarCreds();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const creds = leerCreds();
    if (!creds?.usuario || !creds?.contrasena) return null;

    try {
      const userData = await loginCursos({
        usuario: creds.usuario,
        contrasena: creds.contrasena,
        app: 1,
      });
      if (userData) {
        setUser(userData);
        return userData;
      }
    } catch {
      // Si falla el refresh, mantener sesión actual
    }
    return null;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshUser,
    }),
    [user, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }

  return context;
}
