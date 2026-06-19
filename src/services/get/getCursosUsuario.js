import API from "../api";

export const getCursosUsuario = async ({ dni, fecha }) => {
  try {
    const response = await API.get("/cursos/PreguntasRespuestas", {
      params: { dni, fecha },
    });

    if (response.status !== 200) {
      throw new Error(`Error del servidor: ${response.status}`);
    }

    return response.data;
  } catch (error) {
    /* console.error("❌ Error obteniendo cursos:", error); */
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Error al obtener cursos",
    );
  }
};
