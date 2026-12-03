import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

// El campo "correcto" que viene de la API a veces trae espacios extra o
// variaciones de mayúsculas/minúsculas (ej. "Correcto "), por lo que se
// normaliza antes de comparar para no perder respuestas correctas.
export function esRespuestaCorrecta(opcion) {
    return String(opcion?.correcto ?? "").trim().toLowerCase() === "correcto";
}
