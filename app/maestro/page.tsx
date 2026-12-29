import { redirect } from "next/navigation";

import {
  exigirAccesoMaestro,
} from "@/lib/maestro/acceso";

import {
  createMasterServerClient,
} from "@/lib/maestro/supabase-servidor";

import PanelMaestroVisual
  from "./PanelMaestroVisual";

import AvisoActualizacionMaestro
  from "./AvisoActualizacionMaestro";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const metadata = {
  title: "Panel Maestro | FidelizaPRO",

  robots: {
    index: false,
    follow: false,
  },
};

async function verificarAcceso() {
  try {

    await exigirAccesoMaestro();

  } catch {

    redirect("/maestro/acceso");

  }
}

async function cerrarSesion() {
  "use server";

  await verificarAcceso();

  const supabase =
    await createMasterServerClient();

  // Cerrar exclusivamente la sesion maestra.

  const { error } =
    await supabase.auth.signOut({
      scope: "local",
    });

  if (error) {

    redirect("/maestro?salida=error");

  }

  redirect("/maestro/acceso");
}

export default async function PanelMaestroPage({
  searchParams,
}: {
  searchParams: Promise<{
    salida?: string;
  }>;
}) {
  await verificarAcceso();

  const parametros =
    await searchParams;

  // Reutilizar el mismo identificador
  // de despliegue del portal consumidor.

  const version =
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    null;

  return (
    <>
      <PanelMaestroVisual

        cerrarSesionAction={
          cerrarSesion
        }

        errorSalida={
          parametros.salida === "error"
        }

      />

      <AvisoActualizacionMaestro
        version={version}
      />
    </>
  );
}
