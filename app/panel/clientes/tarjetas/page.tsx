import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TarjetasDigitales, { type MarcaTarjeta, type ClienteTarjeta } from "./TarjetasDigitales";

export const dynamic = "force-dynamic";

const hex = (valor: string | null | undefined, respaldo: string) =>
  valor && /^#[0-9a-f]{6}$/i.test(valor) ? valor : respaldo;

export default async function TarjetasPage() {
  const supabase = await createClient();
  const { data: { user }, error: errorAuth } = await supabase.auth.getUser();
  if (errorAuth || !user) redirect("/login");

  const { data: membresias, error: errorMembresias } = await supabase
    .from("business_members").select("business_id").eq("user_id", user.id)
    .eq("is_active", true).in("role", ["owner", "admin"]);
  const ids = [...new Set((membresias ?? []).map(m => m.business_id))];
  if (errorMembresias) return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;
  if (ids.length !== 1) return <TarjetasDigitales clientes={[]} marca={null} estado="acceso"/>;

  const { data: negocio, error: errorNegocio } = await supabase.from("businesses")
    .select("id,name,category_id,logo_url,primary_color")
    .eq("id", ids[0]).eq("active", true).maybeSingle();
  if (errorNegocio) return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;
  if (!negocio) return <TarjetasDigitales clientes={[]} marca={null} estado="acceso"/>;

  const [clientesResult, ajustesResult, categoriaResult] = await Promise.all([
    supabase.from("customers").select("id,full_name,phone,points_balance", { count: "exact" })
      .eq("business_id", negocio.id).order("created_at", { ascending:false }).order("id").range(0,499),
    supabase.from("business_brand_settings").select("slogan,banner_path,background_color,text_color,card_frame")
      .eq("business_id", negocio.id).maybeSingle(),
    negocio.category_id
      ? supabase.from("business_categories").select("name").eq("id", negocio.category_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (clientesResult.error || ajustesResult.error || categoriaResult.error) {
    return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;
  }

  // Respeta el límite de filas de la API sin truncar clientes del negocio.
  const clientes: ClienteTarjeta[] = [...(clientesResult.data ?? [])];
  if (clientesResult.count == null) return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;
  for (let inicio=500; inicio<clientesResult.count; inicio+=500) {
    const { data,error }=await supabase.from("customers").select("id,full_name,phone,points_balance")
      .eq("business_id", negocio.id).order("created_at",{ascending:false}).order("id").range(inicio,inicio+499);
    if(error || !data) return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;
    clientes.push(...data);
  }
  if(clientes.length!==clientesResult.count||new Set(clientes.map(c=>c.id)).size!==clientes.length)
    return <TarjetasDigitales clientes={[]} marca={null} estado="error"/>;

  // Reutiliza el almacenamiento privado de identidad comercial del negocio.
  // Nunca se aceptan rutas proporcionadas por el navegador.
  async function imagen(kind: "logos" | "banners", path: string | null | undefined) {
    if (!path || !path.startsWith(`${negocio!.id}/${kind}/`) ||
      path.split("/").length !== 3 || !/^[0-9a-f-]{36}\.webp$/i.test(path.split("/").pop() ?? "")) return null;
    const { data, error } = await supabase.storage.from("business-brand-images").createSignedUrl(path, 300);
    return error ? null : data?.signedUrl ?? null;
  }

  const ajustes = ajustesResult.data;
  const [logo, banner] = await Promise.all([imagen("logos", negocio.logo_url), imagen("banners", ajustes?.banner_path)]);
  const marca: MarcaTarjeta = {
    name: negocio.name, category: categoriaResult.data?.name ?? "",
    logo, banner, slogan: ajustes?.slogan ?? null, frame: ajustes?.card_frame ?? null,
    primary: hex(negocio.primary_color, "#2563EB"), background: hex(ajustes?.background_color, "#09090B"),
    text: hex(ajustes?.text_color, "#FFFFFF"),
  };

  // Cada registro de cliente produce una sola vista de tarjeta, sin nuevas filas,
  // sin recalcular puntos y sin crear identificadores de acceso en este módulo.
  return <TarjetasDigitales clientes={clientes} marca={marca} estado="ok"/>;
}
