import { pdfjs } from "react-pdf";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// Configurar worker aquí para que cualquier módulo que importe pdfAutoFill
// funcione independientemente del orden de importación de componentes.
if (!pdfjs.GlobalWorkerOptions.workerSrc) {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
}

const toTitleCase = (s = "") =>
  s ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const fechaHoy = () => new Date().toLocaleDateString("es-PE");

/**
 * Calcula la x a usar para rellenar un campo cuya etiqueta puede estar
 * combinada con el área de relleno en un mismo text-item de pdfjs.
 *
 * Cuando item contiene "LABEL: ___________" como un solo texto, item.w es el
 * ancho total (label + blancos). En ese caso usamos:
 *   x ≈ item.x + charsHastaColon × fontSize × 0.5
 * El factor 0.5 ≈ ancho promedio por carácter en Helvetica normalizado al tamaño.
 */
function xDespuesDeColon(item, patronLabel) {
  const colonEnT = item.t.indexOf(":");
  if (colonEnT < 0) return item.x + item.w + 3;

  const despuesDeColon = item.t.slice(colonEnT + 1);
  const esCombinado = /^[\s.…·_]{4,}/.test(despuesDeColon);

  if (esCombinado) {
    const fs = item.h || 10;
    return item.x + (colonEnT + 1) * fs * 0.5 + 8;
  }

  return item.x + item.w + 3;
}

/**
 * Detecta campos de texto en el PDF usando pdfjs y los rellena con pdf-lib.
 * Funciona para los 3 formatos RITRAN sin coordenadas hardcodeadas.
 */
