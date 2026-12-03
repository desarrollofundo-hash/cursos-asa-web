const LIMPIAR = (valor) => {
  if (valor === null || valor === undefined) return "";
  return String(valor).trim();
};

const normalizarClave = (clave = "") =>
  String(clave)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const extraerObjetosAnidados = (objeto, vistos = new WeakSet()) => {
  if (!objeto || typeof objeto !== "object") return [];
  if (vistos.has(objeto)) return [];
  vistos.add(objeto);

  const resultado = [];

  Object.values(objeto).forEach((valor) => {
    if (!valor || typeof valor !== "object") return;

    if (Array.isArray(valor)) {
      valor.forEach((item) => {
        if (item && typeof item === "object") {
          resultado.push(item);
          resultado.push(...extraerObjetosAnidados(item, vistos));
        }
      });
      return;
    }

    resultado.push(valor);
    resultado.push(...extraerObjetosAnidados(valor, vistos));
  });

  return resultado;
};

const normalizarSources = (sources = []) => {
  const directos = sources.filter((s) => s && typeof s === "object");
  const anidados = directos.flatMap((s) => extraerObjetosAnidados(s));
  return [...directos, ...anidados];
};

const obtenerCampo = (sources, claves) => {
  const clavesNormalizadas = claves.map((c) => normalizarClave(c));
  const fuentes = normalizarSources(sources);

  for (const source of fuentes) {
    if (!source || typeof source !== "object") continue;

    for (const clave of claves) {
      const valor = LIMPIAR(source[clave]);
      if (valor) return valor;
    }

    const entries = Object.entries(source);

    for (const [claveReal, valorReal] of entries) {
      if (!clavesNormalizadas.includes(normalizarClave(claveReal))) continue;
      const valor = LIMPIAR(valorReal);
      if (valor) return valor;
    }
  }

  return "";
};

const normalizarQr = (valor) => {
  const texto = LIMPIAR(valor);
  if (!texto) return "";

  const numero = Number(texto);
  return Number.isFinite(numero) && numero > 0 ? texto : "";
};

const construirNombre = (sources) => {
  const nombres = obtenerCampo(sources, [
    "nombres",
    "nombre",
    "nombresTrabajador",
  ]);
  const apePat = obtenerCampo(sources, [
    "apePat",
    "apellidoPaterno",
    "apPaterno",
  ]);
  const apeMat = obtenerCampo(sources, [
    "apeMat",
    "apellidoMaterno",
    "apMaterno",
  ]);

  const nombreCompleto = [nombres, apePat, apeMat].filter(Boolean).join(" ").trim();
  if (nombreCompleto) return nombreCompleto;

  return obtenerCampo(sources, [
    "apeNom",
    "apenom",
    "nombreCompleto",
    "nomApe",
    "colaborador",
    "participante",
    "trabajador",
  ]);
};

const parsearFechaFlexible = (valor) => {
  const texto = LIMPIAR(valor);
  if (!texto) return null;

  const iso = new Date(texto);
  if (!Number.isNaN(iso.getTime())) {
    return { date: iso, raw: texto };
  }

  const match = texto.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );

  if (!match) return null;

  const dia = Number(match[1]);
  const mes = Number(match[2]);
  let anio = Number(match[3]);
  const hora = Number(match[4] || 0);
  const minuto = Number(match[5] || 0);
  const segundo = Number(match[6] || 0);

  if (anio < 100) {
    anio += anio >= 70 ? 1900 : 2000;
  }

  const date = new Date(anio, mes - 1, dia, hora, minuto, segundo);

  if (Number.isNaN(date.getTime())) return null;

  return { date, raw: texto };
};

const construirFechaHora = (sources) => {
  const fechaRaw = obtenerCampo(sources, [
    "fechaCapacitacion",
    "fechaAprobacion",
    "fechaaprobacion",
    "fecha",
    "fechaRegistro",
    "fechaCap",
    "fecCre",
    "feccre",
  ]);

  const parseada = parsearFechaFlexible(fechaRaw);

  if (!parseada) {
    return {
      fechaCapacitacion: null,
      fecha: "",
      hora: "",
    };
  }

  return {
    fechaCapacitacion: parseada.raw,
    fecha: parseada.date.toLocaleDateString("es-PE"),
    hora: parseada.date.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
};

export const construirDatosCertificadoDesdeCurso = (curso, extraSources = []) => {
  const contenidoPrincipal = curso?.contenidos?.[0] || null;
  const sources = [...extraSources, contenidoPrincipal, curso];

  const usuario = construirNombre(sources) || "Usuario ASA";
  const dni = obtenerCampo(sources, [
    "dni",
    "documento",
    "nroDocumento",
    "numeroDocumento",
    "nrodoc",
  ]);
  const razonSocial = obtenerCampo(sources, [
    "razonSocial",
    "RazonSocial",
    "razon_social",
    "empresa",
    "Empresa",
    "nomEmpresa",
  ]);

  const empresaCapacitacion = obtenerCampo(sources, [
    "empresaCapacitacion",
    "empresa_capacitacion",
    "empresa",
    "Empresa",
    "nomEmpresa",
  ]);

  const sedeCapacitacion = obtenerCampo(sources, [
    "sedeCapacitacion",
    "sede_capacitacion",
    "sede",
    "Sede",
  ]);

  const hojaPath = obtenerCampo(sources, [
    "hoja",
    "firma",
    "fileName",
    "filename",
    "rutaFirma",
    "path",
  ]);

  return {
    usuario,
    dni,
    razonSocial,
    empresaCapacitacion,
    sedeCapacitacion,
    qrId: normalizarQr(obtenerCampo(sources, ["qr", "qrId"])),
    hojaPath,
    ...construirFechaHora(sources),
  };
};

export const construirFirmaUrlCertificado = ({
  apiBase,
  hojaPath,
  dni,
  endpoint = "getfile",
}) => {
  const base = LIMPIAR(apiBase).replace(/\/+$/, "");
  if (!base) return "";

  const hoja = LIMPIAR(hojaPath);
  if (hoja) {
    const normalizada = hoja.replace(/^\/+/, "");
    const fileName = normalizada.split(/[\\/]/).pop() || normalizada;
    return `${base}/recibir/${endpoint}/${encodeURIComponent(fileName)}`;
  }

  const dniLimpio = LIMPIAR(dni);
  if (dniLimpio) {
    return `${base}/recibir/${endpoint}/${encodeURIComponent(dniLimpio)}.png`;
  }

  return "";
};
