"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserPlus, Save, CheckCircle, Gift } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "../EstructuraPanel";
import { normalizarTelefono, obtenerPaisTelefono, obtenerPaisesTelefono } from "@/lib/telefonia";

const paises = obtenerPaisesTelefono();
const locales = { ES: "es", EN: "en", PT: "pt", FR: "fr", IT: "it" };

const etiquetasPais = {
  ES: "País del teléfono",
  EN: "Phone country",
  PT: "País do telefone",
  FR: "Pays du téléphone",
  IT: "Paese del telefono"
};

const textos = {
  ES: ["Mis clientes", "Registrar cliente", "Agrega un nuevo cliente a tu negocio.", "Información personal", "Nombre completo", "Ej. Juan Carlos Pérez", "Teléfono / WhatsApp", "Ej. +57 300 123 4567", "Correo electrónico (opcional)", "correo@ejemplo.com", "* Campo obligatorio.", "Guardar cliente", "Guardando…", "Cancelar", "Cliente registrado correctamente.", "No fue posible registrar el cliente.", "Debes iniciar sesión.", "No hay un único negocio autorizado.", "Ver mis clientes", "Introduce un nombre válido.", "El nombre no puede superar 150 caracteres.", "El teléfono no puede superar 40 caracteres.", "Introduce un correo válido de hasta 254 caracteres.", "Campo obligatorio.", "Introduce un número telefónico válido.", "Introduce un correo válido o deja el campo vacío.", "Completa correctamente los campos para habilitar el botón.", "Nombre válido", "Formato válido"],
  EN: ["My customers", "Register customer", "Add a new customer to your business.", "Personal information", "Full name", "E.g. John Smith", "Phone / WhatsApp", "E.g. +57 300 123 4567", "Email (optional)", "email@example.com", "* Required field.", "Save customer", "Saving…", "Cancel", "Customer registered successfully.", "Could not register customer.", "Please sign in.", "No single authorized business.", "View my customers", "Enter a valid name.", "Name must not exceed 150 characters.", "Phone must not exceed 40 characters.", "Enter a valid email of up to 254 characters.", "Required field.", "Enter a valid phone number.", "Enter a valid email or leave this field empty.", "Complete the fields correctly to enable the button.", "Valid name", "Valid format"],
  PT: ["Meus clientes", "Cadastrar cliente", "Adicione um novo cliente ao seu negócio.", "Informações pessoais", "Nome completo", "Ex. João Silva", "Telefone / WhatsApp", "Ex. +57 300 123 4567", "E-mail (opcional)", "email@exemplo.com", "* Campo obrigatório.", "Salvar cliente", "Salvando…", "Cancelar", "Cliente cadastrado com sucesso.", "Não foi possível cadastrar o cliente.", "Inicie sessão.", "Não há um único negócio autorizado.", "Ver meus clientes", "Insira um nome válido.", "O nome não pode exceder 150 caracteres.", "O telefone não pode exceder 40 caracteres.", "Insira um e-mail válido de até 254 caracteres.", "Campo obrigatório.", "Insira um número de telefone válido.", "Insira um e-mail válido ou deixe o campo vazio.", "Preencha corretamente os campos para habilitar o botão.", "Nome válido", "Formato válido"],
  FR: ["Mes clients", "Inscrire un client", "Ajoutez un nouveau client à votre entreprise.", "Informations personnelles", "Nom complet", "Ex. Jean Dupont", "Téléphone / WhatsApp", "Ex. +57 300 123 4567", "E-mail (facultatif)", "email@exemple.com", "* Champ obligatoire.", "Enregistrer le client", "Enregistrement…", "Annuler", "Client inscrit avec succès.", "Impossible d’inscrire le client.", "Veuillez vous connecter.", "Aucune entreprise autorisée unique.", "Voir mes clients", "Saisissez un nom valide.", "Le nom ne doit pas dépasser 150 caractères.", "Le téléphone ne doit pas dépasser 40 caractères.", "Saisissez une adresse e-mail valide de 254 caractères maximum.", "Champ obligatoire.", "Saisissez un numéro de téléphone valide.", "Saisissez une adresse e-mail valide ou laissez ce champ vide.", "Remplissez correctement les champs pour activer le bouton.", "Nom valide", "Format valide"],
  IT: ["I miei clienti", "Registra cliente", "Aggiungi un nuovo cliente alla tua attività.", "Informazioni personali", "Nome completo", "Es. Mario Rossi", "Telefono / WhatsApp", "Es. +57 300 123 4567", "Email (facoltativa)", "email@esempio.com", "* Campo obbligatorio.", "Salva cliente", "Salvataggio…", "Annulla", "Cliente registrato correttamente.", "Impossibile registrare il cliente.", "Accedi al tuo account.", "Nessuna attività autorizzata univoca.", "Vedi i miei clienti", "Inserisci un nome valido.", "Il nome non può superare 150 caratteri.", "Il telefono non può superare 40 caratteri.", "Inserisci un indirizzo email valido di massimo 254 caratteri.", "Campo obbligatorio.", "Inserisci un numero di telefono valido.", "Inserisci un indirizzo email valido o lascia il campo vuoto.", "Compila correttamente i campi per abilitare il pulsante.", "Nome valido", "Formato valido"],
};

