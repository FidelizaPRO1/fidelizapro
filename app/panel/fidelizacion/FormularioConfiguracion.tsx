"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guardarConfiguracionAutorizada } from "./AccionesReglasAutorizadas";

// NEG-38.4.3.4.2.3.3 — configuración de fidelización autorizada.
import { useIdiomaPanel } from "../EstructuraPanel";

type Regla = { id: string; name: string; rule_type: string; is_active: boolean };
type Props = { negocioId: string; usuarioId: string; modalidadActual: string; reglaGeneralActual: string | null; puntosGeneralesActuales: number; reglas: Regla[] };
const textos = {
 general_only: ["Solo saldo general", "General balance only", "Apenas saldo geral", "Solde général uniquement", "Solo saldo generale"],
 general_only_desc: ["Acumula puntos en el saldo general del cliente.", "Earn points in the customer's general balance.", "Acumula pontos no saldo geral do cliente.", "Cumule des points sur le solde général du client.", "Accumula punti nel saldo generale del cliente."],
 single: ["Un programa por operación", "One program per transaction", "Um programa por operação", "Un programme par opération", "Un programma per operazione"],
 single_desc: ["Permite seleccionar un programa de fidelización.", "Allows selection of one loyalty program.", "Permite selecionar um programa de fidelidade.", "Permet de sélectionner un programme de fidélité.", "Consente di selezionare un programma fedeltà."],
 multiple_programs: ["Varios programas por operación", "Multiple programs per transaction", "Vários programas por operação", "Plusieurs programmes par opération", "Più programmi per operazione"],
 multiple_programs_desc: ["Permite acumular en varios programas elegibles.", "Allows earning in multiple eligible programs.", "Permite acumular em vários programas elegíveis.", "Permet de cumuler dans plusieurs programmes éligibles.", "Consente di accumulare in più programmi idonei."],
 general_and_programs: ["Saldo general y programas", "General balance and programs", "Saldo geral e programas", "Solde général et programmes", "Saldo generale e programmi"],
 general_and_programs_desc: ["Combina puntos generales y programas elegibles.", "Combines general points and eligible programs.", "Combina pontos gerais e programas elegíveis.", "Combine les points généraux et les programmes éligibles.", "Combina punti generali e programmi idonei."],
 invalida: ["Selecciona una modalidad válida.", "Select a valid mode.", "Selecione uma modalidade válida.", "Sélectionnez un mode valide.", "Seleziona una modalità valida."],
 reglaInvalida: ["Selecciona una regla activa y una cantidad válida de puntos.", "Select an active rule and a valid number of points.", "Selecione uma regra ativa e uma quantidade válida de pontos.", "Sélectionnez une règle active et un nombre de points valide.", "Seleziona una regola attiva e un numero valido di punti."],
 confirmar: ["¿Confirmas guardar esta configuración?", "Confirm saving these settings?", "Confirma salvar esta configuração?", "Confirmez-vous l’enregistrement de cette configuration ?", "Confermi il salvataggio di questa configurazione?"],
 sesion: ["La sesión cambió. Actualiza la página.", "Your session changed. Refresh the page.", "A sessão mudou. Atualize a página.", "La session a changé. Actualisez la page.", "La sessione è cambiata. Aggiorna la pagina."],
 integral: ["No se pudo confirmar el guardado integral. Actualiza la página y verifica la configuración.", "Could not confirm the complete save. Refresh the page and verify the settings.", "Não foi possível confirmar o salvamento integral. Atualize a página e verifique a configuração.", "Impossible de confirmer l’enregistrement complet. Actualisez la page et vérifiez la configuration.", "Impossibile confermare il salvataggio completo. Aggiorna la pagina e verifica la configurazione."],
 exito: ["Configuración guardada correctamente.", "Settings saved successfully.", "Configuração salva com sucesso.", "Configuration enregistrée avec succès.", "Configurazione salvata correttamente."],
 fallo: ["No se pudo confirmar el guardado.", "Could not confirm the save.", "Não foi possível confirmar o salvamento.", "Impossible de confirmer l’enregistrement.", "Impossibile confermare il salvataggio."],
 titulo: ["Modalidades de acumulación", "Earning modes", "Modalidades de acúmulo", "Modes de cumul", "Modalità di accumulo"],
 descripcion: ["Selecciona cómo acumularán puntos y beneficios tus clientes.", "Choose how your customers earn points and benefits.", "Escolha como seus clientes acumularão pontos e benefícios.", "Choisissez comment vos clients cumuleront des points et des avantages.", "Scegli come i clienti accumuleranno punti e vantaggi."],
 saldo: ["Configuración del saldo general", "General balance settings", "Configuração do saldo geral", "Configuration du solde général", "Configurazione del saldo generale"],
 regla: ["Regla de acumulación", "Earning rule", "Regra de acúmulo", "Règle de cumul", "Regola di accumulo"],
 seleccionar: ["Seleccionar regla activa", "Select an active rule", "Selecionar regra ativa", "Sélectionner une règle active", "Seleziona una regola attiva"],
 sinReglas: ["Primero debes crear y activar una regla compatible con el saldo general.", "First create and activate a rule compatible with the general balance.", "Primeiro crie e ative uma regra compatível com o saldo geral.", "Créez et activez d’abord une règle compatible avec le solde général.", "Crea e attiva prima una regola compatibile con il saldo generale."],
 puntos: ["Puntos por operación elegible", "Points per eligible transaction", "Pontos por operação elegível", "Points par opération éligible", "Punti per operazione idonea"],
 guardando: ["Guardando configuración...", "Saving settings...", "Salvando configuração...", "Enregistrement en cours...", "Salvataggio in corso..."],
 guardar: ["Guardar configuración", "Save settings", "Salvar configuração", "Enregistrer la configuration", "Salva configurazione"],
} as const;
type Clave = keyof typeof textos;
const modalidades = ["general_only", "single", "multiple_programs", "general_and_programs"] as const;
const tiposSaldoGeneral = ["purchase_amount", "eligible_service", "confirmed_purchase", "confirmed_visit"];

