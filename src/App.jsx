import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import Cursos from "./components/Cursos";
import CursoDetalle from "./components/CursoDetalle";
import CursoFormulario from "./components/CursoFormulario";
import CursoLeccion from "./components/CursoLeccion";
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import LoginMinimalista from "./components/LoginMinimalista";
import LoginGlassmorphism from "./components/LoginGlassmorphism";
import LoginAsimetrico from "./components/LoginAsimetrico";
import CertificadoDescarga from "./components/CertificadoDescarga";
import { useAuth } from "./context/AuthContext";

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? (
    children
  ) : (
    <Navigate to="/login" replace />
  );
}

function GuestOnly({ children }) {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? (
    <Navigate to="/dashboard/cursos" replace />
  ) : (
    children
  );
}

function App() {
  const { isAuthenticated } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated ? "/dashboard/cursos" : "/login"}
              replace
            />
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <Login />
            </GuestOnly>
          }
        />
        <Route
          path="/login-glass"
          element={
            <GuestOnly>
              <LoginGlassmorphism />
            </GuestOnly>
          }
        />
        <Route
          path="/login-asimetrico"
          element={
            <GuestOnly>
              <LoginAsimetrico />
            </GuestOnly>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="cursos" replace />} />
          <Route path="cursos" element={<Cursos />} />
          <Route path="cursos/:id" element={<CursoDetalle />} />
          <Route
            path="cursos/:id/leccion/:leccionId"
            element={<CursoLeccion />}
          />
          <Route path="cursos/:id/formulario" element={<CursoFormulario />} />
        </Route>
        <Route
          path="/cursos"
          element={<Navigate to="/dashboard/cursos" replace />}
        />
        <Route
          path="/test-certificado"
          element={
            <CertificadoDescarga
              usuario="JUAN CARLOS PÉREZ GARCÍA"
              dni="77665544"
              fecha="12/06/2026"
              hora="11:30"
              razonSocial="EMPRESA DE TRANSPORTES S.A.C."
              fechaCapacitacion="2026-06-12T11:30:00"
              cursoNombre="Manejo Defensivo y Seguridad Vial en Ruta"
              firmaUrl=""
              qrId="test-qr-id-12345"
              onClose={() => console.log("close")}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
