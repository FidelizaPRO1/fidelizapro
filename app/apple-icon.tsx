import { ImageResponse } from "next/og";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.1.3
 * Icono de pantalla de inicio iOS: Next.js publica la etiqueta
 * apple-touch-icon sin modificar el layout ni las sesiones.
 */
export const runtime = "nodejs";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#111827",
        fontWeight: 800,
        fontSize: 58,
        letterSpacing: -3,
      }}>
        <span style={{ color: "#14B8A6" }}>F</span>
        <span style={{ color: "#FFFFFF" }}>P</span>
      </div>
    ),
    size,
  );
}