export async function autoRellenarPDF(bytes, user) {
  try {
    const nombre = toTitleCase(
      `${user?.nombres || ""} ${user?.apePat || ""} ${user?.apeMat || ""}`.trim()
    );
    const empresa = (user?.razonSocial || user?.Empresa || "").toUpperCase();
    const dni = user?.dni || "";
    const area = user?.areaTrabajo || user?.area || user?.cargo || "";
    const fecha = fechaHoy();
    const hoy = new Date();
    const dia = String(hoy.getDate()).padStart(2, "0");
    const mes = hoy.toLocaleDateString("es-PE", { month: "long" });
    const anio = String(hoy.getFullYear());

    // --- 1. Detectar posiciones con pdfjs ---
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes) });
    const pdfjsDoc = await loadingTask.promise;

    const fills = []; // { pageIdx, x, y, text }

    for (let p = 1; p <= pdfjsDoc.numPages; p++) {
      const page = await pdfjsDoc.getPage(p);
      const content = await page.getTextContent();
      const items = content.items.map((it) => ({
        raw: it.str,
        t: it.str.trim().toLowerCase(),
        x: it.transform[4],
        y: it.transform[5],
        w: it.width,
        h: it.height ?? 10,
      }));

      for (const item of items) {
        const { t, x, y, w, h } = item;
        if (!t) continue;
        const pid = p - 1;

        // ── Nombre: línea termina en "conductor:"
        //    FORMATO-1: "/ conductor:" (espacio antes) → después del colon
        //    FORMATO-2: "/conductor:"  (sin espacio)   → encima del label
        if (/conductor\s*:\s*$/.test(t) && nombre) {
          const encima = /\/conductor/.test(t);
          fills.push(encima
            ? { pageIdx: pid, x, y: y + h + 6, text: nombre, fs: h }
            : { pageIdx: pid, x: x + w + 3, y, text: nombre, fs: h }
          );
        }

        // ── Nombre / Nombre Completo / Nombres y apellidos ──────────────
        if (/^nombres?(\s+(completo|y\s*apellidos?))?\s*:/.test(t) && nombre) {
          const lineaDots = items.find(
            (it2) =>
              it2.y < y &&
              it2.y > y - 35 &&
              it2.x <= x + 20 &&
              /^[.…·\s]{4,}/.test(it2.raw)
          );
          fills.push({
            pageIdx: pid,
            x: lineaDots ? lineaDots.x : xDespuesDeColon(item),
            y: lineaDots ? lineaDots.y : y + h * 0.4,
            text: nombre,
            fs: h,
          });
        }

        // ── Empresa (puede estar combinada con DNI en la misma línea) ─────
        if (/^nombre de la empresa\s*:/.test(t) && empresa) {
          const xEmp = xDespuesDeColon(item);
          const dniPos = t.indexOf("dni n");
          // espacio disponible: hasta "dni n" o hasta el borde del item
          const xLimite = dniPos > 0 ? x + dniPos * (h || 9) * 0.5 - 4 : x + w;
          const anchoDisponible = xLimite - xEmp;
          // uppercase Helvetica ≈ 0.65 chars-width factor (vs 0.5 lowercase)
          const anchoTexto = empresa.length * (h || 9) * 0.65;
          // reducir fs si el nombre no cabe (mínimo 6pt)
          const fsEmp = anchoTexto > anchoDisponible
            ? Math.max(6, (h || 9) * anchoDisponible / anchoTexto)
            : h;
          fills.push({ pageIdx: pid, x: xEmp, y, text: empresa, fs: fsEmp });

          // Si la misma línea incluye "DNI N °", extraer también esa posición
          if (dni) {
            const dniEnT = t.indexOf("dni n");
            if (dniEnT > 0) {
              const dniColon = t.indexOf(":", dniEnT);
              if (dniColon > 0) {
                // formato con colon: "DNI N °:"
                fills.push({ pageIdx: pid, x: x + (dniColon + 1) * (h || 10) * 0.5 + 3, y, text: dni, fs: h });
              } else {
                // formato sin colon: "DNI N ° ___________" — calcular x desde fin de "dni n °"
                const finDni = t.indexOf("_", dniEnT + 12); // saltar "dni n °"
                const xDni = finDni > 0
                  ? x + finDni * (h || 9) * 0.5 + 5
                  : x + (dniEnT + 12) * (h || 9) * 0.5;
                fills.push({ pageIdx: pid, x: xDni, y, text: dni, fs: h });
              }
            }
          }
        }

        // ── DNI N° standalone — acepta cualquier variante del símbolo °/º/o ─
        if (/^dni\s*n[\s°ºo°°]*$/.test(t) && t.length < 15 && dni) {
          fills.push({ pageIdx: pid, x: x + w + 3, y, text: dni, fs: h });
        }

        // ── DNI: (Formato-3 con línea de puntos) ─────────────────────────
        if (/^dni\s*:/.test(t) && dni) {
          fills.push({ pageIdx: pid, x: xDespuesDeColon(item), y: y + h * 0.4, text: dni, fs: h });
        }

        // ── Área / Área/empresa ───────────────────────────────────────────
        if (/^[aá]rea(\s*[:/]|\/empresa\s*:)/.test(t) && area) {
          fills.push({ pageIdx: pid, x: xDespuesDeColon(item), y: y + h * 0.4, text: area, fs: h });
        }

        // ── Fecha simple (FECHA:) ─────────────────────────────────────────
        if (/^fecha\s*:/.test(t)) {
          fills.push({ pageIdx: pid, x: xDespuesDeColon(item), y: y + h * 0.4, text: fecha, fs: h });
        }

        // ── Caral: fecha en 3 partes (Formato-1) ─────────────────────────
        if (/^caral\s*:/.test(t)) {
          const charW = (h || 9) * 0.5;

          // Intentar con items separados primero
          const mismaLinea = items
            .filter((it2) => Math.abs(it2.y - y) < 4 && it2.x > x)
            .sort((a, b) => a.x - b.x);
          const deItem  = mismaLinea.find((it2) => /^de$/.test(it2.t));
          const delItem = mismaLinea.find((it2) => /^del$/.test(it2.t));

          if (deItem && delItem) {
            // items separados
            fills.push({ pageIdx: pid, x: x + w + 3,            y, text: dia,  fs: h });
            fills.push({ pageIdx: pid, x: deItem.x  + deItem.w  + 3, y, text: mes,  fs: h });
            fills.push({ pageIdx: pid, x: delItem.x + delItem.w + 3, y, text: anio, fs: h });
          } else {
            // item combinado: usar proporción real (charIdx / totalChars) × item.w
            // más preciso que charIdx × estimatedCharWidth
            const propX = (idx) => x + (idx / t.length) * w;
            const colonPos    = t.indexOf(":");
            const dePos       = t.search(/\bde\b/);
            const delPos      = t.search(/\bdel\b/);
            const blancosDia  = t.indexOf("_", colonPos + 1);
            const blancosMes  = dePos  > 0 ? t.indexOf("_", dePos  + 3) : -1;
            const blancosAnio = delPos > 0 ? t.indexOf("_", delPos + 4) : -1;
            if (blancosDia  >= 0) fills.push({ pageIdx: pid, x: propX(blancosDia),  y, text: dia,  fs: h });
            if (blancosMes  >= 0) fills.push({ pageIdx: pid, x: propX(blancosMes),  y, text: mes,  fs: h });
            if (blancosAnio >= 0) fills.push({ pageIdx: pid, x: propX(blancosAnio), y, text: anio, fs: h });
          }
        }
      }
    }

    if (fills.length === 0) {
      console.warn("[autoRellenarPDF] No se detectaron campos para rellenar. Verifica que el PDF tenga texto seleccionable con los labels esperados (nombre, DNI, empresa, fecha, firma).");
    }

    // --- 2. Dibujar con pdf-lib ---
    const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const azul = rgb(0.07, 0.2, 0.54);

    for (const { pageIdx, x, y, text, fs } of fills) {
      if (!text) continue;
      const pg = pdfDoc.getPages()[pageIdx];
      if (!pg) continue;
      pg.drawText(text, { x, y, size: fs || 8, font, color: azul });
    }

    return await pdfDoc.save({ useObjectStreams: true });
  } catch (err) {
    console.warn("autoRellenarPDF:", err);
    return bytes;
  }
}

