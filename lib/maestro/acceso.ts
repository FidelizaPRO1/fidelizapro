import "server-only";

// FidelizaPRO
// FP-24.2.1.3.1
// Control centralizado de acceso maestro

import { createClient } from "@/lib/supabase/server";

export type AccesoMaestro =

    | {
        estado: "autorizado";
        usuarioId: string;
        rol: "master_owner";
    }

    | {
        estado: "sin_sesion";
    }

    | {
        estado: "doble_autenticacion";
    }

    | {
        estado: "denegado";
    }

    | {
        estado: "no_disponible";
    };

export async function consultarAccesoMaestro():
    Promise<AccesoMaestro> {

    try {

        const supabase = await createClient();

        // Verificacion real de identidad

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (!user) {

            return {
                estado: "sin_sesion",
            };

        }

        if (authError) {

            return {
                estado: "no_disponible",
            };

        }

        // Verificacion contra la base privada

        const {
            data,
            error,
        } = await supabase.rpc(
            "fp_master_access_v1"
        );

        if (error) {

            return {
                estado: "no_disponible",
            };

        }

        // Acceso exclusivo del propietario maestro

        if (data === "authorized") {

            return {
                estado: "autorizado",
                usuarioId: user.id,
                rol: "master_owner",
            };

        }

        // Cuenta autorizada pendiente de MFA

        if (data === "mfa_required") {

            return {
                estado: "doble_autenticacion",
            };

        }

        // Acceso comercial o usuario no autorizado

        if (data === "denied") {

            return {
                estado: "denegado",
            };

        }

        // Ante una respuesta desconocida,
        // nunca se habilita el acceso.

        return {
            estado: "no_disponible",
        };

    } catch {

        return {
            estado: "no_disponible",
        };

    }

}

// Proteccion reutilizable para operaciones maestras

export async function exigirAccesoMaestro() {

    const acceso = await consultarAccesoMaestro();

    if (acceso.estado !== "autorizado") {

        throw new Error(
            "Acceso maestro no autorizado"
        );

    }

    return acceso;

}
