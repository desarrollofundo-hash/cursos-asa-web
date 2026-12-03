import API from "../api";

export const getCursoProgramadoDetalle = async (idCabecera) => {
  try {
    const response = await API.get(`/cursos/cursosDetalle/${idCabecera}`);

    if (response.status !== 200) {
      throw new Error(`Error del servidor: ${response.status}`);
    }

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Error al obtener anexos del curso",
    );
  }
};
