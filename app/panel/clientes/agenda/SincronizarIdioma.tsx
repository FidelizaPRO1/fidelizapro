
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { normalizarIdiomaAgenda } from "./IdiomasAgenda";

export default function SincronizarIdioma() {
  const router = useRouter();

  useEffect(() => {
    function sincronizar() {
      const idioma = normalizarIdiomaAgenda(
        localStorage.getItem("fp-idioma-panel")
      );

      const actual = document.cookie
        .split("; ")
        .find((c) => c.startsWith("fp-idioma-agenda="))
        ?.split("=")[1];

      if (actual !== idioma) {
        document.cookie =
          "fp-idioma-agenda=" + idioma +
          "; Path=/panel; Max-Age=31536000" +
          "; SameSite=Lax" +
          (location.protocol === "https:" ? "; Secure" : "");

        router.refresh();
      }
    }

    sincronizar();

    const intervalo = window.setInterval(
      sincronizar, 750
    );

    window.addEventListener("storage", sincronizar);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener(
        "storage", sincronizar
      );
    };
  }, [router]);

  return null;
}
