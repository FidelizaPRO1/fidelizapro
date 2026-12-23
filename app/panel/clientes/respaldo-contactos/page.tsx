import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RespaldoContactosPanel from "@/components/panel/RespaldoContactosPanel";
import { TextoPanel } from "@/app/panel/TextoPanel";
import { Users, ShieldAlert } from "lucide-react";

// FidelizaPRO | NEG-35.2.3.4
// Ruta: app/panel/clientes/respaldo-contactos/page.tsx
// Proteccion en servidor, mas revalidacion en todas las RPC del modulo.
// Reutiliza el layout de panel y el cliente Supabase oficial del proyecto.
// No recibe business_id de URL ni del navegador, no consulta customers
// desde la pagina y no usa service_role.
export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function uuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function AvisoAcceso({ clave }: { clave: "fidErrorAcceso" | "fidSinNegocios" }) {
  // Usar claves existentes del diccionario de cinco idiomas. El titulo
  // especifico se muestra al montar el panel autorizado y se incorporara
  // al diccionario del menu en el siguiente paso.
  return (
    <section
      style={{
        maxWidth: 1450,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
        padding: "20px 16px 40px",
        color: "var(--fp-text)",
      }}
      aria-labelledby="fp-respaldo-acceso-titulo"
    >
      <h1
        id="fp-respaldo-acceso-titulo"
        style={{
          display: "flex", alignItems: "center", gap: 10,
          fontSize: 24, lineHeight: 1.25, fontWeight: 750,
          overflowWrap: "anywhere", margin: "0 0 14px",
        }}
      >
        <Users size={25} color="#14b8a6" aria-hidden="true" style={{ flexShrink: 0 }} />
        <TextoPanel clave="clientes" />
      </h1>
      <div
        role="alert"
        style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          boxSizing: "border-box", minWidth: 0, padding: 14,
          borderRadius: 10, border: "1px solid var(--fp-border)",
          background: "var(--fp-surface)", overflowWrap: "anywhere",
        }}
      >
        <ShieldAlert size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span><TextoPanel clave={clave} /></span>
      </div>
    </section>
  );
}

function contextoAutorizado(data: unknown, businessId: string): boolean {
  if (!record(data) || !uuid(data.business_id) || data.business_id.toLowerCase() !== businessId.toLowerCase()
      || (data.plan !== "monthly" && data.plan !== "annual" && data.plan !== "lifetime")
      || !record(data.capabilities)) return false;
  const premium = data.plan !== "monthly";
  const c = data.capabilities;
  return c.contacts === true && c.call === true && c.whatsapp === true
    && c.page_size === 20 && c.templates === (premium ? 10 : 5)
    && c.excel_export === premium && c.export_history === premium && c.backup_reminder === premium;
}

export default async function RespaldoContactosPage() {
  const supabase = await createClient();

  // 1. Identidad real de la sesion, nunca la proporcionada por un formulario.
  const { data: { user }, error: errorUsuario } = await supabase.auth.getUser();
  if (errorUsuario || !user || !uuid(user.id)) redirect("/login");

  // 2. Negocios vinculados con rol administrativo vigente.
  const { data: vinculos, error: errorVinculos } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (errorVinculos || !Array.isArray(vinculos)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  const ids: string[] = [];
  for (const item of vinculos) {
    if (!record(item) || !uuid(item.business_id)) {
      return <AvisoAcceso clave="fidErrorAcceso" />;
    }
    ids.push(item.business_id.toLowerCase());
  }
  const unicos = Array.from(new Set(ids));
  if (unicos.length === 0) return <AvisoAcceso clave="fidSinNegocios" />;

  // 3. Seleccionar el unico negocio activo autorizado por la misma politica
  // de Estadisticas. Si hay varios, no elegir arbitrariamente ni mezclar datos.
  const { data: negocios, error: errorNegocios } = await supabase
    .from("businesses")
    .select("id")
    .in("id", unicos)
    .eq("active", true)
    .limit(2);

  if (errorNegocios || !Array.isArray(negocios)) return <AvisoAcceso clave="fidErrorAcceso" />;
  if (negocios.length === 0) return <AvisoAcceso clave="fidSinNegocios" />;
  if (negocios.length !== 1) return <AvisoAcceso clave="fidErrorAcceso" />;

  const negocio = negocios[0];
  if (!record(negocio) || !uuid(negocio.id) || !unicos.includes(negocio.id.toLowerCase())) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }
  const businessId = negocio.id.toLowerCase();

  // 4. Validar membresia vigente y capacidades con la RPC instalada.
  // Esta comprobacion lee configuracion, no clientes ni respaldos; no se
  // serializa la configuracion en el HTML ni se proporcionan sus textos.
  // El idioma visible lo resuelve useIdiomaPanel en el cliente.
  const { data: acceso, error: errorAcceso } = await supabase.rpc("fp_contactos_configuracion", {
    p_business_id: businessId,
    p_expected_user_id: user.id,
    p_locale: "ES",
  });

  if (errorAcceso || !contextoAutorizado(acceso, businessId)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  // 5. El componente obtiene unicamente los contactos de la RPC autenticada,
  // en paginas calculadas de 20. Ninguna lista se copia o precarga aqui.
  return <RespaldoContactosPanel businessId={businessId} expectedUserId={user.id} />;
}
