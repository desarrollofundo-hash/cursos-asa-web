import { useEffect, useState } from "react";
import QRCode from "qrcode";

function CodigoQR({ valor }) {
  const [qr, setQr] = useState("");

  useEffect(() => {
    const generar = async () => {
      try {
        if (!valor) {
          setQr("");
          return;
        }

        const data = await QRCode.toDataURL(valor, {
          width: 180,
          margin: 1,
          errorCorrectionLevel: "M",
        });

        setQr(data);
      } catch (error) {
      /*   console.error("Error generando QR:", error); */
        setQr("");
      }
    };

    generar();
  }, [valor]);

  if (!qr) return null;

  return (
    <img
      src={qr}
      alt="Código QR"
      style={{
        width: "80px",
        height: "80px",
        objectFit: "contain",
      }}
    />
  );
}

export default CodigoQR;
