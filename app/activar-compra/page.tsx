"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, LogOut, Mail, Moon, RefreshCw, ShieldCheck, Store, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Category = { id: string; name: string };
type Country = { code: string; name: string; default_currency_code: string | null };
type Currency = { code: string; name: string };
type Zone = { country_code: string; time_zone: string; is_default: boolean };
type Business = { id: string; name: string };
type Account = { id: string; email: string; confirmed: boolean };
type Mode = "new" | "existing" | "claimed";

const MESSAGES: Record<string, string> = {
  not_enabled: "La activación comercial aún no está habilitada. No necesitas volver a pagar.",
  sign_in_required: "Inicia sesión nuevamente para continuar.",
  verified_email_required: "Confirma tu correo electrónico antes de activar la compra.",
  purchase_unavailable: "No encontramos una compra disponible para esta cuenta. Verifica el código y que el correo sea exactamente el utilizado en Hotmart. Si acabas de pagar, espera unos minutos.",
  retry_later: "Espera al menos 15 segundos antes de volver a consultar.",
  business_information_required: "Completa los datos y selecciona una categoría, país, moneda y zona horaria disponibles.",
  invalid_registration_data: "Revisa los datos del formulario y el código de transacción.",
  business_unavailable: "El negocio no está disponible para esta activación. No hemos cambiado tu membresía.",
  verification_required: "Es necesario verificar nuevamente tu compra. Inténtalo otra vez.",
  purchase_review_required: "No se pudo confirmar la compra para activar el acceso. Requiere revisión. No vuelvas a pagar.",
  subscription_already_linked: "Esta suscripción ya está vinculada. Cada suscripción pertenece a un solo negocio.",
  verification_temporarily_unavailable: "Hotmart aún no ha confirmado la compra o el servicio está temporalmente ocupado. Intenta nuevamente en unos minutos.",
  activation_unavailable: "No pudimos completar la activación en este momento. Inténtalo más tarde; no vuelvas a pagar.",
};