const textosCumpleanos = {
  ES: {
    fecha: "Fecha de nacimiento (opcional)",
    ayuda: "¡Celebra tu cumpleaños con nosotros! Registra tu fecha de nacimiento y descubre el obsequio que podrás reclamar al realizar una compra durante tu mes de cumpleaños.",
    formato: "Día / mes / año.",
    quitar: "Quitar fecha",
    invalida: "Introduce una fecha válida desde 1900, que no sea futura, o deja el campo vacío.",
    zona: "Configura una zona horaria válida en Mi negocio para registrar fechas de nacimiento. Puedes guardar el cliente sin fecha.",
    incierto: "No se pudo confirmar el registro. Revisa Mis clientes antes de intentar registrarlo nuevamente.",
    condiciones: "Obsequios sujetos a las políticas, condiciones y disponibilidad del negocio."
  },
  EN: {
    fecha: "Date of birth (optional)",
    ayuda: "Celebrate your birthday with us! Add your date of birth and discover the gift you can claim when you make a purchase during your birthday month.",
    formato: "Day / month / year.",
    quitar: "Clear date",
    invalida: "Enter a valid date from 1900 that is not in the future, or leave this field blank.",
    zona: "Set a valid time zone in My business to register dates of birth. You can save the customer without a date.",
    incierto: "Registration could not be confirmed. Check My customers before trying to register this customer again.",
    condiciones: "Gifts are subject to the business’s policies, conditions and availability."
  },
  PT: {
    fecha: "Data de nascimento (opcional)",
    ayuda: "Celebre seu aniversário conosco! Registre sua data de nascimento e descubra o presente que poderá resgatar ao realizar uma compra durante o mês do seu aniversário.",
    formato: "Dia / mês / ano.",
    quitar: "Remover data",
    invalida: "Informe uma data válida a partir de 1900, que não seja futura, ou deixe o campo vazio.",
    zona: "Configure um fuso horário válido em Meu negócio para registrar datas de nascimento. Você pode cadastrar o cliente sem a data.",
    incierto: "Não foi possível confirmar o cadastro. Consulte Meus clientes antes de tentar cadastrar o cliente novamente.",
    condiciones: "Presentes sujeitos às políticas, condições e disponibilidade do negócio."
  },
  FR: {
    fecha: "Date de naissance (facultative)",
    ayuda: "Fêtez votre anniversaire avec nous ! Renseignez votre date de naissance et découvrez le cadeau à réclamer lors d’un achat pendant votre mois d’anniversaire.",
    formato: "Jour / mois / année.",
    quitar: "Effacer la date",
    invalida: "Saisissez une date valide à partir de 1900, non future, ou laissez ce champ vide.",
    zona: "Configurez un fuseau horaire valide dans Mon entreprise pour enregistrer les dates de naissance. Vous pouvez inscrire le client sans date.",
    incierto: "L’inscription n’a pas pu être confirmée. Consultez Mes clients avant de tenter une nouvelle inscription.",
    condiciones: "Cadeaux soumis aux politiques, conditions et disponibilités de l’entreprise."
  },
  IT: {
    fecha: "Data di nascita (facoltativa)",
    ayuda: "Festeggia il tuo compleanno con noi! Registra la tua data di nascita e scopri il regalo che potrai richiedere effettuando un acquisto nel mese del tuo compleanno.",
    formato: "Giorno / mese / anno.",
    quitar: "Rimuovi data",
    invalida: "Inserisci una data valida a partire dal 1900, non futura, oppure lascia vuoto il campo.",
    zona: "Configura un fuso orario valido in La mia attività per registrare le date di nascita. Puoi salvare il cliente senza data.",
    incierto: "Impossibile confermare la registrazione. Controlla I miei clienti prima di riprovare.",
    condiciones: "Regali soggetti alle politiche, alle condizioni e alla disponibilità dell’attività."
  }
};

