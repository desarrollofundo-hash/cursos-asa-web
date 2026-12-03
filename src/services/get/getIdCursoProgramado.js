import API from "../api";

export const getIdCursoProgramado = async ({ idCurso, sede, tipoTrabajador }) => {
  try {
    const response = await API.get("/cursos/idCursoProgramado", {
      params: { idCurso, sede, tipoTrabajador },
    });

    if (response.status !== 200) {
      throw new Error(`Error del servidor: ${response.status}`);
    }

    return response.data || { idCabecera: 0, anexos: [] };
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Error al obtener ID del curso programado",
    );
  }
};
