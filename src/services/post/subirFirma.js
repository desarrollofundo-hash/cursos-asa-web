import API from "../api";

const API_URL = import.meta.env.VITE_PRODUCTION_BASE_URL;
const REQUEST_TIMEOUT_MS = 60000;
const NETWORK_RETRY_DELAYS_MS = [350, 900];

const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

function isNetworkError(error) {
  if (!error) return false;

  // axios: sin response suele ser fallo de red/CORS/timeout
  if (!error.response) return true;

  const code = String(error.code || "").toUpperCase();
  return code === "ECONNABORTED" || code === "ERR_NETWORK";
}

function isAccessDeniedError(error) {
  const detalle = String(
    error?.response?.data?.detalle ||
      error?.response?.data?.message ||
      error?.message ||
      "",
  ).toLowerCase();

  return detalle.includes("access to the path") && detalle.includes("denied");
}

function buildBackendDetail(error) {
  const data = error?.response?.data;
  return (
    data?.message ||
    data?.error ||
    data?.detalle ||
    data?.title ||
    (typeof data === "string" ? data : "") ||
    error?.message ||
    "Error interno al subir firma"
  );
}

export const subirFirma = async ({ firmaBase64, dni }) => {
  const dniLimpio = String(dni || "").trim();
  if (!dniLimpio) {
    throw new Error("No se encontró el DNI del usuario para guardar la firma.");
  }

  const dniNormalizado = dniLimpio.replace(/[^0-9A-Za-z_-]/g, "");
  if (!dniNormalizado) {
    throw new Error("El DNI contiene caracteres no válidos para guardar la firma.");
  }

  const fileName = `${dniNormalizado}.png`;

  const base64Limpio = String(firmaBase64 || "")
    .trim()
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");

  const base64Normalizado = base64Limpio.replace(/\s+/g, "");

  if (!base64Normalizado) {
    throw new Error("La firma está vacía.");
  }

  const esBase64Valido = /^[A-Za-z0-9+/]+={0,2}$/.test(base64Normalizado);
  if (!esBase64Valido) {
    throw new Error("La firma tiene un formato Base64 inválido.");
  }

  const endpoint = `${API_URL}/recibir/uploadfirma`;

  const enviar = async (targetFileName) => {
    const payload = { fileName: targetFileName, base64: base64Normalizado };

    let lastError = null;

    for (let attempt = 0; attempt <= NETWORK_RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        const response = await API.post("/recibir/uploadfirma", payload, {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: REQUEST_TIMEOUT_MS,
        });

        return {
          ...response.data,
          fileNameUsado: targetFileName,
        };
      } catch (error) {
        lastError = error;

        const canRetryNetwork =
          attempt < NETWORK_RETRY_DELAYS_MS.length && isNetworkError(error);

        if (!canRetryNetwork) {
          break;
        }

        await wait(NETWORK_RETRY_DELAYS_MS[attempt]);
      }
    }

    throw lastError;
  };

  try {
    return await enviar(fileName);
  } catch (error) {
    if (isAccessDeniedError(error)) {
      const uniqueFileName = `${dniNormalizado}-${Date.now()}.png`;
      try {
        return await enviar(uniqueFileName);
      } catch (retryError) {
        const retryDetail = buildBackendDetail(retryError);
        throw new Error(
          `No se pudo subir la firma: ${retryDetail} | status=${retryError?.response?.status || ""} | file=${uniqueFileName} | size=${base64Normalizado.length}`,
          {
            cause: retryError,
          },
        );
      }
    }

    const status = error?.response?.status;
    const data = error?.response?.data;
    const requestId =
      error?.response?.headers?.["x-request-id"] ||
      error?.response?.headers?.["x-correlation-id"] ||
      "";

    const detalle = buildBackendDetail(error);

    console.error("[subirFirma] Error backend", {
      endpoint,
      status,
      requestId,
      fileName,
      base64Length: base64Normalizado.length,
      detalle,
      responseData: data,
    });

    const detalleExtendido = [
      detalle,
      isNetworkError(error) ? `code=${error?.code || "ERR_NETWORK"}` : "",
      status ? `status=${status}` : "",
      requestId ? `requestId=${requestId}` : "",
      `file=${fileName}`,
      `size=${base64Normalizado.length}`,
    ]
      .filter(Boolean)
      .join(" | ");

    throw new Error(`No se pudo subir la firma: ${detalleExtendido}`, {
      cause: error,
    });
  }
};
