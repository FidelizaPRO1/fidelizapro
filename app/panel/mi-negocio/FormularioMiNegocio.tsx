"use client";

// FidelizaPRO | NEG-25.2.5.4.2.1: acceso independiente a la presentación comercial.

import { useState, useRef, useEffect } from "react";
import { Palette, Store, Clock, Globe, QrCode, Eye, Save, MapPin, Phone, Mail, MessageCircle, Tag, FileText, Image as ImageIcon, Undo2, Link as LinkIcon, CalendarDays, CheckCircle2 } from "lucide-react";
import { useIdiomaPanel } from "../EstructuraPanel";
import { traducir, obtenerLocale } from "../IdiomasPanel";
import CartelQRComercial from "./CartelQRComercial";
import BibliotecaIdentidadComercial from "./BibliotecaIdentidadComercial";
import { createClient } from "@/lib/supabase/client";
import { normalizarTelefono, obtenerPaisTelefono, obtenerPaisesTelefono } from "@/lib/telefonia";

type Business = {
  id: string;
  name: string;
  category_id: string | null;
  slug: string;
  logo_url: string | null;
  primary_color: string;
  country_code?: string | null;
};

type Category = { id: string; name: string };

const nombresCategoria: Readonly<Record<string, readonly string[]>> = {
  "Belleza": ["Belleza", "Beauty", "Beleza", "Beauté", "Bellezza"],
  "Comercio": ["Comercio", "Retail", "Comércio", "Commerce", "Commercio"],
  "Educación": ["Educación", "Education", "Educação", "Éducation", "Istruzione"],
  "Gastronomía": ["Gastronomía", "Food & dining", "Gastronomia", "Gastronomie", "Gastronomia"],
  "Mascotas": ["Mascotas", "Pets", "Animais de estimação", "Animaux de compagnie", "Animali domestici"],
  "Salud y bienestar": ["Salud y bienestar", "Health & wellness", "Saúde e bem-estar", "Santé et bien-être", "Salute e benessere"],
  "Servicios": ["Servicios", "Services", "Serviços", "Services", "Servizi"]
};

type Day = { open: boolean; from: string; to: string };

const days = [
  "lunes", "martes", "miércoles", "jueves",
  "viernes", "sábado", "domingo"
];

const links = [
  ["google_maps_url", "Google Maps"],
  ["facebook_url", "Facebook"],
  ["instagram_url", "Instagram"],
  ["tiktok_url", "TikTok"],
  ["youtube_url", "YouTube"],
  ["website_url", "Sitio web"],
  ["google_business_url", "Google Business Profile"]
] as const;

const tabs = [
  "Identidad comercial",
  "Datos comerciales",
  "Horarios",
  "Redes sociales",
  "Enlace y QR",
  "Vista previa"
];

const etiquetas: Record<string, string> = {
  "Identidad comercial": "identidadComercial",
  "Datos comerciales": "datosComerciales",
  "Horarios": "horarios",
  "Redes sociales": "redesSociales",
  "Enlace y QR": "enlaceQR",
  "Vista previa": "vistaPrevia",
  "Nombre del negocio": "nombreNegocio",
  "Lema": "lema",
  "Categoría": "categoria",
  "Sin categoría": "sinCategoria",
  "Color principal": "colorPrincipal",
  "Fondo": "colorFondo",
  "Texto": "colorTexto",
  "Marco de tarjeta": "marcoTarjeta",
  "Elegante": "elegante",
  "Moderno": "moderno",
  "Sin marco": "sinMarco",
  "Descripción": "descripcion",
  "Dirección": "direccion",
  "Teléfono": "telefono",
  "Sitio web": "sitioWeb",
  "Configuración de tu identidad comercial": "configurarIdentidad",
  "Configuración comercial": "configuracionComercial",
  "Banner del negocio": "bannerNegocio",
  "Logo del negocio": "logoNegocio",
  "Guardando…": "guardando",
  "Guardar configuración": "guardarCambios"
};

