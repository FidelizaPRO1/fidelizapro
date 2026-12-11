import type { ReactNode } from "react";
import EstructuraPanel from "./EstructuraPanel";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return <EstructuraPanel>{children}</EstructuraPanel>;
}
