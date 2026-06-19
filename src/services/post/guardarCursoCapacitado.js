import axios from "axios";

const API_URL = import.meta.env.VITE_PRODUCTION_BASE_URL;

/**
 * Guarda la cabecera del curso aprobado
 */
export const guardarCursoCapacitadoCab = async ({
  usuario,
  curso,
  nota,
  hoja,
}) => {
  try {
    const payload = {
      id: 0,
      codigo: usuario.codigo || "",

      empresa: usuario.empresa || "",
      sede: usuario.sede || "",
      sedeCapacitacion: usuario.sedeCapacitacion || "",

      apeNom: usuario.nombre || "",
      tipoTrabajador: usuario.tipoTrabajador || "",
      razonSocial: usuario.razonSocial || "",
      dni: usuario.dni || "",
      area: usuario.area || "",
      ruc: usuario.ruc || "",
      cargo: usuario.cargo || "",

      fechaProgramado: usuario.fechaProgramado || usuario.fechaInduccion || "",

      fechaCapacitacion: new Date().toISOString(),

      idCurso: curso.idCurso,
      curso: curso.curso,
      notaCurso: nota,

      hoja: hoja || "",
      estado: "S",

      fecCre: new Date().toISOString(),
      useReg: usuario.idUsuario || 0,
      hostname: window.location.hostname,

      fecEdit: null,
      useEdit: 0,
    };
  /*   console.log(
      "[guardarCursoCapacitadoCab] RECIBIDO usuario:",
      JSON.stringify(usuario, null, 2),
    );
    console.log(
      "[guardarCursoCapacitadoCab] usuario.empresaCapacitacion:",
      usuario.empresaCapacitacion,
    );
    console.log(
      "[guardarCursoCapacitadoCab] usuario.sedeCapacitacion:",
      usuario.sedeCapacitacion,
    );
    console.log(
      "[guardarCursoCapacitadoCab] payload a enviar:",
      JSON.stringify(payload, null, 2),
    );
    console.log("[guardarCursoCapacitadoCab] API_URL:", API_URL);
    console.log(
      "[guardarCursoCapacitadoCab] Endpoint:",
      `${API_URL}/cursos/guardarCursoCapacitadoCab`,
    ); */

    const response = await axios.post(
      `${API_URL}/cursos/guardarCursoCapacitadoCab`,
      payload,
    );

    return response.data;
  } catch (error) {
    console.error("Error guardando cabecera:", error);
    throw error;
  }
};

/**
 * Guarda detalle de preguntas respondidas
 */
export const guardarCursoCapacitadoDet = async ({
  idCabecera,
  curso,
  preguntas,
  respuestas,
}) => {
  try {
    const promesas = preguntas.map((pregunta) => {
      const respuestaSeleccionada = respuestas[pregunta.item] ?? null;
      const respuestaObj = pregunta.respuestas?.[respuestaSeleccionada];

      const payload = {
        id: 0,
        idCodCab: idCabecera,
        idCursoProg: curso.idCurso,
        cursoProg: curso.curso,
        comentario: curso.comentario || "",
        item: pregunta.item,
        pregunta: pregunta.pregunta,
        respuesta: respuestaObj?.opcion || "",
        estadoCorrecto: respuestaObj?.correcto || "Incorrecto",
        puntaje: respuestaObj?.puntaje || 0,
        estado: "ACTIVO",
        fecCre: new Date().toISOString(),
        useReg: 1,
        hostname: window.location.hostname,
        fecEdit: null,
        useEdit: 0,
      };

      return axios.post(`${API_URL}/cursos/guardarCursoCapacitadoDet`, payload);
    });

    const response = await Promise.all(promesas);

    return response.map((r) => r.data);
  } catch (error) {
    console.error("Error guardando detalle:", error);
    throw error;
  }
};