const textosFormulario: Record<string, readonly string[]> = {
  "Abrir vista pública": ["Abrir vista pública", "Open public page", "Abrir página pública", "Ouvrir la page publique", "Apri pagina pubblica"],
  "Indicativo del país": ["Indicativo del país", "Country calling code", "Código do país", "Indicatif du pays", "Prefisso internazionale"],
  "Número de WhatsApp": ["Número de WhatsApp", "WhatsApp number", "Número do WhatsApp", "Numéro WhatsApp", "Numero WhatsApp"],
  "Escribe solo el número, sin el indicativo.": ["Escribe solo el número, sin el indicativo.", "Enter only the number, without the country code.", "Digite apenas o número, sem o código do país.", "Saisissez uniquement le numéro, sans indicatif.", "Inserisci solo il numero, senza prefisso."],
  "Revisa el número de WhatsApp del negocio.": ["Revisa el número de WhatsApp del negocio.", "Check the business WhatsApp number.", "Verifique o número de WhatsApp da empresa.", "Vérifiez le numéro WhatsApp de l’entreprise.", "Controlla il numero WhatsApp dell’attività."],
  "No se pudo identificar el indicativo del país registrado.": ["No se pudo identificar el indicativo del país registrado.", "The registered country calling code could not be identified.", "Não foi possível identificar o código do país cadastrado.", "Impossible d’identifier l’indicatif du pays enregistré.", "Impossibile identificare il prefisso del paese registrato."],
  "Ciudad": ["Ciudad", "City", "Cidade", "Ville", "Città"],
  "Correo comercial": ["Correo comercial", "Business email", "E-mail comercial", "E-mail professionnel", "Email commerciale"],
  "Opcional. Correo de contacto público del negocio; no uses el correo privado de tu cuenta.": ["Opcional. Correo de contacto público del negocio; no uses el correo privado de tu cuenta.", "Optional. Public business contact email; do not use your private account email.", "Opcional. E-mail público de contato do negócio; não use o e-mail privado da sua conta.", "Facultatif. E-mail de contact public de l’entreprise ; n’utilisez pas l’e-mail privé de votre compte.", "Facoltativo. Email pubblica di contatto dell’attività; non usare l’email privata del tuo account."],
  "Revisa el correo comercial.": ["Revisa el correo comercial.", "Check the business email.", "Verifique o e-mail comercial.", "Vérifiez l’e-mail professionnel.", "Controlla l’email commerciale."],
  "Revisa la ciudad.": ["Revisa la ciudad.", "Check the city.", "Verifique a cidade.", "Vérifiez la ville.", "Controlla la città."],
  "Cambios sin guardar": ["Cambios sin guardar", "Unsaved changes", "Alterações não salvas", "Modifications non enregistrées", "Modifiche non salvate"],
  "Sin cambios pendientes": ["Sin cambios pendientes", "No pending changes", "Sem alterações pendentes", "Aucune modification en attente", "Nessuna modifica in sospeso"],
  "Descartar cambios": ["Descartar cambios", "Discard changes", "Descartar alterações", "Annuler les modifications", "Annulla modifiche"],
  "Cambios del formulario descartados. Las imágenes guardadas se mantienen.": ["Cambios del formulario descartados. Las imágenes guardadas se mantienen.", "Form changes discarded. Saved images are kept.", "Alterações do formulário descartadas. As imagens salvas são mantidas.", "Modifications du formulaire annulées. Les images enregistrées sont conservées.", "Modifiche del modulo annullate. Le immagini salvate vengono mantenute."],
  "Vista previa en vivo": ["Vista previa en vivo", "Live preview", "Prévia em tempo real", "Aperçu en direct", "Anteprima in tempo reale"],
  "Horarios de atención": ["Horarios de atención", "Business hours", "Horário de atendimento", "Horaires d’ouverture", "Orari di apertura"],
  "No configurados": ["No configurados", "Not configured", "Não configurados", "Non configurés", "Non configurati"],
  "Contacto y redes": ["Contacto y redes", "Contact and social links", "Contato e redes", "Contact et réseaux", "Contatti e social"],
  "Edita la información en las pestañas.": ["Edita la información en las pestañas.", "Edit information in the tabs.", "Edite as informações nas abas.", "Modifiez les informations dans les onglets.", "Modifica le informazioni nelle schede."],
  "Los logos y banners se guardan al seleccionarlos. Descartar solo restaura los datos del formulario y los horarios.": ["Los logos y banners se guardan al seleccionarlos. Descartar solo restaura los datos del formulario y los horarios.", "Logos and banners are saved when selected. Discard only restores form data and hours.", "Logotipos e banners são salvos ao selecionar. Descartar restaura apenas os dados do formulário e horários.", "Les logos et bannières sont enregistrés à la sélection. Annuler restaure uniquement le formulaire et les horaires.", "Loghi e banner vengono salvati alla selezione. Annulla ripristina solo i dati del modulo e gli orari."],
  "Apertura": [
    "Apertura",
    "Opening",
    "Abertura",
    "Ouverture",
    "Apertura"
  ],
  "Cierre": [
    "Cierre",
    "Closing",
    "Fechamento",
    "Fermeture",
    "Chiusura"
  ],
  "Elegir logo existente en la biblioteca": [
    "Elegir logo existente en la biblioteca",
    "Choose an existing logo from the library",
    "Escolher logotipo existente na biblioteca",
    "Choisir un logo existant dans la bibliothèque",
    "Scegli un logo esistente nella libreria"
  ],
  "El logo nuevo se guardará en la biblioteca y se activará también como logo del negocio.": [
    "El logo nuevo se guardará en la biblioteca y se activará también como logo del negocio.",
    "The new logo will be saved in the library and activated as the business logo.",
    "O novo logotipo será salvo na biblioteca e ativado como logotipo do negócio.",
    "Le nouveau logo sera enregistré dans la bibliothèque et activé comme logo de l’entreprise.",
    "Il nuovo logo sarà salvato nella libreria e attivato come logo dell’attività."
  ],
  "Vista previa de identidad comercial. Los cambios de imágenes se guardan al seleccionarlas.": [
    "Vista previa de identidad comercial. Los cambios de imágenes se guardan al seleccionarlas.",
    "Business identity preview. Image changes are saved when selected.",
    "Prévia da identidade comercial. As alterações de imagens são salvas ao selecioná-las.",
    "Aperçu de l’identité commerciale. Les modifications des images sont enregistrées lors de leur sélection.",
    "Anteprima dell’identità commerciale. Le modifiche alle immagini vengono salvate quando vengono selezionate."
  ],
  "La sesión cambió. Actualiza la página.": [
    "La sesión cambió. Actualiza la página.",
    "Session changed. Refresh the page.",
    "A sessão mudou. Atualize a página.",
    "La session a changé. Actualisez la page.",
    "La sessione è cambiata. Aggiorna la pagina."
  ],
  "No se pudo consultar la biblioteca.": [
    "No se pudo consultar la biblioteca.",
    "Could not load the library.",
    "Não foi possível consultar a biblioteca.",
    "Impossible de consulter la bibliothèque.",
    "Impossibile consultare la libreria."
  ],
  "Ya tienes dos logos. Gestiona los espacios en Identidad comercial.": [
    "Ya tienes dos logos. Gestiona los espacios en Identidad comercial.",
    "You already have two logos. Manage slots in Business identity.",
    "Você já tem dois logotipos. Gerencie os espaços em Identidade comercial.",
    "Vous avez déjà deux logos. Gérez les emplacements dans Identité commerciale.",
    "Hai già due loghi. Gestisci gli spazi in Identità commerciale."
  ],
  "No se pudo subir el logo. Revisa los permisos o la capacidad.": [
    "No se pudo subir el logo. Revisa los permisos o la capacidad.",
    "Could not upload the logo. Check permissions or capacity.",
    "Não foi possível enviar o logotipo. Verifique as permissões ou a capacidade.",
    "Impossible de téléverser le logo. Vérifiez les autorisations ou la capacité.",
    "Impossibile caricare il logo. Verifica autorizzazioni o capacità."
  ],
  "Logo cargado en la biblioteca, pero no se pudo activar. Selecciónalo en Identidad comercial.": [
    "Logo cargado en la biblioteca, pero no se pudo activar. Selecciónalo en Identidad comercial.",
    "Logo uploaded but not activated. Select it in Business identity.",
    "Logotipo enviado, mas não ativado. Selecione-o em Identidade comercial.",
    "Logo ajouté mais non activé. Sélectionnez-le dans Identité commerciale.",
    "Logo caricato ma non attivato. Selezionalo in Identità commerciale."
  ],
  "Logo guardado y activado correctamente.": [
    "Logo guardado y activado correctamente.",
    "Logo saved and activated.",
    "Logotipo salvo e ativado.",
    "Logo enregistré et activé.",
    "Logo salvato e attivato."
  ],
  "No se pudo cargar el logo.": [
    "No se pudo cargar el logo.",
    "Could not upload the logo.",
    "Não foi possível carregar o logotipo.",
    "Impossible de charger le logo.",
    "Impossibile caricare il logo."
  ],
  "Escribe un nombre válido.": [
    "Escribe un nombre válido.",
    "Enter a valid name.",
    "Digite um nome válido.",
    "Saisissez un nom valide.",
    "Inserisci un nome valido."
  ],
  "Revisa los colores HEX.": [
    "Revisa los colores HEX.",
    "Check the HEX colors.",
    "Verifique as cores HEX.",
    "Vérifiez les couleurs HEX.",
    "Verifica i colori HEX."
  ],
  "Revisa los horarios de apertura y cierre.": [
    "Revisa los horarios de apertura y cierre.",
    "Check opening and closing hours.",
    "Verifique os horários de abertura e fechamento.",
    "Vérifiez les horaires d’ouverture et de fermeture.",
    "Verifica gli orari di apertura e chiusura."
  ],
  "No se pudo guardar la configuración. Revisa los datos o tu acceso.": [
    "No se pudo guardar la configuración. Revisa los datos o tu acceso.",
    "Could not save settings. Check your data or access.",
    "Não foi possível salvar a configuração. Verifique os dados ou o acesso.",
    "Impossible d’enregistrer la configuration. Vérifiez les données ou votre accès.",
    "Impossibile salvare la configurazione. Verifica i dati o l’accesso."
  ],
  "Configuración guardada correctamente.": [
    "Configuración guardada correctamente.",
    "Settings saved successfully.",
    "Configuração salva com sucesso.",
    "Configuration enregistrée.",
    "Configurazione salvata."
  ],
  "No se pudo guardar.": [
    "No se pudo guardar.",
    "Could not save.",
    "Não foi possível salvar.",
    "Impossible d’enregistrer.",
    "Impossibile salvare."
  ],
  "Selecciona JPG, PNG o WebP de hasta 20 MB.": [
    "Selecciona JPG, PNG o WebP de hasta 20 MB.",
    "Select JPG, PNG or WebP up to 20 MB.",
    "Selecione JPG, PNG ou WebP de até 20 MB.",
    "Sélectionnez un JPG, PNG ou WebP de 20 Mo maximum.",
    "Seleziona JPG, PNG o WebP fino a 20 MB."
  ],
  "La resolución de la imagen es demasiado grande.": [
    "La resolución de la imagen es demasiado grande.",
    "Image resolution is too high.",
    "A resolução da imagem é muito alta.",
    "La résolution de l’image est trop élevée.",
    "La risoluzione dell’immagine è troppo alta."
  ],
  "No se pudo procesar la imagen.": [
    "No se pudo procesar la imagen.",
    "Could not process the image.",
    "Não foi possível processar a imagem.",
    "Impossible de traiter l’image.",
    "Impossibile elaborare l’immagine."
  ],
  "No se pudo comprimir a 2 MB. Selecciona otra imagen.": [
    "No se pudo comprimir a 2 MB. Selecciona otra imagen.",
    "Could not compress to 2 MB. Select another image.",
    "Não foi possível comprimir para 2 MB. Selecione outra imagem.",
    "Impossible de compresser à 2 Mo. Sélectionnez une autre image.",
    "Impossibile comprimere a 2 MB. Seleziona un’altra immagine."
  ],
  "Revisa el enlace HTTPS de {label}.": [
    "Revisa el enlace HTTPS de {label}.",
    "Check the HTTPS link for {label}.",
    "Verifique o link HTTPS de {label}.",
    "Vérifiez le lien HTTPS de {label}.",
    "Verifica il link HTTPS di {label}."
  ]
};

