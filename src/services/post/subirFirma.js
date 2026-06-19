import axios from "axios";

const API_URL = import.meta.env.VITE_PRODUCTION_BASE_URL;

export const subirFirma = async ({ firmaBase64, dni }) => {
  const fileName = `${dni}.png`;

  const base64Limpio = String(firmaBase64 || "")
    .trim()
    .replace(/^data:image\/png;base64,/, "");

  if (!base64Limpio) {
    throw new Error("La firma está vacía.");
  }

/*   console.log("URL FIRMA:", `${API_URL}/recibir/uploadfirma`); */

  const response = await axios.post(`${API_URL}/recibir/uploadfirma`, {
    fileName,
    base64: base64Limpio,
  });

  return response.data;
};