/**
 * Incrusta la imagen de firma en el campo "FIRMA:" detectado en el PDF.
 * Recibe los bytes ya rellenados por autoRellenarPDF.
 */
export async function incrustarFirmaEnPDF(bytes, firmaBase64) {
  try {
    if (!firmaBase64) return bytes;

    const imgBytes = Uint8Array.from(
      atob(firmaBase64.split(",")[1]),
      (c) => c.charCodeAt(0)
    );

    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes) });
    const pdfjsDoc = await loadingTask.promise;
    const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });

    const isJpeg = firmaBase64.startsWith("data:image/jpeg") || firmaBase64.startsWith("data:image/jpg");
    const sigImage = isJpeg
      ? await pdfDoc.embedJpg(imgBytes)
      : await pdfDoc.embedPng(imgBytes);

    for (let p = 1; p <= pdfjsDoc.numPages; p++) {
      const page = await pdfjsDoc.getPage(p);
      const content = await page.getTextContent();
      for (const item of content.items) {
        const t = item.str.trim().toLowerCase();
        // Matches: "firma:", "firma", "firma del trabajador", "firma del conductor", etc.
        if (/^firma(\s|:|$)/.test(t)) {
          const pg = pdfDoc.getPages()[p - 1];
          const x = item.transform[4];
          const y = item.transform[5];
          // "firma del ..." → label is below the line, image goes above the text
          // "firma:" / "firma" → label is above/at the line, image goes below
          const labelBajoLinea = /^firma\s+del\s+/.test(t);
          const sigY = labelBajoLinea ? y + 50 : y - 30;
          pg.drawImage(sigImage, { x: x + 30, y: sigY, width: 100, height: 38 });
        }
      }
    }

    return await pdfDoc.save({ useObjectStreams: true });
  } catch (err) {
    console.warn("incrustarFirmaEnPDF:", err);
    return bytes;
  }
}