const tabIcons = [Palette, Store, Clock, Globe, QrCode, Eye];
const iconosCampo: Record<string, typeof Store> = {
  name: Store, slogan: FileText, address: MapPin, city: MapPin, commercial_email: Mail, phone: Phone,
  whatsapp: MessageCircle, google_maps_url: MapPin, facebook_url: Globe,
  instagram_url: ImageIcon, tiktok_url: Globe, youtube_url: Globe,
  website_url: Globe, google_business_url: Store
};

const fieldStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: 12,
  border: "1px solid var(--fp-border, #334155)",
  borderRadius: 12,
  background: "var(--fp-field, #111827)",
  color: "var(--fp-text, #F8FAFC)"
};

const buttonStyle = {
  padding: "10px 16px",
  borderRadius: 8,
  border: "1px solid var(--fp-border, #52525B)",
  background: "var(--fp-surface-alt, #18181B)",
  color: "var(--fp-text, #F8FAFC)",
  cursor: "pointer"
};

// El indicativo proviene del país registrado, no del idioma ni de la ubicación.
const prefijosTelefono = new Map(
  obtenerPaisesTelefono().map(({ pais, prefijo }) => [pais, prefijo])
);
type PaisTelefono = ReturnType<typeof obtenerPaisTelefono>;

function validarWhatsAppComercial(
  valor: string,
  pais: PaisTelefono,
  prefijo: string,
  desdeGuardado = false
) {
  const limpio = valor.trim();
  if (!limpio || !pais || !prefijo || !/^[+0-9\s().-]+$/.test(limpio)) return null;
  const compacto = limpio.replace(/[\s().-]/g, "");
  const explicito = compacto.startsWith("+") || compacto.startsWith("00");
  const internacional = compacto.startsWith("00")
    ? "+" + compacto.slice(2)
    : compacto.startsWith("+")
      ? compacto
      : "+" + compacto;
  const candidato = (n: string) => {
    const resultado = normalizarTelefono(n, pais);
    return resultado.valido && resultado.internacional?.startsWith(prefijo) &&
      resultado.whatsapp && resultado.nacional ? resultado : null;
  };
  if (explicito) return candidato(internacional);
  // Los valores ya guardados son internacionales sin el signo +.
  // En una entrada nacional se prioriza el número local; jamás se añade
  // dos veces el indicativo ni se cambia silenciosamente de país.
  const llevaPrefijo = compacto.startsWith(prefijo.slice(1));
  if (desdeGuardado && llevaPrefijo) {
    const guardado = candidato(internacional);
    if (guardado) return guardado;
  }
  return candidato(compacto) || (llevaPrefijo ? candidato(internacional) : null);
}

function mostrarWhatsAppGuardado(valor: string, pais: PaisTelefono, prefijo: string) {
  return validarWhatsAppComercial(valor, pais, prefijo, true)?.nacional ?? valor;
}

const hex = (v: string, fallback: string) =>
  /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;

