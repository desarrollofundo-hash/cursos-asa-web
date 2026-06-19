import { useEffect, useMemo, useState } from "react";
import HTMLFlipBook from "@vuvandinh203/react-flipbook";
import { Document, Page, pdfjs } from "react-pdf";
import {
  getPdfCandidates,
  obtenerPdfBytesDesdeServidor,
} from "../utils/pdfHelpers";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const FlipBookPDF = ({ pdfUrl }) => {
  const [numPages, setNumPages] = useState(0);
  const [pdfRatio, setPdfRatio] = useState(0.7);
  const [pdfSource, setPdfSource] = useState(null);
  const [pdfError, setPdfError] = useState("");

  const [bookSize, setBookSize] = useState({
    width: 600,
    height: 850,
  });

  const finalCandidates = useMemo(
    () => getPdfCandidates({ pdf: pdfUrl }),
    [pdfUrl],
  );

  useEffect(() => {
    let objectUrl = null;

    const loadPdf = async () => {
      try {
        setPdfError("");
        setNumPages(0);

        if (!finalCandidates.length) {
          throw new Error("No se recibió una ruta válida del PDF.");
        }

        console.log("pdfUrl", pdfUrl);
        console.log("finalCandidates:", finalCandidates);

        for (const candidate of finalCandidates) {
          const result = await obtenerPdfBytesDesdeServidor(candidate);

          if (result?.bytes?.length) {
            const blob = new Blob([result.bytes], {
              type: result.contentType || "application/pdf",
            });

            objectUrl = URL.createObjectURL(blob);
            setPdfSource(objectUrl);
            return;
          }
        }

        throw new Error("No se pudo cargar el PDF desde el servidor.");
      } catch (error) {
        console.error("Error loading PDF:", error);
        setPdfError(error.message || "No se pudo cargar el PDF.");
      }
    };

    loadPdf();

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [finalCandidates, pdfUrl]);

  const onDocumentLoadSuccess = async (pdf) => {
    setNumPages(pdf.numPages);

    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1 });
    const ratio = viewport.width / viewport.height;

    setPdfRatio(ratio);
    setBookSize({
      width: ratio > 1 ? 850 : 600,
      height: Math.round((ratio > 1 ? 850 : 600) / ratio),
    });
  };

  if (pdfError) {
    return <div className="text-rose-200">{pdfError}</div>;
  }

  if (!pdfSource) {
    return <div className="text-white">Cargando PDF...</div>;
  }

  return (
    <Document
      file={pdfSource}
      onLoadSuccess={onDocumentLoadSuccess}
      onLoadError={(error) => {
        console.error(error);
        setPdfError("No se pudo cargar el PDF.");
      }}
    >
      {numPages > 0 && (
        <HTMLFlipBook width={bookSize.width} height={bookSize.height} showCover>
          {Array.from({ length: numPages }, (_, index) => (
            <div key={index} className="bg-white">
              <Page
                pageNumber={index + 1}
                width={bookSize.width}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            </div>
          ))}
        </HTMLFlipBook>
      )}
    </Document>
  );
};

export default FlipBookPDF;
