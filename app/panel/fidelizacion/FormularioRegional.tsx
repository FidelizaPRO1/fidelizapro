"use client";

import { useState, type CSSProperties } from "react";
import { useIdiomaPanel } from "../EstructuraPanel";
import { obtenerLocale } from "../IdiomasPanel";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Pais = {
  code: string;
  name: string;
  default_currency_code: string | null;
};

type Moneda = {
  code: string;
  name: string;
  decimal_places: number;
};

type ZonaHoraria = {
  country_code: string;
  time_zone: string;
  is_default: boolean;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  paisActual: string | null;
  monedaActual: string;
  zonaHorariaActual: string | null;
  paises: Pais[];
  monedas: Moneda[];
  zonasHorarias: ZonaHoraria[];
};

const traducciones: Record<string, readonly string[]> = {
  "Selecciona un país, una moneda y una zona horaria válidos.": [
    "Selecciona un país, una moneda y una zona horaria válidos.",
    "Select a valid country, currency and time zone.",
    "Selecione um país, uma moeda e um fuso horário válidos.",
    "Sélectionnez un pays, une devise et un fuseau horaire valides.",
    "Seleziona un paese, una valuta e un fuso orario validi."
  ],
  "Tu configuración regional ya está actualizada.": [
    "Tu configuración regional ya está actualizada.",
    "Your regional settings are already up to date.",
    "Sua configuração regional já está atualizada.",
    "Vos paramètres régionaux sont déjà à jour.",
    "Le impostazioni regionali sono già aggiornate."
  ],
  "Vas a cambiar la moneda de tu negocio. Este cambio no convierte los importes históricos y puede estar restringido por tus reglas existentes. ¿Deseas continuar?": [
    "Vas a cambiar la moneda de tu negocio. Este cambio no convierte los importes históricos y puede estar restringido por tus reglas existentes. ¿Deseas continuar?",
    "You are changing your business currency. Historical amounts will not be converted, and existing rules may restrict this change. Continue?",
    "Você vai alterar a moeda do negócio. Os valores históricos não serão convertidos e as regras existentes podem restringir a alteração. Deseja continuar?",
    "Vous allez changer la devise de votre entreprise. Les montants historiques ne seront pas convertis et les règles existantes peuvent limiter ce changement. Continuer ?",
    "Stai cambiando la valuta della tua attività. Gli importi storici non saranno convertiti e le regole esistenti potrebbero limitare la modifica. Continuare?"
  ],
  "Tu sesión cambió o ha expirado. Actualiza la página.": [
    "Tu sesión cambió o ha expirado. Actualiza la página.",
    "Your session changed or expired. Refresh the page.",
    "Sua sessão mudou ou expirou. Atualize a página.",
    "Votre session a changé ou expiré. Actualisez la page.",
    "La sessione è cambiata o scaduta. Aggiorna la pagina."
  ],
  "No tienes autorización para modificar este negocio.": [
    "No tienes autorización para modificar este negocio.",
    "You are not authorized to modify this business.",
    "Você não tem autorização para modificar este negócio.",
    "Vous n’êtes pas autorisé à modifier cette entreprise.",
    "Non sei autorizzato a modificare questa attività."
  ],
  "No se puede cambiar esta configuración porque existen reglas o registros vinculados.": [
    "No se puede cambiar esta configuración porque existen reglas o registros vinculados.",
    "These settings cannot be changed because linked rules or records exist.",
    "Não é possível alterar esta configuração porque existem regras ou registros vinculados.",
    "Ces paramètres ne peuvent pas être modifiés car des règles ou des enregistrements sont liés.",
    "Non è possibile modificare queste impostazioni perché esistono regole o registrazioni collegate."
  ],
  "No fue posible guardar la configuración. Revisa las condiciones de fidelización e inténtalo nuevamente.": [
    "No fue posible guardar la configuración. Revisa las condiciones de fidelización e inténtalo nuevamente.",
    "Could not save settings. Review the loyalty conditions and try again.",
    "Não foi possível salvar a configuração. Revise as condições de fidelização e tente novamente.",
    "Impossible d’enregistrer les paramètres. Vérifiez les conditions de fidélité et réessayez.",
    "Impossibile salvare le impostazioni. Verifica le condizioni di fidelizzazione e riprova."
  ],
  "No pudimos confirmar el resultado. Actualiza la página antes de volver a guardar.": [
    "No pudimos confirmar el resultado. Actualiza la página antes de volver a guardar.",
    "Could not confirm the result. Refresh the page before saving again.",
    "Não foi possível confirmar o resultado. Atualize a página antes de salvar novamente.",
    "Impossible de confirmer le résultat. Actualisez la page avant de réenregistrer.",
    "Impossibile confermare il risultato. Aggiorna la pagina prima di salvare di nuovo."
  ],
  "Configuración regional guardada correctamente.": [
    "Configuración regional guardada correctamente.",
    "Regional settings saved successfully.",
    "Configuração regional salva com sucesso.",
    "Paramètres régionaux enregistrés.",
    "Impostazioni regionali salvate correttamente."
  ],
  "No pudimos confirmar el guardado. Comprueba tu conexión y actualiza la página.": [
    "No pudimos confirmar el guardado. Comprueba tu conexión y actualiza la página.",
    "Could not confirm saving. Check your connection and refresh the page.",
    "Não foi possível confirmar o salvamento. Verifique sua conexão e atualize a página.",
    "Impossible de confirmer l’enregistrement. Vérifiez votre connexion et actualisez la page.",
    "Impossibile confermare il salvataggio. Controlla la connessione e aggiorna la pagina."
  ],
  "Configuración regional": [
    "Configuración regional",
    "Regional settings",
    "Configuração regional",
    "Paramètres régionaux",
    "Impostazioni regionali"
  ],
  "Personaliza el país, la moneda y la zona horaria de tu negocio.": [
    "Personaliza el país, la moneda y la zona horaria de tu negocio.",
    "Customize your business country, currency and time zone.",
    "Personalize o país, a moeda e o fuso horário do seu negócio.",
    "Personnalisez le pays, la devise et le fuseau horaire de votre entreprise.",
    "Personalizza il paese, la valuta e il fuso orario della tua attività."
  ],
  "País del negocio": [
    "País del negocio",
    "Business country",
    "País do negócio",
    "Pays de l’entreprise",
    "Paese dell’attività"
  ],
  "Buscar país": [
    "Buscar país",
    "Search country",
    "Buscar país",
    "Rechercher un pays",
    "Cerca paese"
  ],
  "Escribe el nombre de tu país...": [
    "Escribe el nombre de tu país...",
    "Enter your country name...",
    "Digite o nome do seu país...",
    "Saisissez le nom de votre pays...",
    "Inserisci il nome del tuo paese..."
  ],
  "Seleccionar país": [
    "Seleccionar país",
    "Select country",
    "Selecionar país",
    "Sélectionner un pays",
    "Seleziona paese"
  ],
  "Selecciona tu país": [
    "Selecciona tu país",
    "Choose your country",
    "Selecione seu país",
    "Choisissez votre pays",
    "Scegli il tuo paese"
  ],
  "Al seleccionar tu país, sugeriremos automáticamente la moneda y la zona horaria de tu negocio.": [
    "Al seleccionar tu país, sugeriremos automáticamente la moneda y la zona horaria de tu negocio.",
    "When you select your country, we automatically suggest your business currency and time zone.",
    "Ao selecionar seu país, sugerimos automaticamente a moeda e o fuso horário do negócio.",
    "Lorsque vous choisissez votre pays, nous suggérons automatiquement la devise et le fuseau horaire.",
    "Quando selezioni il paese, suggeriamo automaticamente la valuta e il fuso orario."
  ],
  "Moneda del negocio": [
    "Moneda del negocio",
    "Business currency",
    "Moeda do negócio",
    "Devise de l’entreprise",
    "Valuta dell’attività"
  ],
  "Selecciona una moneda": [
    "Selecciona una moneda",
    "Choose a currency",
    "Selecione uma moeda",
    "Choisissez une devise",
    "Scegli una valuta"
  ],
  "Moneda sugerida automáticamente según tu país. Puedes cambiarla si lo necesitas.": [
    "Moneda sugerida automáticamente según tu país. Puedes cambiarla si lo necesitas.",
    "Currency suggested automatically based on your country. You can change it if needed.",
    "Moeda sugerida automaticamente conforme seu país. Você pode alterá-la se necessário.",
    "Devise suggérée automatiquement selon votre pays. Vous pouvez la modifier si nécessaire.",
    "Valuta suggerita automaticamente in base al paese. Puoi modificarla se necessario."
  ],
  "Zona horaria": [
    "Zona horaria",
    "Time zone",
    "Fuso horário",
    "Fuseau horaire",
    "Fuso orario"
  ],
  "Selecciona tu zona horaria": [
    "Selecciona tu zona horaria",
    "Choose your time zone",
    "Selecione seu fuso horário",
    "Choisissez votre fuseau horaire",
    "Scegli il tuo fuso orario"
  ],
  "Zona horaria sugerida según tu país. Si existen varias opciones, selecciona la correspondiente a tu ubicación.": [
    "Zona horaria sugerida según tu país. Si existen varias opciones, selecciona la correspondiente a tu ubicación.",
    "Time zone suggested based on your country. If several options exist, choose the one for your location.",
    "Fuso horário sugerido conforme seu país. Se houver várias opções, selecione a correspondente à sua localização.",
    "Fuseau horaire suggéré selon votre pays. Si plusieurs options existent, choisissez celle de votre emplacement.",
    "Fuso orario suggerito in base al paese. Se ci sono più opzioni, scegli quella della tua posizione."
  ],
  "Configuración inteligente": [
    "Configuración inteligente",
    "Smart settings",
    "Configuração inteligente",
    "Configuration intelligente",
    "Configurazione intelligente"
  ],
  "FidelizaPRO adapta la configuración regional a tu negocio. Puedes revisar y modificar las opciones antes de guardar.": [
    "FidelizaPRO adapta la configuración regional a tu negocio. Puedes revisar y modificar las opciones antes de guardar.",
    "FidelizaPRO adapts regional settings to your business. You can review and modify options before saving.",
    "O FidelizaPRO adapta a configuração regional ao seu negócio. Você pode revisar e modificar as opções antes de salvar.",
    "FidelizaPRO adapte les paramètres régionaux à votre entreprise. Vous pouvez vérifier et modifier les options avant d’enregistrer.",
    "FidelizaPRO adatta le impostazioni regionali alla tua attività. Puoi rivedere e modificare le opzioni prima di salvare."
  ],
  "Guardando configuración...": [
    "Guardando configuración...",
    "Saving settings...",
    "Salvando configuração...",
    "Enregistrement des paramètres...",
    "Salvataggio delle impostazioni..."
  ],
  "Guardar configuración regional": [
    "Guardar configuración regional",
    "Save regional settings",
    "Salvar configuração regional",
    "Enregistrer les paramètres régionaux",
    "Salva impostazioni regionali"
  ]
};

