export const imagenesCursos = {
  "INDUCCION HOMBRE NUEVO": "/img/hombrenuevo.webp",
  "TRABAJO EN ALTURA": "/img/trabajoaltura1.webp",
  "TRABAJO EN CALIENTE": "/img/trabajocaliente1.webp",
  "ZANJA Y EXCAVACION": "/img/excavacionyzanja1.webp",
  RITRAN: "/img/ritran1.webp",
  "IMAGE NO ENCONTRADA": "/img/imgnotfound404t.webp",
};

export const obtenerImagenCurso = (nombreCurso) =>
  imagenesCursos[nombreCurso] || "/img/imgnotfound404t.webp";
