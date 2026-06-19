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

    // Retornar solo el primer usuario
    return data[0];
  } catch (error) {
/*     console.error("❌ Error en login:", error); */

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Error al iniciar sesión",
    );
  }
};