const estilos: Record<string, CSSProperties> = {
  contenedor: {
    background: "var(--fp-surface-alt, #1F2937)",
    border: "1px solid var(--fp-border, #374151)",
    borderRadius: "16px",
    padding: "clamp(16px, 3vw, 24px)",
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0,
  },

  encabezado: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "24px",
  },

  icono: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "48px",
    height: "48px",
    minWidth: "48px",
    borderRadius: "12px",
    background: "rgba(20, 184, 166, 0.10)",
    border: "1px solid rgba(20, 184, 166, 0.30)",
    color: "#14B8A6",
  },

  titulo: {
    fontSize: "19px",
    fontWeight: 600,
    color: "var(--fp-text, #F9FAFB)",
    margin: "0 0 5px",
  },

  descripcion: {
    fontSize: "13px",
    lineHeight: 1.6,
    color: "var(--fp-muted, #9CA3AF)",
    margin: 0,
  },

  formulario: {
    display: "grid",
    gap: "22px",
    border: "none",
    padding: 0,
    margin: 0,
    minWidth: 0,
  },

  grupo: {
    display: "flex",
    flexDirection: "column",
    gap: "9px",
    minWidth: 0,
  },

  etiqueta: {
    display: "block",
    fontSize: "14px",
    fontWeight: 600,
    color: "var(--fp-text, #F9FAFB)",
  },

  campo: {
    display: "block",
    width: "100%",
    minWidth: 0,
    minHeight: "46px",
    boxSizing: "border-box",
    border: "1px solid var(--fp-border, #4B5563)",
    borderRadius: "10px",
    background: "var(--fp-field, #111827)",
    color: "var(--fp-text, #F9FAFB)",
    padding: "12px 14px",
    fontSize: "14px",
    fontFamily: "inherit",
    colorScheme: "inherit",
  },

  ayuda: {
    fontSize: "12px",
    lineHeight: 1.6,
    color: "var(--fp-muted, #9CA3AF)",
    margin: 0,
  },

  columnas: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
    gap: "22px",
    alignItems: "start",
  },

  informacion: {
    background: "rgba(20, 184, 166, 0.06)",
    border: "1px solid rgba(20, 184, 166, 0.25)",
    borderRadius: "12px",
    padding: "16px",
  },

  tituloInformacion: {
    color: "#14B8A6",
    fontSize: "14px",
    fontWeight: 600,
    margin: "0 0 6px",
  },

  textoInformacion: {
    color: "var(--fp-text, #D1D5DB)",
    fontSize: "13px",
    lineHeight: 1.6,
    margin: 0,
  },

  error: {
    border: "1px solid rgba(239, 68, 68, 0.35)",
    background: "rgba(239, 68, 68, 0.08)",
    color: "light-dark(#991B1B, #FCA5A5)",
    borderRadius: "10px",
    padding: "14px",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  exito: {
    border: "1px solid rgba(20, 184, 166, 0.35)",
    background: "rgba(20, 184, 166, 0.08)",
    color: "light-dark(#065F46, #6EE7B7)",
    borderRadius: "10px",
    padding: "14px",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  boton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    width: "100%",
    minHeight: "48px",
    padding: "14px 18px",
    background: "#14B8A6",
    color: "#111827",
    border: "none",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: 700,
    fontFamily: "inherit",
    boxSizing: "border-box",
  },
};

