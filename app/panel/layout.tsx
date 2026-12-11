import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return <div className="fidelizapro-panel" style={{ minHeight: "100dvh", background: "#111827", color: "#F9FAFB" }}>{children}</div>;
}
