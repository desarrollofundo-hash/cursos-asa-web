import API from "../api";

export const guardarDocumentoFirmado = async ({ idCabecera, nombreAnexo, rutaFirmado, dni }) => {
  const ahora = new Date().toISOString();

  const response = await API.post("/cursos/guardarDocumentoFirmado", {
    idCabecera,
    nombreAnexo,
    rutaFirmado,
    dni,
    fecCre: ahora,
    useReg: dni,
    hostname: "WEB",
    fecEdit: null,
    useEdit: 0,
  });
  return response.data;
};