export default function ActivarCompraPage() {
  const supabase = useMemo(() => createClient(), []);
  const [light, setLight] = useState(false);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<Account | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"info" | "error" | "success">("info");
  const [busy, setBusy] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [pending, setPending] = useState<Business[]>([]);
  const [mode, setMode] = useState<Mode>("new");
  const [transactionCode, setTransactionCode] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [currencyCode, setCurrencyCode] = useState("");
  const [timeZone, setTimeZone] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [done, setDone] = useState(false);
  const catalogRequest = useRef(0);

  const notify = useCallback((text: string, type: "info" | "error" | "success" = "info") => {
    setMessage(text);
    setMessageType(type);
  }, []);

  const refreshAccount = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || !data.user.email) {
        setAccount(null);
      } else {
        setAccount({ id: data.user.id, email: data.user.email, confirmed: Boolean(data.user.email_confirmed_at) });
      }
    } catch {
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const loadCatalogs = useCallback(async (userId: string) => {
    const requestId = ++catalogRequest.current;
    setCatalogLoading(true);
    setCatalogError(false);
    try {
      const [a, b, c, d, own] = await Promise.all([
        supabase.from("business_categories").select("id,name").eq("active", true).order("name"),
        supabase.from("regional_countries").select("code,name,default_currency_code").eq("is_active", true).order("name"),
        supabase.from("regional_currencies").select("code,name").eq("is_active", true).order("code"),
        supabase.from("regional_country_time_zones").select("country_code,time_zone,is_default").order("country_code").order("time_zone"),
        supabase.from("businesses").select("id,name").eq("owner_id", userId).eq("active", true).order("name"),
      ]);
      if (a.error || b.error || c.error || d.error || own.error || !a.data?.length || !b.data?.length || !c.data?.length || !d.data?.length) {
        throw new Error("catalogs");
      }
      const businesses: Business[] = own.data ?? [];
      let eligible: Business[] = [];
      if (businesses.length) {
        const { data, error } = await supabase.from("memberships")
          .select("business_id").in("business_id", businesses.map(item => item.id))
          .eq("status", "pending").eq("is_lifetime", false)
          .is("hotmart_transaction", null).is("current_period_start", null).is("current_period_end", null);
        if (error) throw new Error("memberships");
        const ids = new Set((data ?? []).map(item => item.business_id));
        eligible = businesses.filter(item => ids.has(item.id));
      }
      if (requestId !== catalogRequest.current) return;
      setCategories(a.data);
      setCountries(b.data);
      setCurrencies(c.data);
      setZones(d.data);
      setPending(eligible);
      if (eligible.length) {
        setMode("existing");
        setBusinessId(eligible[0].id);
      } else {
        setMode("new");
        setBusinessId("");
      }
    } catch {
      if (requestId !== catalogRequest.current) return;
      setCatalogError(true);
      setCategories([]); setCountries([]); setCurrencies([]); setZones([]); setPending([]);
    } finally {
      if (requestId === catalogRequest.current) setCatalogLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("confirmacion");
    if (status === "ok") notify("Correo confirmado. Continúa con la activación de tu compra.", "success");
    if (status === "error") {
      setAuthMode("login");
      notify("No fue posible iniciar sesión desde el enlace de confirmación. Intenta ingresar con tu correo y contraseña. Si el correo no está confirmado, solicita un nuevo enlace.", "info");
    }
    void refreshAccount();
  }, [refreshAccount, notify]);

  useEffect(() => {
    if (account?.confirmed) void loadCatalogs(account.id);
  }, [account?.id, account?.confirmed, loadCatalogs]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (authMode === "register") {
        const result = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: window.location.origin + "/activar-compra/confirmar",
          },
        });
        if (result.error) {
          notify("No se pudo completar el registro. Revisa los datos, o inicia sesión si ya tienes cuenta.", "error");
          return;
        }
        setPassword("");
        if (result.data.session && result.data.user?.email_confirmed_at) {
          await refreshAccount();
        } else {
          setAuthMode("login");
          notify("Si se registró tu cuenta, recibirás un correo de confirmación. Ábrelo en este mismo navegador y vuelve a esta pantalla. Si ya tienes cuenta, inicia sesión.", "success");
        }
      } else {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error || !result.data.session || !result.data.user) {
          notify("No pudimos iniciar sesión. Verifica el correo, la contraseña y la confirmación del correo.", "error");
          return;
        }
        setPassword("");
        await refreshAccount();
      }
    } catch {
      notify("El servicio no está disponible en este momento. Inténtalo nuevamente.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (busy || !email.trim()) { notify("Escribe primero tu correo de Hotmart.", "info"); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + "/activar-compra/confirmar" },
      });
      notify(error ? "No pudimos enviar otro enlace. Espera unos minutos." : "Si hay una confirmación pendiente, revisa tu correo.", error ? "error" : "success");
    } catch { notify("No pudimos enviar otro enlace. Inténtalo más tarde.", "error"); }
    finally { setBusy(false); }
  }

  async function changeAccount() {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) { notify("No pudimos cerrar esta sesión. Intenta nuevamente.", "error"); return; }
      catalogRequest.current++; setCatalogLoading(false); setCatalogError(false);
      setAccount(null); setAuthMode("login"); setEmail(""); setPassword(""); setName("");
      setTransactionCode(""); setBusinessName(""); setCategoryId(""); setCountryCode(""); setCurrencyCode(""); setTimeZone(""); setBusinessId("");
      setPending([]); setCategories([]); setCountries([]); setCurrencies([]); setZones([]);
      setDone(false); setMessage("");
    } catch { notify("No pudimos cerrar esta sesión. Intenta nuevamente.", "error"); }
    finally { setBusy(false); }
  }

  function selectCountry(value: string) {
    setCountryCode(value);
    const country = countries.find(item => item.code === value);
    const preferredCurrency = country?.default_currency_code ?? "";
    setCurrencyCode(currencies.some(item => item.code === preferredCurrency) ? preferredCurrency : "");
    const available = zones.filter(item => item.country_code === value);
    setTimeZone(available.find(item => item.is_default)?.time_zone ?? (available.length === 1 ? available[0].time_zone : ""));
  }

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !account?.confirmed) return;
    setBusy(true);
    setMessage("");
    try {
      const body = mode === "existing"
        ? { transactionCode: transactionCode.trim(), businessId }
        : mode === "claimed" ? { transactionCode: transactionCode.trim() }
        : { transactionCode: transactionCode.trim(), businessName: businessName.trim(), categoryId, countryCode, currencyCode, timeZone };
      const response = await fetch("/api/hotmart/activar", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true || !["activated","already_activated"].includes(result.code)) {
        notify(MESSAGES[result?.code] ?? MESSAGES.activation_unavailable, "error");
        return;
      }
      setDone(true);
      setTransactionCode("");
      notify("Tu compra está vinculada a tu negocio.", "success");
    } catch {
      notify(MESSAGES.activation_unavailable, "error");
    } finally { setBusy(false); }
  }

  const availableZones = zones.filter(item => item.country_code === countryCode);
  const canActivate = Boolean(transactionCode.trim()) && (
    mode === "claimed" || (mode === "existing" && !catalogLoading && !catalogError && pending.some(item => item.id === businessId))
    || (mode === "new" && !catalogLoading && !catalogError && businessName.trim().length >= 2 && categoryId && countryCode && currencyCode && timeZone)
  );

  return (
    <main className={"fp-activation" + (light ? " light" : "")}>
      <style>{CSS}</style>
      <div className="fp-wrap">
        <header className="fp-header">
          <Link href="/" className="fp-brand"><ShieldCheck size={29} /><span>Fideliza<strong>PRO</strong></span></Link>
          <button type="button" className="fp-icon" aria-label={light ? "Activar modo oscuro" : "Activar modo claro"} onClick={() => setLight(!light)}>{light ? <Moon size={20} /> : <Sun size={20} />}</button>
        </header>
        <section className="fp-hero">
          <div className="fp-emblem"><ShieldCheck size={30} /></div>
          <h1>Activa tu compra</h1>
          <p>Vincula tu suscripción de Hotmart con tu negocio.</p>
        </section>
        <div className="fp-steps" aria-label="Progreso de activación">
          <span className={account?.confirmed ? "complete" : "current"}>{account?.confirmed ? <CheckCircle2 size={18}/> : <Mail size={18}/>} Cuenta</span>
          <i />
          <span className={done ? "complete" : account?.confirmed ? "current" : ""}><Store size={18}/> Negocio</span>
          <i />
          <span className={done ? "current" : ""}><ShieldCheck size={18}/> Acceso</span>
        </div>
        <section className="fp-card">
          {message && <div role={messageType === "error" ? "alert" : "status"} className={"fp-notice " + messageType}>{message}</div>}
          {loading ? <p role="status" className="fp-muted">Verificando tu sesión…</p> : done ? (
            <div className="fp-done">
              <CheckCircle2 size={48} />
              <h2>¡Tu compra fue vinculada!</h2>
              <p>Continúa al panel de tu negocio para comenzar a utilizar FidelizaPRO.</p>
              <Link className="fp-primary" href="/panel">Ingresar a mi negocio <ArrowRight size={18}/></Link>
            </div>
          ) : !account ? (
            <>
              <div className="fp-tabs" aria-label="Tipo de acceso">
                <button type="button" aria-pressed={authMode === "register"} onClick={() => { setAuthMode("register"); setMessage(""); setPassword(""); }} disabled={busy}>Crear cuenta</button>
                <button type="button" aria-pressed={authMode === "login"} onClick={() => { setAuthMode("login"); setMessage(""); setPassword(""); }} disabled={busy}>Iniciar sesión</button>
              </div>
              <p className="fp-muted">Utiliza exactamente el correo electrónico con el que compraste en Hotmart.</p>
              <form onSubmit={authenticate}>
                {authMode === "register" && <label>Nombre completo<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e => setName(e.target.value)} disabled={busy} /></label>}
                <label>Correo electrónico<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} disabled={busy} placeholder="correo@ejemplo.com" /></label>
                <label>Contraseña<div className="fp-password"><input required type={showPassword ? "text" : "password"} minLength={authMode === "register" ? 8 : 1} autoComplete={authMode === "register" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /><button type="button" className="fp-icon" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></label>
                <button className="fp-primary" type="submit" disabled={busy}>{busy ? "Procesando…" : authMode === "register" ? "Crear mi cuenta" : "Ingresar y continuar"} <ArrowRight size={18}/></button>
              </form>
              <button type="button" className="fp-textbutton" onClick={resendConfirmation} disabled={busy}>Reenviar confirmación de correo</button>
              {authMode === "login" && <Link href="/login" className="fp-textbutton">Ir al acceso habitual de FidelizaPRO</Link>}
            </>
          ) : (
            <>
              <div className="fp-account"><Mail size={20}/><div><small>Cuenta actual</small><strong>{account.email}</strong></div><button type="button" className="fp-icon" onClick={changeAccount} disabled={busy} title="Cambiar cuenta" aria-label="Cambiar cuenta"><LogOut size={20}/></button></div>
              {!account.confirmed ? <p className="fp-muted">Confirma tu correo antes de continuar. Si es necesario, cambia de cuenta y vuelve a iniciar sesión.</p> : (
                <form onSubmit={activate}>
                  <h2>Datos de tu compra</h2>
                  <label>Código de transacción de Hotmart<input required maxLength={120} pattern="[A-Za-z0-9][A-Za-z0-9._:\x2d]{0,119}" autoComplete="off" spellCheck={false} value={transactionCode} onChange={e => setTransactionCode(e.target.value)} disabled={busy} placeholder="HP…" /></label>
                  <p className="fp-help">Encuéntralo en el comprobante de compra que recibiste de Hotmart.</p>
                  <label>¿Qué deseas hacer?<select value={mode} onChange={e => setMode(e.target.value as Mode)} disabled={busy}>
                    <option value="new">Registrar un negocio nuevo</option>
                    {pending.length > 0 && <option value="existing">Activar un negocio pendiente de pago</option>}
                    <option value="claimed">Ingresar con una compra ya activada</option>
                  </select></label>
                  {mode !== "claimed" && catalogLoading && <p role="status" className="fp-muted">Cargando configuración disponible…</p>}
                  {mode !== "claimed" && catalogError && <div className="fp-notice error">No se pudieron cargar los datos de registro. <button type="button" className="fp-textbutton" disabled={catalogLoading || busy} onClick={() => loadCatalogs(account.id)}><RefreshCw size={15}/> Reintentar</button></div>}
                  {mode === "existing" && <label>Negocio pendiente<select required value={businessId} onChange={e => setBusinessId(e.target.value)} disabled={busy || catalogLoading || catalogError}><option value="">Seleccionar</option>{pending.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
                  {mode === "new" && <>
                    <h2>Configura tu negocio</h2>
                    <label>Nombre comercial<input required minLength={2} maxLength={120} value={businessName} onChange={e => setBusinessName(e.target.value)} disabled={busy} placeholder="Nombre de tu negocio" /></label>
                    <label>Categoría<select required value={categoryId} onChange={e => setCategoryId(e.target.value)} disabled={busy || catalogLoading || catalogError}><option value="">Selecciona una categoría</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                    <div className="fp-grid">
                      <label>País<select required value={countryCode} onChange={e => selectCountry(e.target.value)} disabled={busy || catalogLoading || catalogError}><option value="">Seleccionar</option>{countries.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
                      <label>Moneda del negocio<select required value={currencyCode} onChange={e => setCurrencyCode(e.target.value)} disabled={busy || catalogLoading || catalogError}><option value="">Seleccionar</option>{currencies.map(item => <option key={item.code} value={item.code}>{item.code} — {item.name}</option>)}</select></label>
                    </div>
                    <label>Zona horaria<select required value={timeZone} onChange={e => setTimeZone(e.target.value)} disabled={busy || !countryCode || catalogLoading || catalogError}><option value="">Seleccionar</option>{availableZones.map(item => <option key={item.time_zone} value={item.time_zone}>{item.time_zone.replace(/_/g, " ")}</option>)}</select></label>
                    <p className="fp-help">Estos datos corresponden a tu negocio, no a la moneda en la que pagaste tu suscripción.</p>
                  </>}
                  <button type="submit" className="fp-primary" disabled={busy || !canActivate}>{busy ? "Verificando con Hotmart…" : mode === "claimed" ? "Consultar mi acceso" : "Verificar y activar mi negocio"} <ArrowRight size={18}/></button>
                </form>
              )}
              <button className="fp-textbutton" type="button" onClick={changeAccount} disabled={busy}>Usar otro correo</button>
            </>
          )}
          <div className="fp-security"><LockKeyhole size={18}/><span>Tu compra se valida en Hotmart. FidelizaPRO nunca te solicitará los datos de tu tarjeta para activar el acceso.</span></div>
        </section>
        <footer className="fp-footer">FidelizaPRO · Activación protegida</footer>
      </div>
    </main>
  );
}

const CSS = `
.fp-activation{--bg:#111827;--surface:#1f2937;--input:#111827;--text:#f9fafb;--muted:#a8b5c9;--line:#344154;--accent:#2dd4bf;--focus:#60a5fa;min-height:100dvh;background:var(--bg);color:var(--text);font-family:Arial,Helvetica,sans-serif;display:flex;justify-content:center;padding:24px 18px 36px}
.fp-activation.light{--bg:#f4f7fb;--surface:#fff;--input:#f8fafc;--text:#152236;--muted:#52627a;--line:#ccd7e4;--accent:#0f766e;--focus:#2563eb;color-scheme:light}
.fp-activation:not(.light){color-scheme:dark}
.fp-activation *{box-sizing:border-box}
.fp-wrap{width:100%;max-width:610px}
.fp-header{display:flex;align-items:center;justify-content:space-between;padding:8px 0 22px;border-bottom:1px solid var(--line);gap:12px}
.fp-brand{display:flex;align-items:center;gap:9px;color:var(--accent);font-size:25px;font-weight:800;text-decoration:none;letter-spacing:-.7px}
.fp-brand strong{color:var(--accent)}
.fp-icon{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);background:var(--input);color:var(--text);border-radius:11px;padding:10px;cursor:pointer;flex-shrink:0}
.fp-hero{text-align:center;padding:25px 4px 18px}
.fp-emblem{display:grid;place-items:center;color:#f5b942;background:rgba(245,185,66,.09);border:1px solid rgba(245,185,66,.25);border-radius:17px;width:64px;height:64px;margin:0 auto 13px}
.fp-hero h1{font-size:clamp(26px,5vw,34px);margin:0 0 8px;letter-spacing:-.7px}
.fp-hero p,.fp-muted{color:var(--muted);font-size:14px;line-height:1.55;margin:0 0 16px}
.fp-steps{display:flex;align-items:center;gap:9px;margin-bottom:18px;font-size:13px;color:var(--muted)}
.fp-steps span{display:flex;align-items:center;gap:6px;white-space:nowrap}
.fp-steps i{height:1px;background:var(--line);flex:1}
.fp-steps .current,.fp-steps .complete{color:var(--accent);font-weight:700}
.fp-card{padding:24px;border:1px solid var(--line);background:var(--surface);border-radius:19px;box-shadow:0 14px 36px rgba(0,0,0,.09)}
.fp-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--input);padding:4px;border-radius:11px;border:1px solid var(--line);margin-bottom:16px}
.fp-tabs button{font-size:14px;color:var(--muted);border:0;background:transparent;border-radius:8px;min-height:39px;cursor:pointer;font-weight:700}
.fp-tabs button[aria-pressed=true]{background:#2563eb;color:#fff}
.fp-card h2{font-size:18px;margin:20px 0 13px;letter-spacing:-.2px}
.fp-card form h2:first-child{margin-top:4px}
.fp-card label{font-size:13px;font-weight:700;display:flex;flex-direction:column;gap:7px;margin-bottom:15px}
.fp-card input,.fp-card select{display:block;width:100%;min-width:0;height:44px;padding:10px 12px;border-radius:9px;border:1px solid var(--line);background:var(--input);color:var(--text);font-size:16px;font-family:inherit;outline:none}
.fp-card input:focus,.fp-card select:focus,.fp-activation button:focus-visible,.fp-activation a:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.fp-password{display:flex;gap:6px}
.fp-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
.fp-primary{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:46px;padding:12px 15px;border:0;border-radius:10px;color:#fff;background:#2563eb;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer;text-align:center}
.fp-primary:hover:not(:disabled){background:#1d4ed8}
.fp-activation button:disabled,.fp-card input:disabled,.fp-card select:disabled{opacity:.55;cursor:not-allowed}
.fp-textbutton{display:flex;align-items:center;justify-content:center;gap:6px;background:none;border:0;color:var(--accent);padding:10px 4px;margin:9px auto 0;text-decoration:none;font-size:13px;cursor:pointer;text-align:center}
.fp-help{font-size:12px;line-height:1.5;color:var(--muted);margin:-6px 0 15px}
.fp-account{display:flex;gap:12px;align-items:center;border:1px solid var(--line);border-radius:11px;padding:12px;margin-bottom:16px;background:var(--input);color:var(--accent)}
.fp-account div{flex:1;min-width:0}
.fp-account small{display:block;color:var(--muted);font-size:11px;margin-bottom:4px}
.fp-account strong{display:block;font-size:14px;color:var(--text);overflow-wrap:anywhere}
.fp-notice{border:1px solid var(--line);border-left:3px solid var(--accent);background:var(--input);padding:12px;font-size:13px;line-height:1.55;border-radius:8px;margin-bottom:16px;overflow-wrap:anywhere}
.fp-notice.error{border-left-color:#f87171}
.fp-notice.success{border-left-color:#10b981}
.fp-security{display:flex;align-items:flex-start;gap:9px;border-top:1px solid var(--line);margin-top:23px;padding-top:17px;font-size:12px;line-height:1.5;color:var(--muted)}
.fp-security svg{color:#f5b942;flex-shrink:0}
.fp-done{text-align:center;padding:10px 0}
.fp-done>svg{color:var(--accent)}
.fp-done p{color:var(--muted);line-height:1.5;font-size:14px;margin-bottom:22px}
.fp-footer{text-align:center;font-size:12px;color:var(--muted);padding:20px 0 0}
@media(max-width:480px){.fp-activation{padding:13px 12px 24px}.fp-card{padding:18px 15px}.fp-grid{grid-template-columns:1fr;gap:0}.fp-steps{font-size:12px;gap:6px}.fp-steps span{gap:4px}.fp-steps svg{width:16px;height:16px}.fp-brand{font-size:23px}}
`;