const FECHA_MINIMA = "1900-01-01";

function fechaLocalNegocio(
  zona: string | null,
  ahora = new Date()
): string | null {
  if (!zona) return null;

  try {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: zona,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      calendar: "gregory",
      numberingSystem: "latn"
    }).formatToParts(ahora);

    const valor = (tipo: string) =>
      partes.find(p => p.type === tipo)?.value;

    const anio = valor("year");
    const mes = valor("month");
    const dia = valor("day");

    return anio && mes && dia
      ? `${anio.padStart(4, "0")}-${mes}-${dia}`
      : null;
  } catch {
    return null;
  }
}

function fechaNacimientoValida(
  fecha: string,
  hoy: string | null
): boolean {
  if (!fecha) return true;

  if (
    !hoy ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    fecha < FECHA_MINIMA ||
    fecha > hoy
  ) {
    return false;
  }

  const [anio, mes, dia] = fecha.split("-").map(Number);
  const comprobada = new Date(Date.UTC(anio, mes - 1, dia));

  return (
    comprobada.getUTCFullYear() === anio &&
    comprobada.getUTCMonth() === mes - 1 &&
    comprobada.getUTCDate() === dia
  );
}

export default function RegistrarCliente() {
  const idioma = useIdiomaPanel();
  const t = textos[idioma] ?? textos.ES;
  const tc = textosCumpleanos[idioma] ?? textosCumpleanos.ES;

  const [pais, setPais] = useState("");
  const [paisNegocio, setPaisNegocio] = useState("");
  const [zonaHoraria, setZonaHoraria] = useState<string | null>(null);
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [registroIncierto, setRegistroIncierto] = useState(false);
  const [negocioListo, setNegocioListo] = useState(false);
  const [errorCarga, setErrorCarga] = useState<number | null>(null);

  const nombresPais = new Intl.DisplayNames(
    [locales[idioma] ?? "es"],
    { type: "region" }
  );

  useEffect(() => {
    let vigente = true;

    async function cargar() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error
        } = await supabase.auth.getUser();

        if (error || !user) {
          if (vigente) setErrorCarga(16);
          return;
        }

        const {
          data: membresias,
          error: errorMembresias
        } = await supabase
          .from("business_members")
          .select("business_id")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .in("role", ["owner", "admin"]);

        const ids = [
          ...new Set(
            (membresias ?? []).map(m => m.business_id)
          )
        ];

        if (errorMembresias || ids.length !== 1) {
          if (vigente) setErrorCarga(17);
          return;
        }

        const {
          data: negocio,
          error: errorNegocio
        } = await supabase
          .from("businesses")
          .select("id,country_code,time_zone")
          .eq("id", ids[0])
          .eq("active", true)
          .maybeSingle();

        if (errorNegocio || !negocio) {
          if (vigente) setErrorCarga(17);
          return;
        }

        if (vigente) {
          const codigo =
            obtenerPaisTelefono(negocio.country_code) ?? "";

          setPaisNegocio(codigo);
          setPais(codigo);
          setZonaHoraria(negocio.time_zone ?? null);
          setNegocioListo(true);
        }
      } catch {
        if (vigente) setErrorCarga(15);
      }
    }

    void cargar();

    return () => {
      vigente = false;
    };
  }, []);

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [clienteRegistrado, setClienteRegistrado] = useState("");

  const confirmacion = useRef<HTMLDivElement>(null);

  const [mensaje, setMensaje] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const bloqueo = useRef(false);

  const nombreValido =
    nombre.trim().length > 0 && nombre.length <= 150;

  const telefonoNormalizado =
    normalizarTelefono(telefono, pais);

  const telefonoValido =
    negocioListo &&
    telefono.length <= 40 &&
    telefonoNormalizado.valido;

  const correoValido =
    !correo.trim() ||
    (
      correo.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
    );

  const fechaMaxima = fechaLocalNegocio(zonaHoraria);

  const fechaValida = fechaNacimientoValida(
    fechaNacimiento,
    fechaMaxima
  );

  const formularioValido =
    nombreValido &&
    telefonoValido &&
    correoValido &&
    fechaValida;

  const edicionBloqueada = guardando || registroIncierto;

  useEffect(() => {
    if (mensaje === 14) {
      confirmacion.current?.focus();
      confirmacion.current?.scrollIntoView({
        block: "nearest"
      });
    }
  }, [mensaje]);

  async function guardar() {
    if (
      bloqueo.current ||
      registroIncierto ||
      !formularioValido
    ) {
      return;
    }

    const nombreLimpio = nombre.trim();
    const telefonoLimpio = telefonoNormalizado.whatsapp;
    const correoLimpio = correo.trim();
    const nacimiento = fechaNacimiento || null;

    if (!nombreLimpio) {
      setMensaje(19);
      return;
    }

    if (nombreLimpio.length > 150) {
      setMensaje(20);
      return;
    }

    if (!telefonoLimpio) {
      setMensaje(24);
      return;
    }

    if (
      correoLimpio &&
      (
        correoLimpio.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)
      )
    ) {
      setMensaje(22);
      return;
    }

    bloqueo.current = true;
    setGuardando(true);
    setMensaje(null);

    let consultaAtomicaEnviada = false;

    try {
      const supabase = createClient();

      const {
        data: { user },
        error
      } = await supabase.auth.getUser();

      if (error || !user) {
        setMensaje(16);
        return;
      }

      const {
        data: membresias,
        error: errorMembresias
      } = await supabase
        .from("business_members")
        .select("business_id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .in("role", ["owner", "admin"]);

      const ids = [
        ...new Set(
          (membresias ?? []).map(m => m.business_id)
        )
      ];

      if (errorMembresias || ids.length !== 1) {
        setMensaje(17);
        return;
      }

      const {
        data: negocio,
        error: errorNegocio
      } = await supabase
        .from("businesses")
        .select("id,time_zone")
        .eq("id", ids[0])
        .eq("active", true)
        .maybeSingle();

      if (errorNegocio || !negocio) {
        setMensaje(17);
        return;
      }

      setZonaHoraria(negocio.time_zone ?? null);

      if (nacimiento) {
        if (
          !fechaNacimientoValida(
            nacimiento,
            fechaLocalNegocio(negocio.time_zone ?? null)
          )
        ) {
          setMensaje(29);
          return;
        }

        consultaAtomicaEnviada = true;

        const {
          data,
          error: errorRegistro
        } = await supabase.rpc(
          "fp_birthday_registrar_cliente",
          {
            p_business_id: negocio.id,
            p_expected_user_id: user.id,
            p_full_name: nombreLimpio,
            p_phone: telefonoLimpio,
            p_email: correoLimpio || null,
            p_birth_date: nacimiento
          }
        );

        if (errorRegistro) {
          const rechazados = [
            "23505",
            "23514",
            "23502",
            "23503",
            "42501",
            "22023",
            "22P02",
            "P0001",
            "40001",
            "40P01"
          ];

          if (rechazados.includes(errorRegistro.code)) {
            setMensaje(
              errorRegistro.code === "22023" ? 29 : 15
            );
            return;
          }

          setRegistroIncierto(true);
          setMensaje(30);
          return;
        }

        if (
          typeof data !== "object" ||
          data === null ||
          Array.isArray(data) ||
          data.success !== true ||
          typeof data.customer_id !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.customer_id) ||
          data.birth_date !== nacimiento
        ) {
          setRegistroIncierto(true);
          setMensaje(30);
          return;
        }
      } else {
        const {
          error: errorRegistro
        } = await supabase
          .from("customers")
          .insert({
            business_id: negocio.id,
            full_name: nombreLimpio,
            phone: telefonoLimpio,
            email: correoLimpio || null
          });

        if (errorRegistro) {
          setMensaje(15);
          return;
        }
      }

      setClienteRegistrado(nombreLimpio);
      setNombre("");
      setTelefono("");
      setPais(paisNegocio);
      setCorreo("");
      setFechaNacimiento("");
      setMensaje(14);
    } catch {
      if (consultaAtomicaEnviada) {
        setRegistroIncierto(true);
        setMensaje(30);
      } else {
        setMensaje(15);
      }
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <main className="registro">
      <h1>{t[1]}</h1>
      <p className="muted">{t[2]}</p>

      <nav>
        <Link href="/panel/clientes">{t[0]}</Link>
        <span aria-current="page">{t[1]}</span>
      </nav>

      <section>
        <h2>
          <UserPlus size={22} />
          {t[3]}
        </h2>

        {mensaje === 14 && (
          <div
            className="confirmacion"
            ref={confirmacion}
            tabIndex={-1}
          >
            <div
              role="status"
              className="confirmacion-texto"
            >
              <CheckCircle size={28} aria-hidden="true" />

              <div>
                <strong>{t[14]}</strong>
                <p>{clienteRegistrado}</p>
              </div>
            </div>

            <Link
              className="ver-clientes"
              href="/panel/clientes"
            >
              {t[18]}
            </Link>
          </div>
        )}

        <form
          onSubmit={e => {
            e.preventDefault();
            void guardar();
          }}
        >
          <label>
            {t[4]} *

            <input
              required
              maxLength={150}
              value={nombre}
              onChange={e => {
                setNombre(e.target.value);
                setMensaje(null);
              }}
              placeholder={t[5]}
              disabled={edicionBloqueada}
              autoComplete="off"
              aria-invalid={!nombreValido && mensaje !== 14}
              aria-describedby="nombre-ayuda"
            />

            <span
              id="nombre-ayuda"
              className={nombreValido ? "exito" : "error"}
            >
              {mensaje === 14
                ? ""
                : t[nombreValido ? 27 : 23]}
            </span>
          </label>

          <div className="campo-telefono">
            <label htmlFor="pais-telefono">
              {etiquetasPais[idioma] ?? etiquetasPais.ES}
            </label>

            <select
              id="pais-telefono"
              value={pais}
              disabled={edicionBloqueada || !negocioListo}
              onChange={e => {
                setPais(e.target.value);
                setMensaje(null);
              }}
            >
              <option value="">—</option>

              {paises.map(p => (
                <option key={p.pais} value={p.pais}>
                  {nombresPais.of(p.pais) ?? p.pais}
                  {" "}({p.prefijo})
                </option>
              ))}
            </select>

            <label>
              {t[6]} *

              <input
                required
                type="tel"
                maxLength={40}
                value={telefono}
                onChange={e => {
                  const valor = e.target.value;

                  setTelefono(valor);
                  setMensaje(null);

                  if (/^\s*(?:\+|00)/.test(valor)) {
                    const detectado =
                      normalizarTelefono(valor);

                    if (detectado.valido && detectado.pais) {
                      setPais(detectado.pais);
                    }
                  }
                }}
                placeholder={
                  pais
                    ? `${paises.find(p => p.pais === pais)?.prefijo ?? ""} …`
                    : t[7]
                }
                disabled={edicionBloqueada || !negocioListo}
                autoComplete="off"
                aria-invalid={
                  !telefonoValido && mensaje !== 14
                }
                aria-describedby="telefono-ayuda"
              />

              <span
                id="telefono-ayuda"
                className={telefonoValido ? "exito" : "error"}
              >
                {mensaje === 14
                  ? ""
                  : telefonoValido
                    ? `${t[28]} · ${telefonoNormalizado.internacional}`
                    : t[telefono.trim() ? 24 : 23]}
              </span>
            </label>

            {errorCarga !== null && (
              <p role="alert" className="error">
                {t[errorCarga]}
              </p>
            )}
          </div>

          <label>
            {t[8]}

            <input
              type="email"
              maxLength={254}
              value={correo}
              onChange={e => {
                setCorreo(e.target.value);
                setMensaje(null);
              }}
              placeholder={t[9]}
              disabled={edicionBloqueada}
              autoComplete="off"
              aria-invalid={!correoValido}
              aria-describedby="correo-ayuda"
            />

            <span id="correo-ayuda" className="error">
              {!correoValido ? t[25] : ""}
            </span>
          </label>

          <div className="campo-nacimiento">
            <label htmlFor="fecha-nacimiento">
              {tc.fecha}
            </label>

            <input
              id="fecha-nacimiento"
              type="date"
              min={FECHA_MINIMA}
              max={fechaMaxima ?? undefined}
              value={fechaNacimiento}
              onChange={e => {
                setFechaNacimiento(e.target.value);
                setMensaje(null);
              }}
              disabled={
                edicionBloqueada ||
                !negocioListo ||
                !fechaMaxima
              }
              autoComplete="off"
              aria-invalid={!fechaValida}
              aria-describedby="nacimiento-formato nacimiento-ayuda nacimiento-condiciones nacimiento-validacion"
            />

            <div className="fila-fecha">
              <span
                id="nacimiento-formato"
                className="muted formato-fecha"
              >
                {tc.formato}
              </span>

              {fechaNacimiento && (
                <button
                  type="button"
                  className="quitar-fecha"
                  disabled={edicionBloqueada}
                  onClick={() => {
                    setFechaNacimiento("");
                    setMensaje(null);
                  }}
                >
                  {tc.quitar}
                </button>
              )}
            </div>

            <div className="ayuda-nacimiento">
              <Gift size={18} aria-hidden="true" />

              <div>
                <p id="nacimiento-ayuda">
                  {tc.ayuda}
                </p>

                <p
                  id="nacimiento-condiciones"
                  className="condiciones-nacimiento"
                >
                  {tc.condiciones}
                </p>
              </div>
            </div>

            <div
              id="nacimiento-validacion"
              aria-live="polite"
              className="validacion-nacimiento"
            >
              {!fechaValida ? (
                <span className="error">
                  {tc.invalida}
                </span>
              ) : negocioListo && !fechaMaxima ? (
                <span className="muted">
                  {tc.zona}
                </span>
              ) : null}
            </div>
          </div>

          <p className="muted">{t[10]}</p>

          <button
            type="submit"
            disabled={
              edicionBloqueada || !formularioValido
            }
          >
            <Save size={18} />
            {t[guardando ? 12 : 11]}
          </button>

          {!formularioValido &&
            mensaje !== 14 &&
            !registroIncierto && (
              <p className="muted ayuda">
                {t[26]}
              </p>
            )}

          <Link
            className="cancelar"
            href="/panel/clientes"
            aria-disabled={guardando}
            onClick={e => {
              if (guardando) e.preventDefault();
            }}
          >
            {registroIncierto ? t[18] : t[13]}
          </Link>
        </form>

        {mensaje !== null && mensaje !== 14 && (
          <p role="alert" className="error">
            {mensaje === 29
              ? tc.invalida
              : mensaje === 30
                ? tc.incierto
                : t[mensaje]}
          </p>
        )}
      </section>

      <style jsx>{`
        .registro {
          max-width: 1100px;
          margin: auto;
          padding: 16px;
          color: var(--fp-text);
          box-sizing: border-box;
        }

        h1 {
          margin: 0 0 8px;
          font-size: 28px;
        }

        .muted {
          color: var(--fp-muted);
          font-size: 14px;
        }

        nav {
          display: flex;
          gap: 8px;
          margin: 12px 0 16px;
        }

        nav :global(a),
        nav span,
        .registro :global(.cancelar) {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 1;
          min-height: 44px;
          padding: 8px;
          border: 1px solid var(--fp-border);
          border-radius: 8px;
          background: var(--fp-surface);
          color: var(--fp-text);
          text-decoration: none;
          box-sizing: border-box;
          text-align: center;
          font-size: 14px;
        }

        nav span {
          background: #2563eb;
          color: white;
        }

        section {
          max-width: 600px;
          margin: auto;
          background: var(--fp-surface);
          border: 1px solid var(--fp-border);
          border-radius: 14px;
          padding: 16px;
          box-sizing: border-box;
        }

        h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 18px;
          margin: 0 0 16px;
        }

        h2 :global(svg) {
          color: #14b8a6;
        }

        form {
          display: grid;
          gap: 14px;
        }

        label {
          display: grid;
          gap: 8px;
          font-size: 14px;
        }

        .campo-telefono {
          display: grid;
          gap: 8px;
        }

        input,
        select {
          width: 100%;
          box-sizing: border-box;
          min-height: 44px;
          padding: 12px;
          border: 1px solid var(--fp-border);
          border-radius: 8px;
          background: var(--fp-field);
          color: var(--fp-text);
          font: inherit;
        }

        input::placeholder {
          color: var(--fp-muted);
        }

        button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 44px;
          border: 0;
          border-radius: 8px;
          background: #14b8a6;
          color: #111827;
          font: inherit;
          font-weight: 600;
          cursor: pointer;
        }

        button:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }

        label span {
          font-size: 12px;
        }

        label span:empty {
          display: none;
        }

        .confirmacion {
          border: 1px solid #16a34a;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 18px;
          background: var(--fp-surface-alt);
          color: light-dark(#047857, #5eead4);
        }

        .confirmacion-texto {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          overflow-wrap: anywhere;
        }

        .confirmacion-texto :global(svg) {
          flex-shrink: 0;
        }

        .confirmacion-texto p {
          margin: 6px 0 12px;
          color: var(--fp-text);
        }

        .confirmacion :global(.ver-clientes) {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 8px;
          border-radius: 8px;
          background: #14b8a6;
          color: #111827;
          text-decoration: none;
          font-weight: 600;
          box-sizing: border-box;
        }

        .ayuda {
          text-align: center;
          margin: 0;
        }

        .exito {
          color: light-dark(#047857, #5eead4);
        }

        .error {
          color: light-dark(#b91c1c, #fca5a5);
        }

        .campo-nacimiento {
          display: grid;
          gap: 8px;
          min-width: 0;
        }

        .campo-nacimiento input[type="date"] {
          min-width: 0;
          max-width: 100%;
        }

        .fila-fecha {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }

        .formato-fecha {
          font-size: 12px;
        }

        .quitar-fecha {
          min-height: 36px;
          padding: 6px 10px;
          background: transparent;
          color: var(--fp-text);
          border: 1px solid var(--fp-border);
          font-size: 12px;
          font-weight: 500;
        }

        .quitar-fecha:hover:not(:disabled) {
          background: var(--fp-surface-alt);
          color: var(--fp-text);
        }

        .quitar-fecha:disabled {
          background: transparent;
          color: var(--fp-muted);
        }

        .ayuda-nacimiento {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px;
          border: 1px solid var(--fp-border);
          border-radius: 8px;
          background: var(--fp-surface-alt);
        }

        .ayuda-nacimiento :global(svg) {
          color: #f5b942;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .ayuda-nacimiento p {
          margin: 0;
          font-size: 13px;
          line-height: 1.5;
          color: var(--fp-muted);
        }

        .ayuda-nacimiento .condiciones-nacimiento {
          font-size: 11px;
          margin-top: 6px;
        }

        .validacion-nacimiento {
          font-size: 12px;
        }

        .validacion-nacimiento:empty {
          display: none;
        }
      `}</style>
    </main>
  );
}
