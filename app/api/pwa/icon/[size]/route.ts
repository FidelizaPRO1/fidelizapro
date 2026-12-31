import { ImageResponse } from "next/og";
import { createElement } from "react";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.1.1
 * Iconos PNG publicos para instalar la PWA.
 * Solo dimensiones predefinidas; sin datos de negocio ni de usuario.
 */
export const runtime = "nodejs";

const dimensions = { "192": 192, "512": 512, "maskable-512": 512 } as const;

type Context = { params: Promise<{ size: string }> };

export async function GET(_request: Request, context: Context) {
  const { size: key } = await context.params;
  if (!Object.prototype.hasOwnProperty.call(dimensions, key)) {
    return new Response(null, { status: 404 });
  }

  const size = dimensions[key as keyof typeof dimensions];
  // El monograma cabe dentro de la zona segura de una mascara circular.
  const mark = createElement("div", {
    style: {
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#111827",
      fontWeight: 800,
      fontSize: Math.round(size * 0.32),
      letterSpacing: -Math.round(size * 0.018),
    },
  },
  createElement("span", { style: { color: "#14B8A6" } }, "F"),
  createElement("span", { style: { color: "#FFFFFF" } }, "P"));

  return new ImageResponse(mark, {
    width: size,
    height: size,
    headers: {
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