export default function FormularioConfiguracion({ negocioId, usuarioId, modalidadActual, reglaGeneralActual, puntosGeneralesActuales, reglas }: Props) {
  const idioma = useIdiomaPanel();
  const indice = Math.max(0, ["es", "en", "pt", "fr", "it"].indexOf(idioma.toLowerCase()));
  const t = (clave: Clave) => textos[clave][indice];
  const [supabase] = useState(() => createClient());
  const [modalidad, setModalidad] = useState(modalidadActual);
  const [reglaGeneral, setReglaGeneral] = useState(reglaGeneralActual || "");
  const [puntos, setPuntos] = useState(String(puntosGeneralesActuales));
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<Clave | "">("");
  const [error, setError] = useState<Clave | "">("");
  const reglasElegibles = reglas.filter(regla => regla.is_active && tiposSaldoGeneral.includes(regla.rule_type));
  const utilizaSaldoGeneral = modalidad === "general_only" || modalidad === "general_and_programs";
  async function guardarConfiguracion() {
    if (ocupado) return;
    setMensaje(""); setError("");
    if (!modalidades.some(opcion => opcion === modalidad)) { setError("invalida"); return; }
    const cantidad = Number(puntos);
    if (utilizaSaldoGeneral && (!reglasElegibles.some(regla => regla.id === reglaGeneral) || !Number.isSafeInteger(cantidad) || cantidad <= 0 || cantidad > 2147483647)) { setError("reglaInvalida"); return; }
    if (!window.confirm(t("confirmar"))) return;
    setOcupado(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user || user.id !== usuarioId) { setError("sesion"); return; }
      const resultado = await guardarConfiguracionAutorizada({
        p_business_id: negocioId,
        p_expected_user_id: usuarioId,
        p_mode: modalidad,
        p_rule_id: utilizaSaldoGeneral ? reglaGeneral : null,
        p_points_per_operation: utilizaSaldoGeneral ? cantidad : null,
      });
      if (resultado.error || !resultado.data || resultado.data.status !== "saved" || resultado.data.business_id !== negocioId || resultado.data.mode !== modalidad || resultado.data.general_points_configured !== utilizaSaldoGeneral) { setError("integral"); return; }
      const { data: { user: usuarioFinal }, error: errorFinal } = await supabase.auth.getUser();
      if (errorFinal || !usuarioFinal || usuarioFinal.id !== usuarioId) { setError("sesion"); return; }
      setMensaje("exito");
    } catch { setError("fallo"); } finally { setOcupado(false); }
  }
  return (
    <section style={{ background: "light-dark(#FFFFFF, #1F2937)", border: "1px solid var(--fp-border)", color: "var(--fp-text)", borderRadius: "16px", padding: "24px", marginTop: "24px" }}>
      <h3 style={{ fontSize: "22px" }}>{t("titulo")}</h3>
      <p style={{ color: "var(--fp-muted)" }}>{t("descripcion")}</p>
      <fieldset disabled={ocupado} style={{ border: "none", padding: 0, margin: "20px 0", display: "grid", gap: "12px" }}>
        {modalidades.map(opcion => (
          <label key={opcion} style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "16px", borderRadius: "12px", cursor: "pointer", background: "light-dark(#F1F5F9, #111827)", border: modalidad === opcion ? "2px solid #14B8A6" : "1px solid var(--fp-border)" }}>
            <input type="radio" name={`modalidad-${negocioId}`} value={opcion} checked={modalidad === opcion} onChange={() => setModalidad(opcion)} style={{ accentColor: "#14B8A6", marginTop: "4px" }} />
            <div><strong>{t(opcion)}</strong><p style={{ color: "var(--fp-muted)", fontSize: "14px", marginBottom: 0 }}>{t(`${opcion}_desc`)}</p></div>
          </label>
        ))}
      </fieldset>
      {utilizaSaldoGeneral && (
        <fieldset disabled={ocupado} style={{ background: "light-dark(#F1F5F9, #111827)", border: "1px solid var(--fp-border)", borderRadius: "12px", padding: "20px", marginBottom: "20px" }}>
          <legend style={{ color: "light-dark(#92400E, #F5B942)" }}>{t("saldo")}</legend>
          <label htmlFor={`regla-${negocioId}`} style={{ display: "block" }}>{t("regla")}</label>
          <select id={`regla-${negocioId}`} value={reglaGeneral} onChange={e => setReglaGeneral(e.target.value)} style={{ width: "100%", boxSizing: "border-box", background: "light-dark(#FFFFFF, #1F2937)", color: "var(--fp-text)", border: "1px solid var(--fp-border)", borderRadius: "8px", padding: "12px", margin: "10px 0 20px" }}>
            <option value="">{t("seleccionar")}</option>
            {reglasElegibles.map(regla => <option key={regla.id} value={regla.id}>{regla.name}</option>)}
          </select>
          {reglasElegibles.length === 0 && <p style={{ color: "light-dark(#92400E, #F5B942)" }}>{t("sinReglas")}</p>}
          <label htmlFor={`puntos-${negocioId}`} style={{ display: "block" }}>{t("puntos")}</label>
          <input id={`puntos-${negocioId}`} type="number" min="1" max="2147483647" step="1" value={puntos} onChange={e => setPuntos(e.target.value)} style={{ width: "100%", boxSizing: "border-box", background: "light-dark(#FFFFFF, #1F2937)", color: "var(--fp-text)", border: "1px solid var(--fp-border)", borderRadius: "8px", padding: "12px", marginTop: "10px" }} />
        </fieldset>
      )}
      {error && <p role="alert" style={{ color: "light-dark(#B91C1C, #FCA5A5)" }}>{t(error)}</p>}
      {mensaje && <p role="status" style={{ color: "light-dark(#047857, #6EE7B7)" }}>{t(mensaje)}</p>}
      <button type="button" disabled={ocupado || (utilizaSaldoGeneral && reglasElegibles.length === 0)} onClick={guardarConfiguracion} style={{ width: "100%", padding: "14px", border: "none", borderRadius: "10px", background: "#14B8A6", color: "#111827", fontWeight: "bold", cursor: ocupado ? "wait" : "pointer", opacity: ocupado ? 0.6 : 1 }}>{t(ocupado ? "guardando" : "guardar")}</button>
    </section>
  );
}