async function compress(
  file: File,
  kind: "logos" | "banners"
): Promise<Blob> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  ) {
    throw new Error("Selecciona JPG, PNG o WebP de hasta 20 MB.");
  }

  const bitmap = await createImageBitmap(file);

  try {
    if (
      !bitmap.width ||
      !bitmap.height ||
      bitmap.width * bitmap.height > 40000000
    ) {
      throw new Error("La resolución de la imagen es demasiado grande.");
    }

    const canvas = document.createElement("canvas");

    const scale = Math.min(
      1,
      (kind === "logos" ? 1024 : 1920) /
      Math.max(bitmap.width, bitmap.height)
    );

    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("No se pudo procesar la imagen.");

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.9, 0.75, 0.6, 0.45, 0.3]) {
      const blob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, "image/webp", quality)
      );

      if (blob?.type === "image/webp" && blob.size <= 2097152) {
        return blob;
      }
    }

    throw new Error("No se pudo comprimir a 2 MB. Selecciona otra imagen.");
  } finally {
    bitmap.close();
  }
}

function notificarIdentidadComercial() {
  window.dispatchEvent(
    new Event("fp-identidad-comercial-actualizada")
  );
}

export default function FormularioMiNegocio({
  business,
  categories,
  settings,
  userId
}: {
  business: Business;
  categories: Category[];
  settings: Record<string, unknown> | null;
  userId: string;
}) {
  const idioma = useIdiomaPanel();

  const t = (clave: string) => traducir(idioma, clave);

  const local = (label: string) =>
    textosFormulario[label]?.[
      ["ES", "EN", "PT", "FR", "IT"].indexOf(idioma)
    ] ?? t(etiquetas[label] ?? label);

  const mensajeVisible = (valor: string) => {
    const enlace = /^Revisa el enlace HTTPS de (.+)\.$/.exec(valor);

    return enlace
      ? local("Revisa el enlace HTTPS de {label}.")
          .replace("{label}", local(enlace[1]))
      : local(valor);
  };

  const [supabase] = useState(() => createClient());
  const [tab, setTab] = useState(0);
  const [nombreGuardado, setNombreGuardado] = useState(business.name);
  const [busy, setBusy] = useState(false);

  const lock = useRef(false);

  const [message, setMessage] = useState("");
  const logoInput = useRef<HTMLInputElement>(null);
  const [libraryVersion, setLibraryVersion] = useState(0);

  async function uploadQRLogo(file: File) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setMessage("");

    let uploaded = false;

    try {
      const checkUser = async () => {
        const {
          data: { user },
          error
        } = await supabase.auth.getUser();

        if (error || user?.id !== userId) {
          throw new Error("La sesión cambió. Actualiza la página.");
        }
      };

      await checkUser();

      const bucket = supabase.storage.from("business-brand-images");

      const {
        data: files,
        error: listError
      } = await bucket.list(`${business.id}/logos`, { limit: 100 });

      if (listError) {
        throw new Error("No se pudo consultar la biblioteca.");
      }

      if (
        (files ?? []).filter(
          f => /^[0-9a-f-]{36}\.webp$/.test(f.name)
        ).length >= 2
      ) {
        throw new Error(
          "Ya tienes dos logos. Gestiona los espacios en Identidad comercial."
        );
      }

      const blob = await compress(file, "logos");

      await checkUser();

      const path = `${business.id}/logos/${crypto.randomUUID()}.webp`;

      const { error } = await bucket.upload(path, blob, {
        contentType: "image/webp",
        upsert: false
      });

      if (error) {
        throw new Error("No se pudo subir el logo. Revisa los permisos o la capacidad.");
      }

      uploaded = true;

      await checkUser();

      const result = await supabase.rpc(
        "seleccionar_imagen_identidad_segura",
        {
          p_business_id: business.id,
          p_expected_user_id: userId,
          p_tipo: "logos",
          p_ruta: path
        }
      );

      if (result.error || result.data !== true) {
        throw new Error(
          "Logo cargado en la biblioteca, pero no se pudo activar. Selecciónalo en Identidad comercial."
        );
      }

      setImages(old => ({ ...old, logo: path }));
      setMessage("Logo guardado y activado correctamente.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "No se pudo cargar el logo."
      );
    } finally {
      if (uploaded) setLibraryVersion(v => v + 1);

      lock.current = false;
      setBusy(false);
    }
  }

  const initial = (key: string, fallback = "") =>
    typeof settings?.[key] === "string"
      ? settings[key] as string
      : fallback;

  const [images, setImages] = useState({
    logo: business.logo_url,
    banner: initial("banner_path") || null
  });

  const logoAnterior = useRef(images.logo);

  useEffect(() => {
    if (logoAnterior.current === images.logo) return;

    logoAnterior.current = images.logo;
    notificarIdentidadComercial();
  }, [images.logo]);

  const [preview, setPreview] = useState<{
    logo: string | null;
    banner: string | null;
  }>({
    logo: null,
    banner: null
  });

  useEffect(() => {
    let live = true;
    let generation = 0;
    let invalid = false;

    const refresh = async () => {
      const token = ++generation;

      try {
        const {
          data: { user },
          error
        } = await supabase.auth.getUser();

        if (error || user?.id !== userId || invalid) {
          throw new Error();
        }

        const sign = async (
          path: string | null,
          kind: string
        ) => {
          if (
            !path ||
            !path.startsWith(`${business.id}/${kind}/`) ||
            !/^[0-9a-f-]{36}\.webp$/.test(path.split("/").pop() ?? "")
          ) return null;

          const { data, error } = await supabase.storage
            .from("business-brand-images")
            .createSignedUrl(path, 300);

          return error ? null : data?.signedUrl ?? null;
        };

        const [logo, banner] = await Promise.all([
          sign(images.logo, "logos"),
          sign(images.banner, "banners")
        ]);

        if (live && !invalid && token === generation) {
          setPreview({ logo, banner });
        }
      } catch {
        if (live && token === generation) {
          setPreview({ logo: null, banner: null });
        }
      }
    };

    setPreview({ logo: null, banner: null });
    void refresh();

    const timer = window.setInterval(
      () => void refresh(),
      240000
    );

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_OUT" ||
        (session && session.user.id !== userId)
      ) {
        invalid = true;
        generation++;
        setPreview({ logo: null, banner: null });
      }
    });

    return () => {
      live = false;
      window.clearInterval(timer);
      subscription.unsubscribe();
    };
  }, [images.logo, images.banner, business.id, userId, supabase]);

  const paisWhatsApp = obtenerPaisTelefono(business.country_code);
  const prefijoWhatsApp = paisWhatsApp ? prefijosTelefono.get(paisWhatsApp) ?? "" : "";
  const banderaWhatsApp = paisWhatsApp && /^[A-Z]{2}$/.test(paisWhatsApp)
    ? String.fromCodePoint(...Array.from(paisWhatsApp, c => 127397 + c.charCodeAt(0)))
    : "";

  const [form, setForm] = useState<Record<string, string>>(() => ({
    name: business.name,
    category_id: business.category_id ?? "",
    primary_color: business.primary_color,
    background_color: initial("background_color", "#09090B"),
    text_color: initial("text_color", "#FFFFFF"),
    card_frame: initial("card_frame", "elegante"),
    slogan: initial("slogan"),
    description: initial("description"),
    address: initial("address"),
    city: initial("city"),
    commercial_email: initial("commercial_email"),
    phone: initial("phone"),
    whatsapp: mostrarWhatsAppGuardado(initial("whatsapp"), paisWhatsApp, prefijoWhatsApp),
    ...Object.fromEntries(
      links.map(([key]) => [key, initial(key)])
    )
  }));

  const [hours, setHours] = useState<Record<string, Day>>(() =>
    Object.fromEntries(
      days.map(day => {
        const raw = settings?.opening_hours as
          Record<string, Partial<Day>> | undefined;

        const d = raw?.[day];

        return [
          day,
          {
            open: d?.open === true,
            from: typeof d?.from === "string" ? d.from : "09:00",
            to: typeof d?.to === "string" ? d.to : "18:00"
          }
        ];
      })
    )
  );

  // Las imágenes tienen su propio flujo protegido y se persisten inmediatamente.
  // Esta referencia conserva exclusivamente los últimos valores confirmados del formulario.
  const [guardado, setGuardado] = useState(() => ({ form, hours }));
  const hayCambios = Object.keys(form).some(k => form[k] !== guardado.form[k]) ||
    days.some(d => hours[d].open !== guardado.hours[d].open ||
      hours[d].from !== guardado.hours[d].from || hours[d].to !== guardado.hours[d].to);

  function descartarCambios() {
    if (lock.current || busy || !hayCambios) return;
    setForm({ ...guardado.form });
    setHours(Object.fromEntries(days.map(d => [d, { ...guardado.hours[d] }])));
    setMessage("Cambios del formulario descartados. Las imágenes guardadas se mantienen.");
  }

  const change = (key: string, value: string) =>
    setForm(old => ({ ...old, [key]: value }));

  const field = (
    key: string,
    label: string,
    type = "text",
    maxLength = 2048
  ) => {
    const Icon = iconosCampo[key] ?? LinkIcon;
    return (
    <label
      key={key}
      style={{ display: "block", marginBottom: 16 }}
    >
      <span className="fp-field-label"><Icon size={15} aria-hidden="true" />{local(label)}</span>

      <input
        style={fieldStyle}
        type={type}
        value={form[key] ?? ""}
        maxLength={maxLength}
        disabled={busy}
        onChange={e => change(key, e.target.value)}
      />
    </label>
    );
  };

  function diaVisible(day: string) {
    return new Intl.DateTimeFormat(obtenerLocale(idioma), { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + days.indexOf(day))));
  }

  async function save() {
    if (lock.current) return;

    if (!form.name.trim() || form.name.trim().length > 120) {
      setTab(0);
      setMessage("Escribe un nombre válido.");
      return;
    }

    if (
      ["primary_color", "background_color", "text_color"]
        .some(k => !/^#[0-9a-f]{6}$/i.test(form[k]))
    ) {
      setTab(0);
      setMessage("Revisa los colores HEX.");
      return;
    }

    if (
      Object.values(hours).some(d =>
        d.open &&
        (
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.from) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.to) ||
          d.from >= d.to
        )
      )
    ) {
      setTab(2);
      setMessage("Revisa los horarios de apertura y cierre.");
      return;
    }

    const city = form.city.trim();
    const commercialEmail = form.commercial_email.trim();

    // WhatsApp es opcional. Si se informa, debe ser compatible con el
    // indicativo registrado; el servidor recibe únicamente dígitos.
    const whatsappIngresado = form.whatsapp.trim();
    const whatsappValidado = validarWhatsAppComercial(
      whatsappIngresado, paisWhatsApp, prefijoWhatsApp
    );
    let whatsappGuardar = whatsappIngresado;
    let whatsappVisible = form.whatsapp;
    if (prefijoWhatsApp) {
      if (whatsappIngresado && !whatsappValidado) {
        setTab(1);
        setMessage("Revisa el número de WhatsApp del negocio.");
        return;
      }
      whatsappGuardar = whatsappValidado?.whatsapp ?? "";
      whatsappVisible = whatsappValidado?.nacional ?? "";
    } else {
      // Sin país reconocido se conserva exactamente el dato anterior.
      // El campo se deshabilita para no adivinar un país.
      whatsappGuardar = guardado.form.whatsapp;
      whatsappVisible = guardado.form.whatsapp;
    }


    if (city.length > 120 || /[\x00-\x1F\x7F-\x9F]/.test(city)) {
      setTab(1);
      setMessage("Revisa la ciudad.");
      return;
    }

    if (
      commercialEmail &&
      (commercialEmail.length > 254 ||
        !/^[^\s\x00-\x1F\x7F-\x9F@<>]+@[^\s\x00-\x1F\x7F-\x9F@<>]+\.[^\s\x00-\x1F\x7F-\x9F@<>]+$/.test(commercialEmail))
    ) {
      setTab(1);
      setMessage("Revisa el correo comercial.");
      return;
    }

    for (const [key, label] of links) {
      if (!form[key].trim()) continue;

      try {
        const u = new URL(form[key].trim());

        if (u.protocol !== "https:" || u.username || u.password) {
          throw new Error();
        }
      } catch {
        setTab(key === "google_maps_url" ? 1 : 3);
        setMessage(`Revisa el enlace HTTPS de ${label}.`);
        return;
      }
    }

    lock.current = true;
    setBusy(true);
    setMessage("");

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || user?.id !== userId) {
        throw new Error("La sesión cambió. Actualiza la página.");
      }

      const { data, error } = await supabase.rpc(
        "guardar_identidad_comercial_segura",
        {
          p_business_id: business.id,
          p_expected_user_id: userId,
          p_datos: {
            ...form,
            city,
            commercial_email: commercialEmail,
            whatsapp: whatsappGuardar,
            opening_hours: hours
          }
        }
      );

      if (error || data !== true) {
        throw new Error(
          "No se pudo guardar la configuración. Revisa los datos o tu acceso."
        );
      }

      setNombreGuardado(form.name.trim());
      setForm(old => ({ ...old, city, commercial_email: commercialEmail, whatsapp: whatsappVisible }));
      setGuardado({ form: { ...form, city, commercial_email: commercialEmail, whatsapp: whatsappVisible }, hours: Object.fromEntries(days.map(d => [d, { ...hours[d] }])) });
      notificarIdentidadComercial();

      setMessage("Configuración guardada correctamente.");
      setTab(5);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "No se pudo guardar."
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      className="fp-business-editor"
      style={{
        border: "1px solid var(--fp-border, #334155)",
        borderRadius: 24,
        padding: "clamp(16px, 3vw, 32px)",
        marginTop: 24,
        background: "var(--fp-surface, #0F172A)",
        color: "var(--fp-text, #F8FAFC)"
      }}
    >
      <style>{`
        .fp-business-editor label {
          font-size: 14px;
          font-weight: 600;
          color: var(--fp-text, #E2E8F0);
        }

        .fp-business-editor input:not([type=checkbox]):not([type=color]):not([type=file]),
        .fp-business-editor select,
        .fp-business-editor textarea {
          margin-top: 8px;
          font: inherit;
          min-height: 44px;
        }

        .fp-business-editor button {
          font: inherit;
          font-weight: 600;
          min-height: 42px;
          transition: border-color .15s, background .15s;
        }

        .fp-business-editor button:hover:not(:disabled) {
          border-color: #2DD4BF !important;
        }

        .fp-business-editor :focus-visible {
          outline: 2px solid #2DD4BF;
          outline-offset: 3px;
        }

        .fp-business-editor button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .fp-business-editor input[type=checkbox] {
          accent-color: #14B8A6;
        }

        .fp-business-editor input[type=color] {
          width: 52px;
          height: 44px;
          padding: 3px;
          border: 1px solid var(--fp-border, #475569);
          border-radius: 10px;
          background: var(--fp-field, #111827);
          cursor: pointer;
        }

        .fp-business-editor .fp-tabs {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 8px;
        }

        .fp-business-editor .fp-tabs button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-size: 13px;
        }

        .fp-business-editor .fp-colors {
          display: grid;
          grid-template-columns: repeat(auto-fit,minmax(min(155px,100%),1fr));
          gap: 12px;
        }

        .fp-business-editor .fp-colors > div {
          background: var(--fp-surface-alt, #1E293B);
          padding: 14px;
          border-radius: 14px;
          border: 1px solid var(--fp-border, #334155);
        }

        .fp-business-editor .fp-colors label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .fp-business-editor h2 {
          font-size: 24px;
          font-weight: 700;
          margin: 0 0 8px;
        }

        .fp-business-editor p {
          line-height: 1.6;
        }

        .fp-business-editor { container-type: inline-size; }
        .fp-business-editor .fp-editor-grid {
          display: grid;
          grid-template-columns: minmax(0,1.45fr) minmax(0,1fr);
          gap: 18px;
          align-items: start;
        }
        .fp-business-editor .fp-editor-grid.fp-wide { grid-template-columns: minmax(0,1fr); }
        .fp-business-editor .fp-edit-area, .fp-business-editor .fp-preview-area {
          min-width: 0;
          padding: 16px;
          border: 1px solid var(--fp-border, #334155);
          border-radius: 16px;
          background: var(--fp-surface-alt, #1E293B);
          overflow-wrap: anywhere;
        }
        .fp-business-editor .fp-section-title, .fp-business-editor .fp-field-label {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .fp-business-editor .fp-section-title {
          margin: 0 0 18px;
          font-size: 17px;
          font-weight: 700;
        }
        .fp-business-editor .fp-field-label svg, .fp-business-editor .fp-section-title svg { flex-shrink: 0; color: #14B8A6; }
        .fp-business-editor .fp-preview-card { max-width: 460px; margin: 0 auto; overflow-wrap: anywhere; }
        .fp-business-editor .fp-preview-card h2 { font-size: 20px; margin: 12px 0 6px; }
        .fp-business-editor .fp-preview-card p { margin: 6px 0; }
        .fp-business-editor .fp-preview-card .fp-contact-chip {
          display: inline-flex; align-items: center; gap: 5px;
          border: 1px solid currentColor; border-radius: 99px; font-size: 12px;
          padding: 5px 9px; max-width: 100%; overflow-wrap: anywhere;
        }
        .fp-business-editor .fp-actions {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
          margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--fp-border, #334155);
        }
        @container (max-width: 690px) {
          .fp-business-editor .fp-editor-grid { grid-template-columns: minmax(0,1fr); }
          .fp-business-editor .fp-tabs { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }
        @media (max-width: 860px) {
          .fp-business-editor .fp-editor-grid { grid-template-columns: minmax(0,1fr); }
        }
        @media (max-width: 480px) {
          .fp-business-editor .fp-tabs {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }
        }
      `}</style>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 24
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: "#134E4A",
            color: "#5EEAD4",
            display: "grid",
            placeItems: "center",
            flexShrink: 0
          }}
        >
          <Store size={24} />
        </div>

        <div>
          <h2>{nombreGuardado}</h2>

          <p
            style={{
              margin: 0,
              color: "var(--fp-muted, #94A3B8)",
              fontSize: 14
            }}
          >
            {t("configurarIdentidad")}
          </p>
        </div>
      </div>

      <nav
        className="fp-tabs"
        aria-label={t("configuracionComercial")}
        style={{ marginBottom: 24 }}
      >
        {tabs.map((label, i) => {
          const Icon = tabIcons[i];

          return (
            <button
              key={label}
              type="button"
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
              style={{
                ...buttonStyle,
                background:
                  tab === i ? "#115E59" : "var(--fp-surface-alt, #1E293B)",
                color:
                  tab === i ? "#FFFFFF" : "var(--fp-text, #F8FAFC)",
                borderColor:
                  tab === i ? "#2DD4BF" : "var(--fp-border, #334155)"
              }}
            >
              <Icon size={17} aria-hidden="true" />
              {local(label)}
            </button>
          );
        })}
      </nav>

      <fieldset
        disabled={busy}
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
      >
        <div className={`fp-editor-grid${tab >= 4 ? " fp-wide" : ""}`}>
          <div className="fp-edit-area" hidden={tab === 5}>
            <h3 className="fp-section-title">
              {(() => { const Icon = tabIcons[tab]; return <Icon size={20} aria-hidden="true" />; })()}
              {local(tabs[tab])}
            </h3>
        {tab === 0 && (
          <>
            {field("name", "Nombre del negocio", "text", 120)}
            {field("slogan", "Lema", "text", 160)}

            <label>
              <span className="fp-field-label"><Tag size={15} aria-hidden="true" />{t("categoria")}</span>

              <select
                style={fieldStyle}
                value={form.category_id}
                onChange={e => change("category_id", e.target.value)}
              >
                <option value="">{t("sinCategoria")}</option>

                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {Object.prototype.hasOwnProperty.call(
                      nombresCategoria,
                      c.name
                    )
                      ? (
                        nombresCategoria[c.name][
                          ["ES", "EN", "PT", "FR", "IT"]
                            .indexOf(String(idioma).toUpperCase())
                        ] ?? c.name
                      )
                      : c.name}
                  </option>
                ))}
              </select>
            </label>

            <div
              className="fp-colors"
              style={{ marginTop: 20 }}
            >
              {[
                ["primary_color", "Color principal"],
                ["background_color", "Fondo"],
                ["text_color", "Texto"]
              ].map(([key, label]) => (
                <div key={key} style={{ marginBottom: 16 }}>
                  <label>
                    {local(label)}

                    <input
                      aria-label={local(label)}
                      type="color"
                      value={hex(form[key], "#2563EB")}
                      onChange={e => change(key, e.target.value)}
                    />
                  </label>

                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      flexWrap: "wrap",
                      marginTop: 12
                    }}
                  >
                    {[
                      "#111827", "#2563EB", "#14B8A6",
                      "#F5B942", "#FFFFFF", "#09090B"
                    ].map(color => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`${local(label)}: ${color}`}
                        aria-pressed={
                          form[key].toLowerCase() === color.toLowerCase()
                        }
                        onClick={() => change(key, color)}
                        style={{
                          background: color,
                          width: 24,
                          height: 24,
                          minHeight: 24,
                          padding: 0,
                          borderRadius: "50%",
                          border:
                            form[key].toLowerCase() === color.toLowerCase()
                              ? "2px solid #2DD4BF"
                              : "1px solid #64748B"
                        }}
                      />
                    ))}
                  </div>

                  <input
                    aria-label={`${local(label)} HEX`}
                    style={fieldStyle}
                    maxLength={7}
                    value={form[key]}
                    onChange={e => change(key, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <label>
              <span className="fp-field-label"><ImageIcon size={15} aria-hidden="true" />{t("marcoTarjeta")}</span>

              <select
                style={fieldStyle}
                value={form.card_frame}
                onChange={e => change("card_frame", e.target.value)}
              >
                <option value="elegante">{t("elegante")}</option>
                <option value="moderno">{t("moderno")}</option>
                <option value="sin_marco">{t("sinMarco")}</option>
              </select>
            </label>
          </>
        )}

        <div hidden={tab !== 0}>
          <BibliotecaIdentidadComercial
            key={`${business.id}-${libraryVersion}`}
            businessId={business.id}
            userId={userId}
            logo={images.logo}
            banner={images.banner}
            onChange={(logo, banner) =>
              setImages(old =>
                old.logo === logo && old.banner === banner
                  ? old
                  : { logo, banner }
              )
            }
          />
        </div>

        {tab === 1 && (
          <>
            <label>
              <span className="fp-field-label"><FileText size={15} aria-hidden="true" />{t("descripcion")}</span>

              <textarea
                style={fieldStyle}
                rows={4}
                maxLength={2000}
                value={form.description}
                onChange={e => change("description", e.target.value)}
              />
            </label>

            {field("address", "Dirección", "text", 300)}
            {field("city", "Ciudad", "text", 120)}
            {field("commercial_email", "Correo comercial", "email", 254)}
            <p style={{ fontSize: 12, color: "var(--fp-muted, #94A3B8)", marginTop: -8, marginBottom: 16 }}>
              {local("Opcional. Correo de contacto público del negocio; no uses el correo privado de tu cuenta.")}
            </p>
            {field("phone", "Teléfono", "tel", 40)}
            <label style={{ display: "block", marginBottom: 16 }}>
              <span className="fp-field-label">
                <MessageCircle size={15} aria-hidden="true" />WhatsApp
              </span>
              <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
                <span
                  aria-label={local("Indicativo del país")}
                  style={{
                    ...fieldStyle, width: "auto", flex: "0 0 auto",
                    display: "flex", alignItems: "center", fontWeight: 600,
                    whiteSpace: "nowrap"
                  }}
                >
                  {paisWhatsApp ? `${banderaWhatsApp} ${prefijoWhatsApp}` : "—"}
                </span>
                <input
                  style={{ ...fieldStyle, minWidth: 0, flex: "1 1 0" }}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  aria-label={local("Número de WhatsApp")}
                  placeholder={local("Número de WhatsApp")}
                  maxLength={40}
                  disabled={busy || !prefijoWhatsApp}
                  value={form.whatsapp}
                  onChange={e => change("whatsapp", e.target.value)}
                  onBlur={() => {
                    const n = validarWhatsAppComercial(form.whatsapp, paisWhatsApp, prefijoWhatsApp);
                    if (n?.nacional && n.nacional !== form.whatsapp) change("whatsapp", n.nacional);
                  }}
                />
              </div>
              <small style={{ display: "block", marginTop: 6, color: "var(--fp-muted, #94A3B8)" }}>
                {local(prefijoWhatsApp
                  ? "Escribe solo el número, sin el indicativo."
                  : "No se pudo identificar el indicativo del país registrado.")}
              </small>
            </label>
            {field("google_maps_url", "Google Maps", "url")}
          </>
        )}

        {tab === 2 && days.map(day => (
          <div
            key={day}
            style={{
              padding: "12px 0",
              borderBottom: "1px solid var(--fp-border, #27272A)"
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={hours[day].open}
                onChange={e =>
                  setHours(old => ({
                    ...old,
                    [day]: {
                      ...old[day],
                      open: e.target.checked
                    }
                  }))
                }
              />

              {" "}

              {new Intl.DateTimeFormat(obtenerLocale(idioma), {
                weekday: "long",
                timeZone: "UTC"
              }).format(
                new Date(Date.UTC(2024, 0, 1 + days.indexOf(day)))
              )}
            </label>

            {hours[day].open && (
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  flexWrap: "wrap"
                }}
              >
                {(["from", "to"] as const).map(k => (
                  <label key={k}>
                    {local(k === "from" ? "Apertura" : "Cierre")}

                    <input
                      style={fieldStyle}
                      type="time"
                      value={hours[day][k]}
                      onChange={e =>
                        setHours(old => ({
                          ...old,
                          [day]: {
                            ...old[day],
                            [k]: e.target.value
                          }
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}

        {tab === 3 &&
          links
            .filter(([key]) => key !== "google_maps_url")
            .map(([key, label]) => field(key, label, "url"))
        }

        {tab === 4 && (
          <>
            <input
              ref={logoInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = "";

                if (file) void uploadQRLogo(file);
              }}
            />

            <CartelQRComercial
              businessId={business.id}
              userId={userId}
              brandColors={{
                primary: guardado.form.primary_color,
                background: guardado.form.background_color,
                text: guardado.form.text_color
              }}
              name={nombreGuardado}
              logoUrl={preview.logo}
              onUploadLogo={() => {
                if (!lock.current) logoInput.current?.click();
              }}
            />

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 12 }}>
              <a
                href={"https://fidelizapro.vercel.app/negocio/" + encodeURIComponent(business.id) + "?vista=publica"}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...buttonStyle, display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, boxSizing: "border-box", textDecoration: "none", fontWeight: 600 }}
              >
                <Eye size={17} aria-hidden="true" />{local("Abrir vista pública")}
              </a>
              <button
                type="button"
                style={buttonStyle}
                onClick={() => setTab(0)}
              >
                {local("Elegir logo existente en la biblioteca")}
              </button>
            </div>

            <p>
              {local(
                "El logo nuevo se guardará en la biblioteca y se activará también como logo del negocio."
              )}
            </p>
          </>
        )}

          </div>
        {tab !== 4 && (
          <aside className="fp-preview-area">
            <h3 className="fp-section-title"><Eye size={20} aria-hidden="true" />{local("Vista previa en vivo")}</h3>
          <div className="fp-preview-card"
            style={{
              background: hex(form.background_color, "#09090B"),
              color: hex(form.text_color, "#FFFFFF"),
              border:
                form.card_frame === "sin_marco"
                  ? "none"
                  : `2px solid ${hex(form.primary_color, "#2563EB")}`,
              borderRadius: form.card_frame === "elegante" ? 24 : 12,
              padding: 16,
              textAlign: "center"
            }}
          >
            {preview.banner && (
              <img
                src={preview.banner}
                alt={t("bannerNegocio")}
                style={{
                  width: "100%",
                  height: 160,
                  objectFit: "cover",
                  borderRadius: 12
                }}
              />
            )}

            <div
              style={{
                margin: preview.banner ? "-36px auto 0" : "0 auto",
                position: "relative",
                overflow: "hidden",
                width: 72,
                height: 72,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                background: hex(form.primary_color, "#2563EB"),
                color: "#fff",
                fontSize: 32
              }}
            >
              {preview.logo ? (
                <img
                  src={preview.logo}
                  alt={t("logoNegocio")}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover"
                  }}
                />
              ) : (
                form.name.slice(0, 1).toUpperCase()
              )}
            </div>

            <h2>{form.name}</h2>
            <p>{form.slogan}</p>
            {categories.filter(c => c.id === form.category_id).map(c => (
              <p key={c.id} style={{ fontSize: 12 }}><Tag size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "middle" }} /> {Object.prototype.hasOwnProperty.call(nombresCategoria, c.name) ? (nombresCategoria[c.name][["ES", "EN", "PT", "FR", "IT"].indexOf(String(idioma).toUpperCase())] ?? c.name) : c.name}</p>
            ))}
            <p>{form.description}</p>
            <p>{form.address}</p>
            {form.city.trim() && <p><MapPin size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "middle" }} /> {form.city}</p>}
            {form.commercial_email.trim() && <p style={{ overflowWrap: "anywhere" }}><Mail size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "middle" }} /> {form.commercial_email}</p>}
            {form.phone && <p><Phone size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "middle" }} /> {form.phone}</p>}
            <div style={{ marginTop: 16, textAlign: "left" }}>
              <h4 className="fp-field-label" style={{ color: "inherit", margin: "0 0 8px" }}><CalendarDays size={16} aria-hidden="true" />{local("Horarios de atención")}</h4>
              {days.filter(d => hours[d].open).length ? days.filter(d => hours[d].open).map(d => (
                <div key={d} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 6, fontSize: 12 }}>
                  <span>{diaVisible(d)}</span><span>{hours[d].from} – {hours[d].to}</span>
                </div>
              )) : <p style={{ fontSize: 12 }}>{local("No configurados")}</p>}
            </div>
            {(form.whatsapp || form.phone || form.commercial_email.trim() || links.some(([key]) => form[key]?.trim())) && (
              <div style={{ marginTop: 14 }}>
                <h4 style={{ margin: "0 0 8px" }}>{local("Contacto y redes")}</h4>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
                  {form.whatsapp && <span className="fp-contact-chip"><MessageCircle size={13} aria-hidden="true" />WhatsApp</span>}
                  {form.phone && <span className="fp-contact-chip"><Phone size={13} aria-hidden="true" />{t("telefono")}</span>}
                  {form.commercial_email.trim() && <span className="fp-contact-chip"><Mail size={13} aria-hidden="true" />{local("Correo comercial")}</span>}
                  {links.filter(([key]) => form[key]?.trim()).map(([key,label]) => (
                    <span className="fp-contact-chip" key={key}><LinkIcon size={13} aria-hidden="true" />{local(label)}</span>
                  ))}
                </div>
              </div>
            )}
            <p style={{ fontSize: 12, marginTop: 16 }}>
              {local(
                "Vista previa de identidad comercial. Los cambios de imágenes se guardan al seleccionarlas."
              )}
            </p>
          </div>
          </aside>
        )}
        </div>
      </fieldset>

      <div className="fp-actions">
        <div>
          <div role="status" className="fp-field-label" style={{ color: hayCambios ? "#F5B942" : "var(--fp-muted, #94A3B8)", fontSize: 13 }}>
            {hayCambios ? <Clock size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
            {local(hayCambios ? "Cambios sin guardar" : "Sin cambios pendientes")}
          </div>
          <p style={{ fontSize: 12, color: "var(--fp-muted, #94A3B8)", maxWidth: 430, margin: "6px 0" }}>
            {local("Los logos y banners se guardan al seleccionarlos. Descartar solo restaura los datos del formulario y los horarios.")}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button type="button" disabled={busy || !hayCambios} onClick={descartarCambios} style={{ ...buttonStyle, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Undo2 size={16} aria-hidden="true" />{local("Descartar cambios")}
          </button>
      <button
        type="button"
        disabled={busy}
        onClick={save}
        style={{
          ...buttonStyle,
          background: "#0F766E",
          color: "#FFFFFF",
          borderColor: "#14B8A6",
          display: "inline-flex",
          alignItems: "center",
          gap: 8
        }}
      >
        <Save size={18} aria-hidden="true" />
        {t(busy ? "guardando" : "guardarCambios")}
      </button>
        </div>
      </div>

      <p role="status" aria-live="polite">
        {mensajeVisible(message)}
      </p>
    </section>
  );
}
