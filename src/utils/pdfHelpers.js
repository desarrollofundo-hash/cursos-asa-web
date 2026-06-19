import API from "../services/api";

function sanitizeCandidate(value) {
  return String(value ?? "").trim();
}

function getApiBaseUrl() {
  return String(import.meta.env.VITE_PRODUCTION_BASE_URL || "").replace(
    /\/+$/,
    "",
  );
}

function hasSupportedRemotePrefix(value) {
  return (
    /^https?:\/\//i.test(value) ||
    /^blob:/i.test(value) ||
    /^data:application\/pdf/i.test(value)
  );
}

function isLikelyFilePath(value) {
  if (!value) return false;

  const str = String(value).trim();

  if (hasSupportedRemotePrefix(str)) return true;
  if (/[\/\\]/.test(str)) return true;
  if (/\.pdf$/i.test(str)) return true;

  return false;
}

function pushUnique(values, nextValue) {
  const candidate = sanitizeCandidate(nextValue);
  if (!candidate) return;
  if (!values.includes(candidate)) {
    values.push(candidate);
  }
}

function buildRemotePdfCandidates(rawValue, apiBase) {
  const values = [];
  const raw = sanitizeCandidate(rawValue);

  if (!raw) return values;

  if (hasSupportedRemotePrefix(raw)) {
    pushUnique(values, raw);
    return values;
  }

  if (!apiBase) {
    pushUnique(values, raw);
    return values;
  }

  const normalized = raw.replace(/^\/+/, "");
  const fileName = normalized.split(/[\\/]/).pop() || normalized;

  pushUnique(
    values,
    `${apiBase}/recibir/getfile/${encodeURIComponent(fileName)}`,
  );

  return values;
}

export function getPdfCandidates(contenido, fallbackPdf = "") {
  const apiBase = getApiBaseUrl();

  const rawValues = [
    contenido?.pdf,
    contenido?.pdfPath,
    contenido?.fileName,
    contenido?.filename,
    contenido?.nombreArchivo,
    contenido?.archivo,
    contenido?.ruta,
    contenido?.path,
  ].filter(isLikelyFilePath);

  const safeFallback = isLikelyFilePath(fallbackPdf) ? fallbackPdf : "";
  if (safeFallback) {
    pushUnique(rawValues, safeFallback);
  }

  const candidates = [];

  rawValues.forEach((rawValue) => {
    buildRemotePdfCandidates(rawValue, apiBase).forEach((candidate) => {
      pushUnique(candidates, candidate);
    });
  });

  return candidates;
}

export async function obtenerPdfBytesDesdeServidor(url, timeoutMs = 15000) {
  const target = String(url || "").trim();
  if (!target) return null;

  try {
    /* console.log("📄 Intentando descargar PDF:", target); */

    const response = await API.get(target, {
      responseType: "arraybuffer",
      timeout: timeoutMs,
      validateStatus: (status) => status === 200 || status === 201,
    });

    const bytes = new Uint8Array(response?.data || []);
    if (!bytes.length) return null;

    const contentType = String(
      response?.headers?.["content-type"] || "",
    ).trim();

    return {
      bytes,
      contentType: contentType || "application/pdf",
    };
  } catch (error) {
    const status = error?.response?.status;
    if (status) {
      /* console.debug(`❌ PDF no disponible (${status}):`, target); */
    }
    return null;
  }
}
