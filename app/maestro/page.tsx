import { redirect } from "next/navigation";

import {
  exigirAccesoMaestro,
} from "@/lib/maestro/acceso";

import {
  createMasterServerClient,
} from "@/lib/maestro/supabase-servidor";

import PanelMaestroVisual
  from "./PanelMaestroVisual";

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

  return (

    <PanelMaestroVisual

      cerrarSesionAction={
        cerrarSesion
      }

      errorSalida={
        parametros.salida === "error"
      }

    />

  );

}
