import API from "../api";

export const subirPdfFirmado = async ({ bytes, nombreAnexo, dni, idCabecera, id }) => {
  if (!bytes || bytes.length === 0) throw new Error("El PDF firmado está vacío.");

  const dniLimpio   = String(dni || "").trim().replace(/[^0-9A-Za-z_-]/g, "");
  const cabLimpio   = String(idCabecera || "").replace(/[^0-9A-Za-z_-]/g, "");
  const anexoLimpio = String(nombreAnexo || "documento").trim().replace(/\.pdf$/i, "");

  // resultado final: {idCabecera}-{DNI}-{nombreAnexo}.pdf
  // ej: 144-76683037-CARTA DE COMPROMISO PARA CONDUCTOR.pdf
  const fileName = `${cabLimpio}_${dniLimpio}_${anexoLimpio}.pdf`;

  const base64 = btoa(
    Array.from(new Uint8Array(bytes)).map((b) => String.fromCharCode(b)).join("")
  );

  const response = await API.post("/recibir/uploadlocalcursoAnexo", {
    fileName,
    base64,
  });

  return { fileName, path: response.data?.path };
};
