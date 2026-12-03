import API from "../api";

export const getDocumentoFirmado = async (fileName) => {
  const resp = await API.get(
    `/recibir/getfileAnexo/${encodeURIComponent(fileName)}`,
    { responseType: "arraybuffer" },
  );
  return new Uint8Array(resp.data);
};
