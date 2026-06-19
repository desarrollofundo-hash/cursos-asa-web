import { useEffect, useMemo, useState } from "react";
import HTMLFlipBook from "@vuvandinh203/react-flipbook";
import { Document, Page, pdfjs } from "react-pdf";
/* import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url"; */
import {
  getPdfCandidates,
  obtenerPdfBytesDesdeServidor,
} from "../utils/pdfHelpers";
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
/* pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker; */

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

  const updateBookSize = (ratio) => {
    if (typeof window === "undefined") return;

    const isMobile = window.innerWidth < 768;

    if (isMobile) {
      const width = Math.min(window.innerWidth - 20, 360);

      setBookSize({
        width,
        height: Math.round(width / ratio),
      });

      return;
    }

    const width = ratio > 1 ? 850 : 600;

    setBookSize({
      width,
      height: Math.round(width / ratio),
    });
  };

  useEffect(() => {
    let objectUrl = null;

    const loadPdf = async () => {
      try {
        setPdfError("");
        setNumPages(0);

        if (!finalCandidates.length) {
          throw new Error("No se recibió una ruta válida del PDF.");
        }
/* 
        console.log("pdfUrl:", pdfUrl);
        console.log("finalCandidates:", finalCandidates); */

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
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [finalCandidates, pdfUrl]);

  const onDocumentLoadSuccess = async (pdf) => {
    setNumPages(pdf.numPages);

    try {
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const ratio = viewport.width / viewport.height;

      setPdfRatio(ratio);
      updateBookSize(ratio);
    } catch (error) {
      console.error("Error loading page dimensions:", error);
    }
  };

  useEffect(() => {
    const handleResize = () => {
      updateBookSize(pdfRatio);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [pdfRatio]);

  if (pdfError) {
    return (
      <div className="flex justify-center py-6">
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {pdfError}
        </div>
      </div>
    );
  }

  if (!pdfSource) {
    return (
      <div className="flex justify-center py-10 text-white">
        Cargando PDF...
      </div>
    );
  }

  return (
    <div className="flex w-full justify-center overflow-hidden py-5">
      <Document
        file={pdfSource}
        onLoadSuccess={onDocumentLoadSuccess}
        onLoadError={(error) => {
          console.error("Error loading PDF:", error);
          setPdfError("No se pudo cargar el PDF.");
        }}
        loading={<p className="text-white">Cargando PDF...</p>}
      >
        {numPages > 0 && (
          <HTMLFlipBook
            width={bookSize.width}
            height={bookSize.height}
            minWidth={250}
            maxWidth={1200}
            minHeight={300}
            maxHeight={1400}
            showCover={true}
            className="overflow-hidden rounded-xl shadow-2xl"
          >
            {Array.from({ length: numPages }, (_, index) => (
              <div
                key={index}
                className="flex items-center justify-center overflow-hidden bg-white"
              >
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
    </div>
  );
};

export default FlipBookPDF;
