
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const RUTA = "/panel/clientes/agenda";

async function contextoAgenda() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  const { data: miembros, error: acceso } =
    await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  if (acceso || !miembros) redirect("/panel");

  const negocios = Array.from(
    new Set(miembros.map((m) => m.business_id))
  );

  if (negocios.length !== 1) redirect("/panel");

  const businessId = negocios[0];

  const { data: negocio, error: errorNegocio } =
    await supabase
      .from("businesses")
      .select("id")
      .eq("id", businessId)
      .eq("active", true)
      .maybeSingle();

  if (errorNegocio || !negocio) redirect("/panel");

  const { data: capacidad, error: errorCapacidad } =
    await supabase.rpc("agenda_consultar_capacidad", {
      p_business_id: businessId,
    });

  if (errorCapacidad || !capacidad) redirect("/panel");

  return { supabase, businessId, capacidad };
}

async function crearActividad(form: FormData) {
  "use server";

  const { supabase, businessId } =
    await contextoAgenda();

  const valor = (nombre: string) =>
    String(form.get(nombre) ?? "").trim();

  const { error } = await supabase.rpc(
    "agenda_crear_actividad",
    {
      p_business_id: businessId,
      p_request_id: valor("request_id"),
      p_title: valor("title"),
      p_category_id: valor("category") || null,
      p_notes: valor("notes"),
      p_scheduled_date: valor("date") || null,
      p_scheduled_time: valor("time") || null,
      p_priority: valor("priority") || "normal",
      p_contact_name: valor("contact") || null,
      p_contact_phone: valor("phone") || null,
      p_visibility: "private",
    }
  );

  if (error) redirect(`${RUTA}?error=guardar`);

  revalidatePath(RUTA);
  redirect(RUTA);
}

async function cambiarEstado(form: FormData) {
  "use server";

  const { supabase, businessId } =
    await contextoAgenda();

  const accion = String(form.get("action") ?? "");

  if (!["complete", "cancel", "reopen", "reactivate"]
    .includes(accion)) {
    redirect(`${RUTA}?error=estado`);
  }

  const { error } = await supabase.rpc(
    "agenda_gestionar_estado",
    {
      p_business_id: businessId,
      p_activity_id: String(form.get("id")),
      p_action: accion,
      p_reason: null,
    }
  );

  if (error) redirect(`${RUTA}?error=estado`);

  revalidatePath(RUTA);
  redirect(RUTA);
}

type Actividad = {
  id: string;
  title: string;
  notes: string;
  status: string;
  priority: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  category_name: string | null;
  contact_name: string | null;
};

type Categoria = {
  id: string;
  name: string;
};

