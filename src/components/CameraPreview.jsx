
import { useState } from "react";

export default function CameraPreview() {
  const [fotoUrl, setFotoUrl] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function tomarFoto() {
    setCargando(true);
    setError("");

    try {
      const response = await fetch(
        `/snapshot?t=${Date.now()}`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("No se pudo capturar la foto");
      }

      const blob = await response.blob();

      if (fotoUrl) {
        URL.revokeObjectURL(fotoUrl);
      }

      setFotoUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  function repetir() {
    if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    setFotoUrl(null);
  }

  return (
    <section>
      <h2>Camara de Raspberry Pi</h2>

      <img
        src={fotoUrl || "/stream"}
        alt="Camara de registro"
        style={{
          width: "100%",
          maxWidth: 640,
          aspectRatio: "4 / 3",
          objectFit: "contain",
          background: "#111",
          borderRadius: 12
        }}
      />

      <div style={{ marginTop: 16 }}>
        {!fotoUrl ? (
          <button onClick={tomarFoto} disabled={cargando}>
            {cargando ? "Capturando..." : "Tomar foto"}
          </button>
        ) : (
          <button onClick={repetir}>
            Repetir foto
          </button>
        )}
      </div>

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