export default function FormularioRegional({
  negocioId,
  usuarioId,
  paisActual,
  monedaActual,
  zonaHorariaActual,
  paises,
  monedas,
  zonasHorarias,
}: Props) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const locale = obtenerLocale(idioma);
  const indice = ["ES", "EN", "PT", "FR", "IT"].indexOf(idioma);
  const t = (texto: string) => traducciones[texto]?.[indice] ?? texto;
  function nombreLocal(tipo: "region" | "currency", codigo: string, original: string) {
    try { return new Intl.DisplayNames([locale], { type: tipo, fallback: "none" }).of(codigo) ?? original; }
    catch { return original; }
  }

  const [pais, setPais] = useState(paisActual || "");
  const [moneda, setMoneda] = useState(monedaActual || "");
  const [zona, setZona] = useState(zonaHorariaActual || "");
  const [buscarPais, setBuscarPais] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const normalizar = (texto: string) =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const paisesFiltrados = paises
    .filter(
      (p) =>
        p.code === pais ||
        normalizar(`${p.name} ${nombreLocal("region", p.code, p.name)} ${p.code}`).includes(
          normalizar(buscarPais)
        )
    )
    .sort((a, b) => nombreLocal("region", a.code, a.name).localeCompare(nombreLocal("region", b.code, b.name), locale));

  const monedasOrdenadas = [...monedas].sort(
    (a, b) => a.code.localeCompare(b.code)
  );

  const zonasDisponibles = zonasHorarias
    .filter((z) => z.country_code === pais)
    .sort((a, b) =>
      a.time_zone.localeCompare(b.time_zone)
    );

  const configuracionValida =
    paises.some((p) => p.code === pais) &&
    monedas.some((m) => m.code === moneda) &&
    zonasDisponibles.some((z) => z.time_zone === zona);

  const hayCambios =
    pais !== (paisActual || "") ||
    moneda !== monedaActual ||
    zona !== (zonaHorariaActual || "");

  const botonDeshabilitado =
    guardando ||
    !configuracionValida ||
    !hayCambios;

  function limpiarMensajes() {
    setMensaje("");
    setError("");
  }

  function cambiarPais(codigo: string) {
    limpiarMensajes();
    setPais(codigo);
    setBuscarPais("");

    const seleccionado = paises.find(
      (p) => p.code === codigo
    );

    const monedaSugerida =
      seleccionado?.default_currency_code;

    setMoneda(
      monedas.some((m) => m.code === monedaSugerida)
        ? monedaSugerida || ""
        : ""
    );

    const zonas = zonasHorarias.filter(
      (z) => z.country_code === codigo
    );

    const predeterminada = zonas.find(
      (z) => z.is_default
    );

    setZona(
      zonas.length === 1
        ? zonas[0].time_zone
        : predeterminada?.time_zone || ""
    );
  }

  async function guardarConfiguracion() {
    if (guardando) return;

    limpiarMensajes();

    if (!configuracionValida) {
      setError(
        "Selecciona un país, una moneda y una zona horaria válidos."
      );
      return;
    }

    if (!hayCambios) {
      setMensaje(
        "Tu configuración regional ya está actualizada."
      );
      return;
    }

    if (
      monedaActual &&
      moneda !== monedaActual &&
      !window.confirm(
        t("Vas a cambiar la moneda de tu negocio. Este cambio no convierte los importes históricos y puede estar restringido por tus reglas existentes. ¿Deseas continuar?")
      )
    ) {
      return;
    }

    setGuardando(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !user ||
        user.id !== usuarioId
      ) {
        setError(
          "Tu sesión cambió o ha expirado. Actualiza la página."
        );
        return;
      }

      const { data, error: rpcError } =
        await supabase.rpc(
          "guardar_configuracion_regional_negocio",
          {
            p_business_id: negocioId,
            p_expected_user_id: usuarioId,
            p_country_code: pais,
            p_currency_code: moneda,
            p_time_zone: zona,
          }
        );

      if (rpcError) {
        if (rpcError.code === "42501") {
          setError(
            "No tienes autorización para modificar este negocio."
          );
        } else if (rpcError.code === "23503") {
          setError(
            "No se puede cambiar esta configuración porque existen reglas o registros vinculados."
          );
        } else {
          setError(
            "No fue posible guardar la configuración. " +
              "Revisa las condiciones de fidelización e inténtalo nuevamente."
          );
        }
        return;
      }

      if (
        !data ||
        data.status !== "saved" ||
        data.business_id !== negocioId ||
        data.country_code !== pais ||
        data.currency_code !== moneda ||
        data.time_zone !== zona
      ) {
        setError(
          "No pudimos confirmar el resultado. " +
            "Actualiza la página antes de volver a guardar."
        );
        return;
      }

      setMensaje(
        "Configuración regional guardada correctamente."
      );

      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar el guardado. " +
          "Comprueba tu conexión y actualiza la página."
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section style={estilos.contenedor}>
      <div style={estilos.encabezado}>
        <div style={estilos.icono}>
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              width: "26px",
              height: "26px",
              display: "block",
              flexShrink: 0,
            }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3c-5 5-5 13 0 18" />
            <path d="M12 3c5 5 5 13 0 18" />
          </svg>
        </div>

        <div style={{ minWidth: 0 }}>
          <h2 style={estilos.titulo}>
            {t("Configuración regional")}
          </h2>

          <p style={estilos.descripcion}>
            {t("Personaliza el país, la moneda y la zona horaria de tu negocio.")}
          </p>
        </div>
      </div>

      <fieldset
        disabled={guardando}
        style={{
          ...estilos.formulario,
          opacity: guardando ? 0.7 : 1,
        }}
      >
        <div style={estilos.grupo}>
          <div style={estilos.etiqueta}>
            {t("País del negocio")}
          </div>

          <label
            htmlFor={`buscar-pais-${negocioId}`}
            style={estilos.ayuda}
          >
            {t("Buscar país")}
          </label>

          <input
            id={`buscar-pais-${negocioId}`}
            type="search"
            placeholder={t("Escribe el nombre de tu país...")}
            value={buscarPais}
            onChange={(e) =>
              setBuscarPais(e.target.value)
            }
            style={estilos.campo}
          />

          <label
            htmlFor={`pais-${negocioId}`}
            style={estilos.ayuda}
          >
            {t("Seleccionar país")}
          </label>

          <select
            id={`pais-${negocioId}`}
            value={pais}
            onChange={(e) =>
              cambiarPais(e.target.value)
            }
            style={estilos.campo}
          >
            <option value="">
              {t("Selecciona tu país")}
            </option>

            {paisesFiltrados.map((p) => (
              <option key={p.code} value={p.code}>
                {nombreLocal("region", p.code, p.name)}
              </option>
            ))}
          </select>

          <p style={estilos.ayuda}>
            {t("Al seleccionar tu país, sugeriremos automáticamente la moneda y la zona horaria de tu negocio.")}
          </p>
        </div>

        <div style={estilos.columnas}>
          <div style={estilos.grupo}>
            <label
              htmlFor={`moneda-${negocioId}`}
              style={estilos.etiqueta}
            >
              {t("Moneda del negocio")}
            </label>

            <select
              id={`moneda-${negocioId}`}
              value={moneda}
              onChange={(e) => {
                limpiarMensajes();
                setMoneda(e.target.value);
              }}
              style={estilos.campo}
            >
              <option value="">
                {t("Selecciona una moneda")}
              </option>

              {monedasOrdenadas.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.code} — {nombreLocal("currency", m.code, m.name)}
                </option>
              ))}
            </select>

            <p style={estilos.ayuda}>
              {t("Moneda sugerida automáticamente según tu país. Puedes cambiarla si lo necesitas.")}
            </p>
          </div>

          <div style={estilos.grupo}>
            <label
              htmlFor={`zona-${negocioId}`}
              style={estilos.etiqueta}
            >
              {t("Zona horaria")}
            </label>

            <select
              id={`zona-${negocioId}`}
              value={zona}
              disabled={!pais}
              onChange={(e) => {
                limpiarMensajes();
                setZona(e.target.value);
              }}
              style={{
                ...estilos.campo,
                opacity: !pais ? 0.5 : 1,
                cursor: !pais
                  ? "not-allowed"
                  : "pointer",
              }}
            >
              <option value="">
                {t("Selecciona tu zona horaria")}
              </option>

              {zonasDisponibles.map((z) => (
                <option
                  key={z.time_zone}
                  value={z.time_zone}
                >
                  {z.time_zone.replace(/_/g, " ")}
                </option>
              ))}
            </select>

            <p style={estilos.ayuda}>
              {t("Zona horaria sugerida según tu país. Si existen varias opciones, selecciona la correspondiente a tu ubicación.")}
            </p>
          </div>
        </div>

        <div style={estilos.informacion}>
          <p style={estilos.tituloInformacion}>
            {t("Configuración inteligente")}
          </p>

          <p style={estilos.textoInformacion}>
            {t("FidelizaPRO adapta la configuración regional a tu negocio. Puedes revisar y modificar las opciones antes de guardar.")}
          </p>
        </div>

        {error && (
          <div role="alert" style={estilos.error}>
            {t(error)}
          </div>
        )}

        {mensaje && (
          <div role="status" style={estilos.exito}>
            {t(mensaje)}
          </div>
        )}

        <button
          type="button"
          onClick={guardarConfiguracion}
          disabled={botonDeshabilitado}
          style={{
            ...estilos.boton,
            opacity: botonDeshabilitado ? 0.5 : 1,
            cursor: botonDeshabilitado
              ? "not-allowed"
              : "pointer",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              width: "18px",
              height: "18px",
              flexShrink: 0,
            }}
          >
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z" />
            <path d="M17 21v-8H7v8" />
            <path d="M7 3v5h10" />
          </svg>

          {guardando
            ? t("Guardando configuración...")
            : t("Guardar configuración regional")}
        </button>
      </fieldset>
    </section>
  );
}