export default async function AgendaPage() {
  const { supabase, businessId, capacidad } =
    await contextoAgenda();

  const [consulta, categorias] = await Promise.all([
    supabase.rpc("agenda_consultar_actividades", {
      p_business_id: businessId,
      p_incluir_sin_fecha: true,
      p_limit: 100,
      p_offset: 0,
    }),
    supabase.rpc("agenda_consultar_categorias", {
      p_business_id: businessId,
    }),
  ]);

  if (consulta.error || categorias.error) {
    return (
      <section className="p-6">
        <h1 className="text-xl font-bold">
          Agenda comercial
        </h1>
        <p>No fue posible consultar la agenda.</p>
        <a href={RUTA}>Volver a intentar</a>
      </section>
    );
  }

  const actividades: Actividad[] =
    consulta.data?.actividades ?? [];

  const listaCategorias: Categoria[] =
    categorias.data?.categorias ?? [];

  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const pendientes = actividades.filter(
    (a) => a.status === "pending"
  );

  const indicadores = [
    {
      nombre: "Para hoy",
      valor: pendientes.filter(
        (a) => a.scheduled_date === hoy
      ).length,
    },
    {
      nombre: "Pendientes",
      valor: pendientes.length,
    },
    {
      nombre: "Completadas",
      valor: actividades.filter(
        (a) => a.status === "completed"
      ).length,
    },
    {
      nombre: "Vencidas",
      valor: pendientes.filter(
        (a) => a.scheduled_date &&
          a.scheduled_date < hoy
      ).length,
    },
  ];

  const campo =
    "w-full rounded-lg border border-slate-300 " +
    "bg-transparent px-3 py-2 dark:border-slate-700";

  const tarjeta =
    "rounded-xl border border-slate-200 p-4 " +
    "dark:border-slate-700";

  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <a
            href="/panel"
            className="text-sm text-blue-500"
          >
            ← Volver al inicio
          </a>
          <h1 className="mt-2 text-2xl font-bold">
            Agenda comercial
          </h1>
          <p className="text-sm opacity-70">
            Organiza tus actividades y seguimientos.
          </p>
        </div>

        <a
          href="#nueva"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          + Nueva actividad
        </a>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {indicadores.map((item) => (
          <div key={item.nombre} className={tarjeta}>
            <p className="text-sm opacity-70">
              {item.nombre}
            </p>
            <p className="mt-2 text-2xl font-bold">
              {item.valor}
            </p>
          </div>
        ))}
      </div>

      <p className="text-xs opacity-70">
        Indicadores de las actividades cargadas.
        Total disponible: {consulta.data?.total ?? 0}.
      </p>

      <section className={tarjeta}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">
            Capacidad de mi agenda
          </h2>
          <span className="text-sm text-teal-500">
            {capacidad.plan === "annual"
              ? "Plan anual"
              : "Plan mensual"}
          </span>
        </div>

        <p className="mt-3 text-sm">
          {capacidad.actividades_pendientes} de{" "}
          {capacidad.max_actividades_pendientes}{" "}
          actividades pendientes
        </p>

        <progress
          className="mt-2 w-full accent-teal-500"
          value={capacidad.actividades_pendientes}
          max={capacidad.max_actividades_pendientes}
        />
      </section>

      <div className="flex flex-wrap gap-3">
        <a
          href="/panel/clientes/crm"
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm text-white"
        >
          CRM y seguimiento
        </a>
      </div>

      <section id="nueva" className={tarjeta}>
        <h2 className="mb-4 font-semibold">
          Nueva actividad
        </h2>

        <form
          action={crearActividad}
          className="grid gap-3 md:grid-cols-2"
        >
          <input
            type="hidden"
            name="request_id"
            value={crypto.randomUUID()}
          />

          <label className="space-y-1">
            <span className="text-sm">Título</span>
            <input
              name="title"
              required
              maxLength={capacidad.max_caracteres_titulo}
              className={campo}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm">Categoría</span>
            <select name="category" className={campo}>
              <option value="">Sin categoría</option>
              {listaCategorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-sm">Fecha</span>
            <input
              name="date"
              type="date"
              defaultValue={hoy}
              className={campo}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm">Hora</span>
            <input
              name="time"
              type="time"
              className={campo}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm">Prioridad</span>
            <select
              name="priority"
              defaultValue="normal"
              className={campo}
            >
              <option value="low">Baja</option>
              <option value="normal">Normal</option>
              <option value="high">Alta</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-sm">Contacto</span>
            <input
              name="contact"
              maxLength={150}
              className={campo}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm">
              Teléfono internacional
            </span>
            <input
              name="phone"
              type="tel"
              placeholder="+57"
              pattern="\+[1-9][0-9]{1,14}"
              className={campo}
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="text-sm">Notas</span>
            <textarea
              name="notes"
              maxLength={capacidad.max_caracteres_notas}
              rows={3}
              className={campo}
            />
          </label>

          <button
            type="submit"
            disabled={!capacidad.puede_crear_actividad}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Guardar actividad
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">
          Mis actividades
        </h2>

        {actividades.length === 0 && (
          <div className={tarjeta}>
            No hay actividades registradas.
          </div>
        )}

        {actividades.map((a) => (
          <article key={a.id} className={tarjeta}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">
                  {a.title}
                </h3>
                <p className="text-xs opacity-70">
                  {a.scheduled_date ?? "Sin fecha"}{" "}
                  {a.scheduled_time?.slice(0, 5)}
                  {" · "}
                  {a.category_name ?? "Sin categoría"}
                </p>
              </div>

              <span className="rounded-full bg-slate-500/10 px-3 py-1 text-xs">
                {a.status === "completed"
                  ? "Completada"
                  : a.status === "cancelled"
                    ? "Cancelada"
                    : "Pendiente"}
              </span>
            </div>

            {a.notes && (
              <p className="mt-3 whitespace-pre-wrap text-sm">
                {a.notes}
              </p>
            )}

            {a.contact_name && (
              <p className="mt-2 text-sm">
                Contacto: {a.contact_name}
              </p>
            )}

            <form
              action={cambiarEstado}
              className="mt-3 flex flex-wrap gap-2"
            >
              <input
                type="hidden"
                name="id"
                value={a.id}
              />

              {a.status === "pending" ? (
                <>
                  <button
                    name="action"
                    value="complete"
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs text-white"
                  >
                    Completar
                  </button>
                  <button
                    name="action"
                    value="cancel"
                    className="rounded-lg border px-3 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  name="action"
                  value={
                    a.status === "completed"
                      ? "reopen"
                      : "reactivate"
                  }
                  className="rounded-lg bg-blue-600 px-3 py-2 text-xs text-white"
                >
                  Volver a pendiente
                </button>
              )}
            </form>
          </article>
        ))}
      </section>
    </main>
  );
}
