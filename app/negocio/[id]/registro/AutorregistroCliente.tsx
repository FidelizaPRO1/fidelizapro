
"use client";

// FidelizaPRO | CLI-02.2.3.2
// app/negocio/[id]/registro/AutorregistroCliente.tsx
// Registro publico con preferencias explicitas de comunicacion.

import {
  useState,
  useRef,
  useEffect,
  useMemo,
  type FormEvent,
  type CSSProperties
} from "react";

import {
  Gift,
  Store,
  ShieldCheck,
  CheckCircle2,
  Sun,
  Moon,
  UserRound,
  LoaderCircle,
  CalendarDays
} from "lucide-react";

import {
  normalizarTelefono,
  obtenerPaisTelefono,
  obtenerPaisesTelefono
} from "@/lib/telefonia";

type Idioma = "ES" | "EN" | "PT" | "FR" | "IT";

export type AutorregistroProps = {
  businessId: string;
  nombre: string;
  logo?: string | null;
  banner?: string | null;
  principal?: string | null;
  pais?: string | null;
  fechaLocal: string;
  referral?: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PHONE = /^\+[1-9][0-9]{6,14}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVISO = "fp-client-registration-v1";
const paises = obtenerPaisesTelefono();

const locales = {
  ES: "es",
  EN: "en",
  PT: "pt",
  FR: "fr",
  IT: "it"
} as const;

const dateHints = {
  ES: "DD / MM / AAAA",
  EN: "MM / DD / YYYY",
  PT: "DD / MM / AAAA",
  FR: "JJ / MM / AAAA",
  IT: "GG / MM / AAAA"
} as const;

const textos = {
  ES: [
    "Únete y disfruta tus beneficios",
    "Solicita tu tarjeta digital y accede a los beneficios del negocio.",
    "Nombres y apellidos",
    "País e indicativo",
    "Celular",
    "Escribe solo tu número, sin el indicativo.",
    "Correo electrónico",
    "Opcional",
    "¡Tu cumpleaños merece algo especial!",
    "Fecha de nacimiento",
    "Registra tu cumpleaños para disfrutar de las sorpresas, descuentos y beneficios especiales que el negocio pueda ofrecerte durante tu mes de cumpleaños.",
    "Este dato es voluntario. Si decides no registrarlo, podrás continuar normalmente, pero podrías perderte los beneficios especiales de cumpleaños.",
    "Los beneficios están sujetos a las condiciones del negocio y pueden requerir una compra.",
    "Autorizo al negocio a tratar estos datos para gestionar mi solicitud, mi tarjeta y los beneficios de fidelización. Si proporciono mi fecha de nacimiento, podrá utilizarse para gestionar felicitaciones y beneficios de cumpleaños.",
    "Solicitar mi tarjeta",
    "Enviando…",
    "¿Ya tienes tu tarjeta?",
    "Ingresar a mi tarjeta",
    "Solicitud recibida",
    "El negocio verificará tu solicitud. Podrá enviarte un enlace privado para activar tu tarjeta. Si ya estás registrado, solicita ayuda al negocio sin crear otra ficha.",
    "Ir al acceso de mi tarjeta",
    "Revisa el nombre, celular, correo y fecha. Acepta el tratamiento de datos para continuar.",
    "No pudimos enviar la solicitud. Intenta nuevamente.",
    "Has realizado varios intentos. Vuelve a intentarlo más tarde.",
    "El registro no está disponible por ahora.",
    "Selecciona tu país",
    "Idioma",
    "Cambiar tema",
    "El número internacional es",
    "Quitar fecha",
    "Datos de registro"
  ],

  EN: [
    "Join and enjoy your benefits",
    "Request your digital loyalty card and access the business's benefits.",
    "Full name",
    "Country and calling code",
    "Mobile number",
    "Enter only your number, without the country code.",
    "Email",
    "Optional",
    "Your birthday deserves something special!",
    "Date of birth",
    "Register your birthday to enjoy surprises, discounts and special benefits the business may offer during your birthday month.",
    "This information is optional. You can continue without it, but you might miss out on special birthday benefits.",
    "Benefits are subject to the business's conditions and may require a purchase.",
    "I authorize the business to process these details to manage my request, card and loyalty benefits. If I provide my birth date, it may be used to manage birthday greetings and benefits.",
    "Request my card",
    "Sending…",
    "Already have your card?",
    "Access my card",
    "Request received",
    "The business will verify your request. It may send you a private link to activate your card. If you are already registered, contact the business rather than creating another record.",
    "Go to my card access",
    "Check your name, mobile, email and date. Accept data processing to continue.",
    "We couldn't send your request. Please try again.",
    "Too many attempts. Try again later.",
    "Registration is currently unavailable.",
    "Select your country",
    "Language",
    "Change theme",
    "International number",
    "Clear date",
    "Registration details"
  ],

  PT: [
    "Participe e aproveite seus benefícios",
    "Solicite seu cartão digital e acesse os benefícios do estabelecimento.",
    "Nome completo",
    "País e código",
    "Celular",
    "Digite apenas seu número, sem o código do país.",
    "E-mail",
    "Opcional",
    "Seu aniversário merece algo especial!",
    "Data de nascimento",
    "Cadastre seu aniversário para aproveitar as surpresas, descontos e benefícios especiais que o estabelecimento possa oferecer durante o mês do seu aniversário.",
    "Este dado é voluntário. Você pode continuar sem preenchê-lo, mas poderá perder benefícios especiais de aniversário.",
    "Os benefícios dependem das condições do estabelecimento e podem exigir uma compra.",
    "Autorizo o estabelecimento a tratar estes dados para gerenciar minha solicitação, meu cartão e os benefícios de fidelidade. Se informar minha data de nascimento, ela poderá ser usada para gerenciar felicitações e benefícios de aniversário.",
    "Solicitar meu cartão",
    "Enviando…",
    "Já tem seu cartão?",
    "Acessar meu cartão",
    "Solicitação recebida",
    "O estabelecimento verificará sua solicitação. Poderá enviar um link privado para ativar seu cartão. Se já estiver cadastrado, peça ajuda ao estabelecimento sem criar outro cadastro.",
    "Ir para o acesso ao meu cartão",
    "Confira nome, celular, e-mail e data. Aceite o tratamento de dados para continuar.",
    "Não foi possível enviar. Tente novamente.",
    "Muitas tentativas. Tente mais tarde.",
    "Cadastro indisponível no momento.",
    "Selecione seu país",
    "Idioma",
    "Alterar tema",
    "Número internacional",
    "Limpar data",
    "Dados de cadastro"
  ],

  FR: [
    "Rejoignez-nous et profitez de vos avantages",
    "Demandez votre carte de fidélité numérique et profitez des avantages du commerce.",
    "Nom complet",
    "Pays et indicatif",
    "Téléphone portable",
    "Saisissez uniquement votre numéro, sans indicatif.",
    "E-mail",
    "Facultatif",
    "Votre anniversaire mérite une attention spéciale !",
    "Date de naissance",
    "Indiquez votre anniversaire pour profiter des surprises, réductions et avantages que le commerce pourra proposer durant votre mois d’anniversaire.",
    "Cette information est facultative. Vous pouvez continuer sans la renseigner, mais vous pourriez manquer des avantages d’anniversaire.",
    "Les avantages sont soumis aux conditions du commerce et peuvent nécessiter un achat.",
    "J’autorise le commerce à traiter ces données pour gérer ma demande, ma carte et mes avantages de fidélité. Si je fournis ma date de naissance, elle pourra servir à gérer les vœux et avantages d’anniversaire.",
    "Demander ma carte",
    "Envoi…",
    "Vous avez déjà votre carte ?",
    "Accéder à ma carte",
    "Demande reçue",
    "Le commerce vérifiera votre demande. Il pourra vous envoyer un lien privé pour activer votre carte. Si vous êtes déjà inscrit, contactez le commerce sans créer un autre dossier.",
    "Accéder à ma carte",
    "Vérifiez le nom, le téléphone, l’e-mail et la date. Acceptez le traitement des données pour continuer.",
    "Impossible d’envoyer la demande. Réessayez.",
    "Trop de tentatives. Réessayez plus tard.",
    "L’inscription est actuellement indisponible.",
    "Sélectionnez votre pays",
    "Langue",
    "Changer le thème",
    "Numéro international",
    "Effacer la date",
    "Informations d’inscription"
  ],

  IT: [
    "Iscriviti e approfitta dei vantaggi",
    "Richiedi la tua carta fedeltà digitale e accedi ai vantaggi dell'attività.",
    "Nome e cognome",
    "Paese e prefisso",
    "Cellulare",
    "Inserisci solo il numero, senza prefisso.",
    "E-mail",
    "Facoltativo",
    "Il tuo compleanno merita qualcosa di speciale!",
    "Data di nascita",
    "Registra il tuo compleanno per usufruire di sorprese, sconti e vantaggi speciali che l'attività potrà offrirti nel mese del tuo compleanno.",
    "Questo dato è facoltativo. Puoi continuare senza inserirlo, ma potresti perdere i vantaggi speciali del compleanno.",
    "I vantaggi sono soggetti alle condizioni dell'attività e possono richiedere un acquisto.",
    "Autorizzo l'attività a trattare questi dati per gestire la mia richiesta, la carta e i vantaggi fedeltà. Se fornisco la data di nascita, potrà essere utilizzata per gestire auguri e vantaggi di compleanno.",
    "Richiedi la mia carta",
    "Invio…",
    "Hai già la tua carta?",
    "Accedi alla mia carta",
    "Richiesta ricevuta",
    "L'attività verificherà la richiesta. Potrà inviarti un link privato per attivare la carta. Se sei già registrato, contatta l'attività senza creare un'altra scheda.",
    "Vai all’accesso alla mia carta",
    "Controlla nome, cellulare, e-mail e data. Accetta il trattamento dei dati per continuare.",
    "Impossibile inviare la richiesta. Riprova.",
    "Troppi tentativi. Riprova più tardi.",
    "Registrazione non disponibile al momento.",
    "Seleziona il tuo paese",
    "Lingua",
    "Cambia tema",
    "Numero internazionale",
    "Cancella data",
    "Dati di registrazione"
  ]
} as const;

const canales = [
  "ambos",
  "whatsapp",
  "llamadas",
  "ninguno"
] as const;

type Preferencia = (typeof canales)[number];

const contacto = {
  ES: [
    "Mantente al día con tus beneficios",
    "Elige cómo deseas recibir información sobre promociones, descuentos, novedades y beneficios de",
    "WhatsApp y llamadas",
    "Solo WhatsApp",
    "Solo llamadas",
    "No deseo recibir comunicaciones comerciales",
    "Tu elección no afecta el acceso a tu tarjeta ni a tus beneficios."
  ],
  EN: [
    "Stay up to date with your benefits",
    "Choose how to receive news, offers, discounts and benefits from",
    "WhatsApp and calls",
    "WhatsApp only",
    "Calls only",
    "I do not wish to receive marketing communications",
    "Your choice does not affect access to your card or benefits."
  ],
  PT: [
    "Fique por dentro dos seus benefícios",
    "Escolha como receber novidades, promoções, descontos e benefícios de",
    "WhatsApp e chamadas",
    "Somente WhatsApp",
    "Somente chamadas",
    "Não desejo receber comunicações comerciais",
    "Sua escolha não afeta o acesso ao cartão nem aos benefícios."
  ],
  FR: [
    "Restez informé de vos avantages",
    "Choisissez comment recevoir les actualités, offres, réductions et avantages de",
    "WhatsApp et appels",
    "WhatsApp uniquement",
    "Appels uniquement",
    "Je ne souhaite pas recevoir de communications commerciales",
    "Votre choix ne modifie pas l’accès à votre carte ni à vos avantages."
  ],
  IT: [
    "Rimani aggiornato sui tuoi vantaggi",
    "Scegli come ricevere notizie, offerte, sconti e vantaggi da",
    "WhatsApp e chiamate",
    "Solo WhatsApp",
    "Solo chiamate",
    "Non desidero ricevere comunicazioni commerciali",
    "La tua scelta non influisce sull’accesso alla carta o ai vantaggi."
  ]
} as const;

function fechaValida(v: string, max: string) {
  if (!v) return true;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    v < "1900-01-01" ||
    v > max
  ) return false;

  const [y, m, d] = v.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));

  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

