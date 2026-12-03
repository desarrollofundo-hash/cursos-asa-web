import API from "../api";

// 🔐 LOGIN CURSOS ASA
export const loginCursos = async ({ usuario, contrasena, app = 1 }) => {
  try {
    const response = await API.get("/login/cursos", {
      params: {
        usuario,
        contrasena,
        app,
      },
    });

    if (response.status !== 200) {
      throw new Error(`Error del servidor: ${response.status}`);
    }

    const data = response.data;

    if (!data || data.length === 0) {
      throw new Error("Usuario o contraseña incorrectos");
    }

    // Si hay múltiples registros, tomar el que tenga la fechaInduccion más reciente
    if (data.length === 1) return data[0];

    return data.reduce((masReciente, actual) => {
      const fechaActual = new Date(actual.fechaInduccion || 0).getTime();
      const fechaMasReciente = new Date(masReciente.fechaInduccion || 0).getTime();
      return fechaActual > fechaMasReciente ? actual : masReciente;
    });
  } catch (error) {
    console.error("❌ Error en login:", error);

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Error al iniciar sesión",
    );
  }
};
