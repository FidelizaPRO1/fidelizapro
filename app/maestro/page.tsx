import { redirect } from "next/navigation";
import {
  ShieldCheck,
  LockKeyhole,
  CheckCircle2,
  LogOut,
} from "lucide-react";

import { exigirAccesoMaestro } from "@/lib/maestro/acceso";
import { createClient } from "@/lib/supabase/server";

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

  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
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

  const parametros = await searchParams;

  return (
    <main className="fp-maestro-privado">
      <header className="fp-maestro-cabecera">
        <div className="fp-maestro-marca">
          <ShieldCheck size={27} />
          <strong>FidelizaPRO</strong>
        </div>

        <form action={cerrarSesion}>
          <button
            type="submit"
            className="fp-maestro-salir"
          >
            <LogOut size={18} />
            <span>Cerrar sesión</span>
          </button>
        </form>
      </header>

      <section className="fp-maestro-contenido">
        <article className="fp-maestro-tarjeta">
          <div className="fp-maestro-icono">
            <ShieldCheck size={42} />
          </div>

          <span className="fp-maestro-etiqueta">
            ADMINISTRACIÓN PRIVADA
          </span>

          <h1>Panel Maestro</h1>

          <p>
            Bienvenido a la administración de FidelizaPRO.
          </p>

          <div className="fp-maestro-confirmacion">
            <CheckCircle2 size={24} />

            <div>
              <strong>Acceso administrativo verificado</strong>

              <small>
                Identidad y autorización comprobadas.
              </small>
            </div>
          </div>

          <div className="fp-maestro-proteccion">
            <LockKeyhole size={23} />

            <div>
              <strong>Entorno administrativo protegido</strong>

              <small>
                Independiente de las cuentas y los datos
                comerciales de los negocios.
              </small>
            </div>
          </div>

          {parametros.salida === "error" && (
            <div
              className="fp-maestro-error"
              role="alert"
            >
              No fue posible cerrar la sesión.
              Inténtalo nuevamente.
            </div>
          )}
        </article>
      </section>

      <footer className="fp-maestro-pie">
        FidelizaPRO · Administración de plataforma
      </footer>

      <style>{CSS}</style>
    </main>
  );
}

const CSS = `
.fp-maestro-privado{
  min-height:100vh;
  min-height:100dvh;
  background:#111827;
  color:#F8FAFC;
  display:flex;
  flex-direction:column;
  font-family:Arial,sans-serif;
}

.fp-maestro-privado *{
  box-sizing:border-box;
}

.fp-maestro-cabecera{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:14px;
  padding:16px clamp(14px,4vw,35px);
  background:#1E293B;
  border-bottom:1px solid #334155;
}

.fp-maestro-marca{
  display:flex;
  align-items:center;
  gap:9px;
  color:#14B8A6;
  font-size:23px;
  letter-spacing:-.6px;
}

.fp-maestro-salir{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  border:1px solid #64748B;
  background:transparent;
  color:#F8FAFC;
  font-size:13px;
  font-weight:600;
  border-radius:10px;
  min-height:42px;
  padding:10px 14px;
  cursor:pointer;
}

.fp-maestro-salir:hover{
  background:#334155;
}

.fp-maestro-salir:focus-visible{
  outline:3px solid #14B8A6;
  outline-offset:3px;
}

.fp-maestro-contenido{
  flex:1;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:30px 15px;
}

.fp-maestro-tarjeta{
  width:100%;
  max-width:520px;
  background:#1E293B;
  border:1px solid #334155;
  border-radius:22px;
  padding:clamp(20px,5vw,36px);
  display:grid;
  gap:18px;
  text-align:center;
  box-shadow:0 16px 40px rgba(0,0,0,.15);
}

.fp-maestro-icono{
  width:84px;
  height:84px;
  margin:auto;
  display:grid;
  place-items:center;
  background:#F5B94215;
  color:#F5B942;
  border:1px solid #F5B94266;
  border-radius:24px;
}

.fp-maestro-etiqueta{
  width:fit-content;
  margin:auto;
  background:#40351F;
  color:#F5B942;
  border-radius:20px;
  padding:7px 13px;
  font-size:11px;
  font-weight:700;
  letter-spacing:.7px;
}

.fp-maestro-tarjeta h1{
  margin:0;
  font-size:30px;
  line-height:1.25;
}

.fp-maestro-tarjeta p{
  margin:0;
  color:#CBD5E1;
  font-size:15px;
  line-height:1.6;
}

.fp-maestro-confirmacion,
.fp-maestro-proteccion{
  display:flex;
  align-items:center;
  gap:12px;
  text-align:left;
  padding:15px;
  border-radius:12px;
}

.fp-maestro-confirmacion{
  background:#0F766E20;
  border:1px solid #14B8A655;
  color:#5EEAD4;
}

.fp-maestro-proteccion{
  background:#111827;
  border:1px solid #334155;
  color:#CBD5E1;
}

.fp-maestro-confirmacion svg,
.fp-maestro-proteccion svg{
  flex-shrink:0;
}

.fp-maestro-confirmacion strong,
.fp-maestro-proteccion strong{
  display:block;
  font-size:14px;
  margin-bottom:5px;
}

.fp-maestro-confirmacion small,
.fp-maestro-proteccion small{
  display:block;
  color:#94A3B8;
  line-height:1.5;
  font-size:13px;
}

.fp-maestro-error{
  background:#713F12;
  color:#FDE68A;
  border-radius:10px;
  padding:13px;
  font-size:14px;
}

.fp-maestro-pie{
  text-align:center;
  color:#94A3B8;
  font-size:12px;
  padding:18px;
}

@media(max-width:480px){
  .fp-maestro-marca{
    font-size:20px;
  }

  .fp-maestro-salir{
    padding:9px;
    font-size:12px;
  }

  .fp-maestro-tarjeta h1{
    font-size:25px;
  }
}
`;