function imagen(v?: string | null) {
  try {
    const u = new URL(v || "");
    return u.protocol === "https:" &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}

function contraste(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045
      ? v / 12.92
      : ((v + .055) / 1.055) ** 2.4
    );

  return .2126 * r + .7152 * g + .0722 * b > .179
    ? "#111827"
    : "#FFFFFF";
}

export default function AutorregistroCliente(
  p: AutorregistroProps
) {
  const [idioma, setIdioma] = useState<Idioma>("ES");
  const [oscuro, setOscuro] = useState(true);

  const [nombre, setNombre] = useState("");
  const [pais, setPais] = useState(
    () => obtenerPaisTelefono(p.pais) ?? ""
  );

  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [fecha, setFecha] = useState("");

  const [preferencia, setPreferencia] =
    useState<Preferencia | null>(null);

  const [acepta, setAcepta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [recibida, setRecibida] = useState(false);

  const [error, setError] =
    useState<21 | 22 | 23 | 24 | null>(null);

  const [logoFallido, setLogoFallido] = useState(false);
  const [bannerFallido, setBannerFallido] = useState(false);

  const ocupadoRef = useRef(false);
  const control = useRef<AbortController | null>(null);
  const estadoRef = useRef<HTMLDivElement>(null);

  const t = textos[idioma];
  const ct = contacto[idioma];

  const acceso =
    "/negocio/" +
    encodeURIComponent(p.businessId) +
    "/cliente";

  const acento = /^#[0-9a-f]{6}$/i.test(p.principal || "")
    ? p.principal!
    : "#14B8A6";

  const estilo = {
    "--ar-accent": acento,
    "--ar-ink": contraste(acento)
  } as CSSProperties;

  const nombresPais = useMemo(
    () => new Intl.DisplayNames(
      [locales[idioma]],
      { type: "region", fallback: "code" }
    ),
    [idioma]
  );

  const opciones = useMemo(
    () => [...paises].sort(
      (a, b) =>
        (nombresPais.of(a.pais) ?? a.pais)
        .localeCompare(
          nombresPais.of(b.pais) ?? b.pais,
          locales[idioma]
        )
    ),
    [nombresPais, idioma]
  );

  const prefijo =
    paises.find(x => x.pais === pais)?.prefijo;

  const normalizado =
    normalizarTelefono(telefono, pais || null);

  const internacional =
    normalizado.valido &&
    normalizado.pais === pais &&
    typeof normalizado.internacional === "string" &&
    PHONE.test(normalizado.internacional)
      ? normalizado.internacional
      : null;

  const max = p.fechaLocal;
  const logo = imagen(p.logo);
  const banner = imagen(p.banner);

  useEffect(
    () => () => control.current?.abort(),
    []
  );

  useEffect(() => {
    if (recibida || error !== null) {
      estadoRef.current?.focus();
    }
  }, [recibida, error]);

  function ajustarTelefono(valor: string) {
    setError(null);

    if (/^\s*(?:\+|00)/.test(valor)) {
      const n = normalizarTelefono(valor);

      if (n.valido && n.pais && n.nacional) {
        setPais(n.pais);
        setTelefono(n.nacional);
        return;
      }
    }

    setTelefono(valor);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (ocupadoRef.current || recibida) return;

    const n = nombre.trim();
    const mail = correo.trim();

    if (
      !UUID.test(p.businessId) ||
      !n ||
      n.length > 150 ||
      /[\u0000-\u001f\u007f]/.test(n) ||
      !internacional ||
      !pais ||
      (mail && (mail.length > 254 || !EMAIL.test(mail))) ||
      !fechaValida(fecha, max) ||
      !acepta ||
      !preferencia
    ) {
      setError(21);
      return;
    }

    ocupadoRef.current = true;
    setOcupado(true);
    setError(null);

    const c = new AbortController();
    control.current = c;

    const timer = window.setTimeout(
      () => c.abort(),
      20000
    );

    try {
      const referral =
        p.referral && UUID.test(p.referral)
          ? p.referral
          : null;

      const res = await fetch(
        "/api/cliente/autorregistro/" +
          encodeURIComponent(p.businessId),
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            nombre: n,
            telefono: internacional,
            correo: mail || null,
            birth_date: fecha || null,
            acepta: true,
            preferencia_contacto: preferencia,
            aviso_version: AVISO,
            referral
          }),
          signal: c.signal
        }
      );

      const data = await res.json().catch(() => null);

      if (
        res.status === 202 &&
        data?.ok === true &&
        data?.estado === "recibida"
      ) {
        setNombre("");
        setTelefono("");
        setCorreo("");
        setFecha("");
        setAcepta(false);
        setPreferencia(null);
        setRecibida(true);
      } else if (res.status === 429) {
        setError(23);
      } else if (res.status === 409) {
        setError(24);
      } else if (res.status === 400) {
        setError(21);
      } else {
        setError(22);
      }
    } catch {
      setError(22);
    } finally {
      window.clearTimeout(timer);
      control.current = null;
      ocupadoRef.current = false;
      setOcupado(false);
    }
  }

  return (
    <main
      className="fp-ar"
      data-theme={oscuro ? "dark" : "light"}
      style={estilo}
      lang={locales[idioma]}
    >
      <section className="ar-shell">

        <header className="ar-header">
          <strong>FidelizaPRO</strong>

          <div className="ar-actions">
            <select
              aria-label={t[26]}
              value={idioma}
              onChange={e =>
                setIdioma(e.target.value as Idioma)
              }
            >
              {(Object.keys(textos) as Idioma[]).map(x =>
                <option key={x}>{x}</option>
              )}
            </select>

            <button
              className="ar-icon"
              type="button"
              onClick={() => setOscuro(v => !v)}
              aria-label={t[27]}
            >
              {oscuro
                ? <Sun size={21}/>
                : <Moon size={21}/>
              }
            </button>
          </div>
        </header>

        <div className="ar-brand">
          {banner && !bannerFallido && (
            <img
              className="ar-banner"
              src={banner}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBannerFallido(true)}
            />
          )}

          <div
            className="ar-logo"
            data-banner={!!banner && !bannerFallido}
          >
            {logo && !logoFallido ? (
              <img
                src={logo}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setLogoFallido(true)}
              />
            ) : (
              <Store size={35} aria-hidden="true"/>
            )}
          </div>

          <h1>{p.nombre}</h1>
        </div>

        {recibida ? (
          <div
            className="ar-success"
            tabIndex={-1}
            ref={estadoRef}
            role="status"
          >
            <CheckCircle2 size={54} aria-hidden="true"/>
            <h2>{t[18]}</h2>
            <p>{t[19]}</p>

            <a className="ar-primary" href={acceso}>
              {t[20]}
            </a>
          </div>
        ) : (
          <>

            <h2 className="ar-title">
              <UserRound size={23} aria-hidden="true"/>
              {t[0]}
            </h2>

            <p className="ar-intro">{t[1]}</p>

            <form
              onSubmit={enviar}
              aria-label={t[30]}
              className="ar-form"
            >

              <label>
                {t[2]}

                <input
                  autoComplete="name"
                  type="text"
                  maxLength={150}
                  required
                  disabled={ocupado}
                  value={nombre}
                  onChange={e => {
                    setNombre(e.target.value);
                    setError(null);
                  }}
                />
              </label>

              <div className="ar-phone">

                <label>
                  {t[3]}

                  <select
                    required
                    value={pais}
                    disabled={ocupado}
                    onChange={e => {
                      setPais(e.target.value);
                      setTelefono("");
                      setError(null);
                    }}
                  >
                    <option value="">{t[25]}</option>

                    {opciones.map(x => (
                      <option value={x.pais} key={x.pais}>
                        {nombresPais.of(x.pais) ?? x.pais}
                        {" "}({x.prefijo})
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  {t[4]}

                  <div className="ar-tel">
                    <span aria-hidden="true">
                      {prefijo || "+"}
                    </span>

                    <input
                      autoComplete="tel-national"
                      type="tel"
                      inputMode="tel"
                      maxLength={40}
                      required
                      disabled={ocupado || !pais}
                      value={telefono}
                      onChange={e =>
                        ajustarTelefono(e.target.value)
                      }
                      aria-describedby="ar-phone-help"
                    />
                  </div>
                </label>

                <small id="ar-phone-help">
                  {internacional
                    ? t[28] + ": " + internacional
                    : t[5]
                  }
                </small>
              </div>

              <label>
                {t[6]} <small>({t[7]})</small>

                <input
                  autoComplete="email"
                  type="email"
                  maxLength={254}
                  disabled={ocupado}
                  value={correo}
                  onChange={e => {
                    setCorreo(e.target.value);
                    setError(null);
                  }}
                />
              </label>

              <section
                className="ar-birthday"
                aria-labelledby="ar-birthday-title"
              >

                <h3 id="ar-birthday-title">
                  <Gift size={25} aria-hidden="true"/>
                  {t[8]}
                </h3>

                <label>
                  {t[9]} <small>({t[7]})</small>

                  <span
                    className="ar-date"
                    data-empty={!fecha}
                  >
                    <input
                      type="date"
                      min="1900-01-01"
                      max={max}
                      autoComplete="bday"
                      value={fecha}
                      disabled={ocupado}
                      onChange={e => {
                        setFecha(e.target.value);
                        setError(null);
                      }}
                      aria-describedby="ar-birth-benefit ar-birth-optional"
                    />

                    {!fecha && (
                      <span
                        className="ar-date-hint"
                        aria-hidden="true"
                      >
                        {dateHints[idioma]}
                      </span>
                    )}

                    <span
                      className="ar-calendar"
                      aria-hidden="true"
                    >
                      <CalendarDays size={21}/>
                    </span>
                  </span>
                </label>

                {fecha && (
                  <button
                    type="button"
                    className="ar-clear"
                    disabled={ocupado}
                    onClick={() => {
                      setFecha("");
                      setError(null);
                    }}
                  >
                    {t[29]}
                  </button>
                )}

                <p id="ar-birth-benefit">
                  {t[10]}
                </p>

                <small id="ar-birth-optional">
                  {t[11]}
                </small>

                <small>{t[12]}</small>
              </section>

              <fieldset
                className="ar-contact"
                aria-describedby="ar-contact-intro ar-contact-help"
                disabled={ocupado}
              >
                <legend>{ct[0]}</legend>

                <p id="ar-contact-intro">
                  {ct[1]} {p.nombre}.
                </p>

                {canales.map((valor, i) => (
                  <label
                    key={valor}
                    className="ar-option"
                    data-selected={preferencia === valor}
                  >
                    <input
                      type="radio"
                      name="preferencia-contacto"
                      value={valor}
                      required
                      checked={preferencia === valor}
                      onChange={() => {
                        setPreferencia(valor);
                        setError(null);
                      }}
                    />

                    <span>{ct[i + 2]}</span>
                  </label>
                ))}

                <small id="ar-contact-help">
                  {ct[6]}
                </small>
              </fieldset>

              <label className="ar-consent">
                <input
                  type="checkbox"
                  required
                  checked={acepta}
                  disabled={ocupado}
                  onChange={e => {
                    setAcepta(e.target.checked);
                    setError(null);
                  }}
                />

                <span>
                  <ShieldCheck
                    size={17}
                    aria-hidden="true"
                  />
                  {" "}{t[13]}
                </span>
              </label>

              {error !== null && (
                <div
                  role="alert"
                  className="ar-error"
                  tabIndex={-1}
                  ref={estadoRef}
                >
                  {t[error]}
                </div>
              )}

              <button
                className="ar-primary"
                type="submit"
                disabled={ocupado || !acepta || !preferencia}
              >
                {ocupado && (
                  <LoaderCircle
                    className="ar-spin"
                    size={20}
                    aria-hidden="true"
                  />
                )}

                {ocupado ? t[15] : t[14]}
              </button>

            </form>

            <div className="ar-existing">
              <span>{t[16]}</span>
              <a href={acceso}>{t[17]}</a>
            </div>
          </>
        )}
      </section>

      <style>{css}</style>
    </main>
  );
}

const css = `
.fp-ar{
  --ar-bg:#111827;
  --ar-panel:#1b2535;
  --ar-field:#111827;
  --ar-text:#f8fafc;
  --ar-muted:#c3cddd;
  --ar-line:#64748b;
  --ar-error:#fecaca;
  --ar-error-bg:#7f1d1d;
  --ar-gift:#f5b942;
  min-height:100dvh;
  box-sizing:border-box;
  padding:24px 14px max(24px,env(safe-area-inset-bottom));
  background:var(--ar-bg);
  color:var(--ar-text);
  display:grid;
  place-items:start center;
  font-family:inherit;
}
.fp-ar[data-theme=light]{
  --ar-bg:#f1f5f9;
  --ar-panel:#fff;
  --ar-field:#f8fafc;
  --ar-text:#111827;
  --ar-muted:#475569;
  --ar-line:#94a3b8;
  --ar-error:#991b1b;
  --ar-error-bg:#fee2e2;
  --ar-gift:#805500;
}
.fp-ar *{
  box-sizing:border-box;
}
.fp-ar .ar-shell{
  display:grid;
  gap:16px;
  width:min(100%,510px);
  padding:22px;
  border:1px solid var(--ar-line);
  border-radius:22px;
  background:var(--ar-panel);
  box-shadow:0 14px 40px #0002;
  min-width:0;
}
.fp-ar .ar-header,
.fp-ar .ar-actions{
  display:flex;
  align-items:center;
  gap:9px;
}
.fp-ar .ar-header{
  justify-content:space-between;
}
.fp-ar .ar-header strong{
  color:#14b8a6;
  font-size:clamp(19px,5vw,25px);
  letter-spacing:-.6px;
}
.fp-ar[data-theme=light] .ar-header strong{
  color:#0f766e;
}
.fp-ar .ar-actions select,
.fp-ar .ar-icon{
  width:auto;
  padding:7px 9px;
  min-height:44px;
  border:1px solid var(--ar-line);
  border-radius:10px;
  background:var(--ar-field);
  color:var(--ar-text);
}
.fp-ar .ar-icon{
  min-width:44px;
  display:grid;
  place-items:center;
  cursor:pointer;
}
.fp-ar .ar-brand{
  text-align:center;
  overflow:hidden;
  display:grid;
  justify-items:center;
  gap:10px;
}
.fp-ar .ar-banner{
  width:100%;
  aspect-ratio:3/1;
  object-fit:cover;
  border-radius:14px;
}
.fp-ar .ar-logo{
  display:grid;
  place-items:center;
  overflow:hidden;
  background:var(--ar-field);
  border:2px solid var(--ar-accent);
  border-radius:50%;
  width:88px;
  height:88px;
  position:relative;
}
.fp-ar .ar-logo[data-banner=true]{
  margin-top:-35px;
  border-width:3px;
}
.fp-ar .ar-logo img{
  width:100%;
  height:100%;
  object-fit:cover;
}
.fp-ar h1,
.fp-ar h2,
.fp-ar h3,
.fp-ar p{
  margin:0;
  overflow-wrap:anywhere;
}
.fp-ar h1{
  font-size:clamp(23px,6vw,30px);
  line-height:1.2;
}
.fp-ar h2{
  font-size:21px;
}
.fp-ar .ar-title,
.fp-ar .ar-birthday h3{
  display:flex;
  align-items:center;
  gap:9px;
}
.fp-ar .ar-title svg,
.fp-ar .ar-birthday h3 svg{
  flex-shrink:0;
}
.fp-ar .ar-intro,
.fp-ar small{
  color:var(--ar-muted);
  line-height:1.5;
}
.fp-ar small{
  font-size:13px;
  font-weight:400;
}
.fp-ar .ar-form,
.fp-ar .ar-phone,
.fp-ar .ar-form label,
.fp-ar .ar-birthday{
  display:grid;
  gap:10px;
  min-width:0;
}
.fp-ar .ar-form{
  gap:17px;
}
.fp-ar .ar-form label{
  font-weight:600;
  display:block;
  line-height:1.4;
}
.fp-ar .ar-form label>input,
.fp-ar .ar-form label>select,
.fp-ar .ar-tel{
  margin-top:6px;
}
.fp-ar input:not([type=checkbox]):not([type=radio]),
.fp-ar select{
  width:100%;
  min-height:48px;
  min-width:0;
  border:1px solid var(--ar-line);
  border-radius:10px;
  padding:11px;
  background:var(--ar-field);
  color:var(--ar-text);
  font:inherit;
  font-size:16px;
}
.fp-ar[data-theme=dark] input[type=date],
.fp-ar[data-theme=dark] select{
  color-scheme:dark;
}
.fp-ar .ar-tel{
  display:flex;
  align-items:center;
  border:1px solid var(--ar-line);
  border-radius:10px;
  background:var(--ar-field);
  overflow:hidden;
}
.fp-ar .ar-tel span{
  padding:10px;
  border-right:1px solid var(--ar-line);
  color:var(--ar-muted);
  white-space:nowrap;
}
.fp-ar .ar-tel input{
  border:0;
  background:none;
  flex:1;
  border-radius:0;
}

/* Cumpleaños: campo compacto compatible con Safari */

.fp-ar .ar-birthday{
  border:1px solid var(--ar-gift);
  border-radius:15px;
  padding:14px;
  grid-template-columns:minmax(0,1fr);
  max-width:100%;
}
.fp-ar .ar-form .ar-date{
  position:relative;
  display:block;
  isolation:isolate;
  box-sizing:border-box;
  width:100%;
  max-width:260px;
  min-width:0;
  margin-top:6px;
}
.fp-ar .ar-date input[type=date]{
  position:relative;
  z-index:0;
  display:block;
  box-sizing:border-box;
  width:100%;
  max-width:100%;
  min-width:0;
  min-inline-size:0;
  min-height:48px;
  margin:0;
  padding:11px 48px 11px 11px;
  -webkit-appearance:none;
  appearance:none;
  text-align:left;
}
.fp-ar .ar-date input[type=date]::-webkit-date-and-time-value{
  min-width:0;
  text-align:left;
  min-height:1.3em;
}
.fp-ar .ar-date input[type=date]::-webkit-datetime-edit{
  min-width:0;
  padding:0;
}
.fp-ar .ar-date input[type=date]::-webkit-calendar-picker-indicator{
  position:absolute;
  top:0;
  right:0;
  width:44px;
  height:100%;
  margin:0;
  padding:0;
  opacity:0;
  cursor:pointer;
}
.fp-ar .ar-date[data-empty=true]:not(:focus-within) input[type=date],
.fp-ar .ar-date[data-empty=true]:not(:focus-within) input[type=date]::-webkit-datetime-edit{
  color:transparent;
  -webkit-text-fill-color:transparent;
}
.fp-ar .ar-date-hint{
  position:absolute;
  z-index:2;
  left:12px;
  right:46px;
  top:50%;
  transform:translateY(-50%);
  display:block;
  background:var(--ar-field);
  color:var(--ar-muted);
  font-size:14px;
  line-height:1.25;
  white-space:nowrap;
  pointer-events:none;
  overflow:hidden;
}
.fp-ar .ar-date:focus-within .ar-date-hint{
  visibility:hidden;
}
.fp-ar .ar-date .ar-calendar{
  position:absolute;
  right:2px;
  top:2px;
  bottom:2px;
  width:42px;
  z-index:2;
  display:flex;
  align-items:center;
  justify-content:center;
  background:var(--ar-field);
  color:var(--ar-text);
  border-radius:8px;
  pointer-events:none;
}
.fp-ar .ar-calendar svg{
  display:block;
  flex-shrink:0;
  color:inherit;
}
.fp-ar .ar-date input:disabled~.ar-calendar{
  opacity:.55;
}
.fp-ar .ar-birthday h3{
  color:var(--ar-gift);
  font-size:17px;
}
.fp-ar .ar-birthday p{
  font-size:14px;
  line-height:1.6;
}
.fp-ar .ar-birthday small{
  display:block;
}
.fp-ar .ar-clear{
  border:0;
  background:transparent;
  color:var(--ar-text);
  text-decoration:underline;
  justify-self:start;
  cursor:pointer;
}

/* Preferencias de comunicacion */

.fp-ar .ar-contact{
  display:grid;
  gap:10px;
  min-width:0;
  margin:0;
  padding:14px;
  border:1px solid var(--ar-line);
  border-radius:15px;
}
.fp-ar .ar-contact legend{
  padding:0 6px;
  font-weight:750;
  font-size:17px;
  color:var(--ar-text);
  max-width:100%;
  overflow-wrap:anywhere;
}
.fp-ar .ar-contact p{
  color:var(--ar-muted);
  font-size:14px;
  line-height:1.5;
}
.fp-ar .ar-form .ar-option{
  display:flex;
  align-items:center;
  gap:10px;
  padding:10px 12px;
  min-height:44px;
  border:1px solid var(--ar-line);
  border-radius:10px;
  background:var(--ar-field);
  cursor:pointer;
  font-size:14px;
  font-weight:500;
}
.fp-ar .ar-form .ar-option[data-selected=true]{
  border-color:#14b8a6;
  box-shadow:inset 0 0 0 1px #14b8a6;
}
.fp-ar .ar-form .ar-option input[type=radio]{
  width:20px;
  height:20px;
  flex-shrink:0;
  margin:0;
  accent-color:#0f766e;
}

/* Autorizacion y solicitud */

.fp-ar .ar-form .ar-consent{
  display:flex;
  align-items:flex-start;
  gap:10px;
  font-size:14px;
  line-height:1.55;
  font-weight:400;
}
.fp-ar .ar-consent input{
  width:20px;
  height:20px;
  flex-shrink:0;
  margin:3px 0 0;
  accent-color:#0f766e;
}
.fp-ar .ar-consent svg{
  vertical-align:middle;
}
.fp-ar .ar-primary{
  border:0;
  background:var(--ar-accent);
  color:var(--ar-ink);
  font:inherit;
  font-weight:750;
  display:flex;
  gap:8px;
  align-items:center;
  justify-content:center;
  width:100%;
  min-height:49px;
  padding:12px 14px;
  border-radius:12px;
  cursor:pointer;
  text-decoration:none;
  text-align:center;
}
.fp-ar button:disabled{
  opacity:.55;
  cursor:not-allowed;
}
.fp-ar .ar-existing{
  display:flex;
  gap:8px;
  flex-wrap:wrap;
  align-items:center;
  justify-content:center;
  text-align:center;
  font-size:14px;
}
.fp-ar .ar-existing a{
  color:var(--ar-text);
  font-weight:650;
  text-decoration:underline;
  text-underline-offset:3px;
}
.fp-ar .ar-error{
  border-radius:10px;
  background:var(--ar-error-bg);
  color:var(--ar-error);
  padding:12px;
  line-height:1.5;
}
.fp-ar .ar-success{
  display:grid;
  justify-items:center;
  text-align:center;
  gap:16px;
  line-height:1.5;
}
.fp-ar .ar-success>svg{
  color:#14b8a6;
}
.fp-ar :is(input,button,select,a):focus-visible{
  outline:2px solid #14b8a6;
  outline-offset:3px;
}
.fp-ar .ar-spin{
  animation:ar-spin 1s linear infinite;
}
@keyframes ar-spin{
  to{transform:rotate(360deg)}
}
@media(prefers-reduced-motion:reduce){
  .fp-ar .ar-spin{animation:none}
}
@media(max-width:360px){
  .fp-ar{padding:12px 8px}
  .fp-ar .ar-shell{padding:14px;gap:12px}
}
`;
