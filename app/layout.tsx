import type { Metadata } from "next";
import "./globals.css";
import ActualizacionUniversal from "./ActualizacionUniversal";
import RegistroWebPush from "./RegistroWebPush";

export const metadata: Metadata = {
  title: "FidelizaPRO | Fideliza clientes",
  description:
    "Plataforma inteligente de fidelización de clientes para todos los negocios.",
  applicationName: "FidelizaPRO",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const version = process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    null;

  return (
    <html lang="es">
      <body>
        {children}
        <ActualizacionUniversal version={version} />
        <RegistroWebPush />
      </body>
    </html>
  );
}
