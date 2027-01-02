"use client";

/** FidelizaPRO · NEG-25.2.5.5.4.2.3
 * Conector del portal personal. No usa service_role ni consulta saldos por id de cliente.
 * La ruta servidor suministra exclusivamente la marca pública.
 */
import {useCallback,useEffect,useRef,useState,useMemo,type FormEvent,type ReactNode,type CSSProperties} from "react";
import {Bell, BellRing, Gift, LockKeyhole, RefreshCw, Volume2, VolumeX, MessageCircle, UserRound, Sun, Moon, CreditCard, Check, Scissors, Coffee, Croissant, Dumbbell, ShoppingBag, Utensils, Store, CalendarDays, ChevronLeft, ChevronRight, TicketCheck, QrCode, ShieldCheck, History, ShoppingCart, RotateCcw, Coins} from "lucide-react";
import {QRCodeSVG} from "qrcode.react";
import {createClient} from "../../../lib/supabase/client";
import PermisosWebPush from "@/components/PermisosWebPush";
import type { PushContext, PushLanguage } from "@/lib/web-push/browser";
import {prepareAuthPushLogout,prepareDevicePushLogout,type PushLogoutScope} from "@/lib/web-push/session-close";
import {normalizarTelefono,obtenerPaisesTelefono} from "../../../lib/telefonia";
import InterfazCliente,{MarcaFidelizaPRO,type IdiomaCliente,type MarcaCliente,type InterfazClienteProps} from "./InterfazCliente";

import ReferidosPersonales from "./ReferidosPersonales";
import PromocionesPersonales from "./PromocionesPersonales";
import useAvisosPromociones from "./useAvisosPromociones";
import {useAvisosOficialesCliente,BannerOficialCliente,PanelAvisosOficialesCliente} from "./AvisosOficialesCliente";
import PerfilPersonal, {usePerfilPersonal} from "./PerfilPersonal";
import WhatsAppPersonal from "./WhatsAppPersonal";

type Evento={id:string;event_type:string;title:string;body:string;created_at:string;read_at:string|null};
type Contexto={business_id:string;cliente:{id:string;nombre:string;puntos:string};qr_token:string|null;sonido:boolean;notificaciones_pendientes:number;notificaciones:Evento[]};
type Props={businessId:string;marca:MarcaCliente;whatsapp?:string|null;logoFideliza?:string|null;categoria?:string|null;marco?:string|null;version?:string|null};
const texto={
 ES:["Accede a tu tarjeta","Correo electrónico","Contraseña","Iniciar sesión","Cargando…","No se pudo completar la solicitud. Inténtalo nuevamente.","Vincula tu cuenta","Introduce el código de invitación de tu negocio.","Código de invitación","Vincular","Vincular mi propia ficha como administrador","Cerrar sesión","Puntos disponibles","Saldo general de fidelización","Mi perfil","Sonido de notificaciones","Probar sonido","Marcar como leído","No tienes notificaciones.","Actualiza tus datos con el negocio mientras habilitamos la edición personal.","Actualizar","WhatsApp del negocio","Escribe o modifica tu mensaje","Abrir WhatsApp","Hola, soy","Me interesa conocer los productos y promociones de","¿Podrían darme más información?","No encontramos una única ficha con tu correo verificado. Solicita una invitación al negocio.","No se pudo reproducir el sonido. Revisa el volumen y vuelve a intentarlo.","Avisos recientes","No leído","Leído","Tu acceso está protegido. Usa el mismo correo registrado en el negocio."],
 EN:["Access your card","Email","Password","Sign in","Loading…","Couldn't complete the request. Please try again.","Link your account","Enter the invitation code from your business.","Invitation code","Link","Link my own record as administrator","Sign out","Available points","General loyalty balance","My profile","Notification sound","Test sound","Mark as read","You have no notifications.","Update your details with the business until personal editing is available.","Refresh","Business WhatsApp","Write or edit your message","Open WhatsApp","Hello, I'm","I'd like to know about the products and offers at","Could you give me more information?","We couldn't find a single record with your verified email. Ask the business for an invitation.","Couldn't play the sound. Check your volume and try again.","Recent notifications","Unread","Read","Your access is protected. Use the email registered with the business."],
 PT:["Acesse seu cartão","E-mail","Senha","Entrar","Carregando…","Não foi possível concluir. Tente novamente.","Vincule sua conta","Digite o código de convite do negócio.","Código de convite","Vincular","Vincular meu cadastro como administrador","Sair","Pontos disponíveis","Saldo geral de fidelidade","Meu perfil","Som das notificações","Testar som","Marcar como lida","Você não tem notificações.","Atualize seus dados com o negócio até habilitarmos a edição pessoal.","Atualizar","WhatsApp do negócio","Escreva ou edite sua mensagem","Abrir WhatsApp","Olá, sou","Gostaria de conhecer os produtos e promoções de","Poderiam me dar mais informações?","Não encontramos um único cadastro com seu e-mail verificado. Peça um convite ao negócio.","Não foi possível reproduzir o som. Verifique o volume.","Avisos recentes","Não lida","Lida","Seu acesso é protegido. Use o e-mail cadastrado no negócio."],
 FR:["Accédez à votre carte","E-mail","Mot de passe","Se connecter","Chargement…","Impossible de terminer. Réessayez.","Associez votre compte","Saisissez le code d’invitation du commerce.","Code d’invitation","Associer","Associer ma fiche en tant qu’administrateur","Se déconnecter","Points disponibles","Solde général de fidélité","Mon profil","Son des notifications","Tester le son","Marquer comme lu","Vous n’avez pas de notifications.","Mettez vos données à jour auprès du commerce en attendant la modification personnelle.","Actualiser","WhatsApp du commerce","Écrivez ou modifiez votre message","Ouvrir WhatsApp","Bonjour, je suis","Je souhaite découvrir les produits et offres de","Pourriez-vous me donner plus d’informations ?","Aucune fiche unique ne correspond à votre e-mail vérifié. Demandez une invitation.","Impossible de jouer le son. Vérifiez le volume.","Notifications récentes","Non lu","Lu","Votre accès est protégé. Utilisez l’e-mail enregistré auprès du commerce."],
 IT:["Accedi alla tua carta","E-mail","Password","Accedi","Caricamento…","Impossibile completare la richiesta. Riprova.","Collega il tuo account","Inserisci il codice di invito dell’attività.","Codice di invito","Collega","Collega la mia scheda come amministratore","Esci","Punti disponibili","Saldo generale fedeltà","Il mio profilo","Suono delle notifiche","Prova suono","Segna come letto","Non hai notifiche.","Aggiorna i tuoi dati presso l’attività finché la modifica personale non sarà disponibile.","Aggiorna","WhatsApp dell’attività","Scrivi o modifica il messaggio","Apri WhatsApp","Ciao, sono","Vorrei conoscere i prodotti e le promozioni di","Potreste darmi maggiori informazioni?","Non abbiamo trovato una sola scheda con la tua e-mail verificata. Chiedi un invito.","Impossibile riprodurre il suono. Controlla il volume.","Avvisi recenti","Non letto","Letto","Il tuo accesso è protetto. Usa l’e-mail registrata presso l’attività."]
} as const;
const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safePhone=(v?:string|null)=>{const n=(v??"").replace(/[\s()+-]/g,"");return /^[1-9]\d{6,14}$/.test(n)?n:"";};
function parse(v:unknown,businessId:string):Contexto|null {
 if(v===null)return null;
 if(!v||typeof v!=="object")throw new Error("Invalid response");
 const d=v as Contexto;
 if(d.business_id!==businessId||!d.cliente||!UUID.test(d.cliente.id)||typeof d.cliente.nombre!=="string"||!/^[-]?\d+$/.test(d.cliente.puntos)||typeof d.sonido!=="boolean"||!Array.isArray(d.notificaciones)||!Number.isSafeInteger(d.notificaciones_pendientes)||d.notificaciones_pendientes<0)throw new Error("Invalid response");
 return d;
}
// NEG-25.2.4.2.3.11.6: activación asistida sin correo, con sesión segura.
const textosPIN={
 ES:{title:"Mi tarjeta digital",help:"No encontramos un acceso activo en este navegador. Abre tu enlace privado o solicita uno al negocio. Si ya tienes acceso por correo, puedes ingresar con él.",retry:"Consultar mi acceso",email:"Ingresar con correo electrónico",back:"Volver al acceso por celular",contact:"Solicitar enlace al negocio",contactText:"Hola, necesito un enlace privado para activar o recuperar mi acceso a FidelizaPRO.",create:"Crea tu PIN personal",transfer:"Confirma tu PIN",reset:"Crea un nuevo PIN",createHelp:"Elige cuatro números para proteger tu tarjeta.",transferHelp:"Introduce el PIN que ya utilizabas. Al confirmar, se desactiva el dispositivo anterior.",resetHelp:"Tu acceso fue verificado por el negocio. Crea un nuevo PIN; la sesión anterior quedará revocada.",pin:"PIN de 4 dígitos",repeat:"Confirma tu PIN",activate:"Activar mi tarjeta",confirm:"Confirmar acceso",mismatch:"Los PIN no coinciden.",weak:"Elige un PIN que no sea fácil de adivinar.",incorrect:"PIN incorrecto. Inténtalo de nuevo.",locked:"PIN bloqueado. Solicita al negocio un nuevo enlace de recuperación.",unavailable:"El enlace no está disponible, ya fue utilizado o venció. Solicita uno nuevo si no puedes acceder.",service:"No pudimos verificar el acceso. Intenta nuevamente.",cancel:"Cancelar activación",remember:"Tu acceso se conserva en este navegador. Si cambias de dispositivo o olvidas el PIN, solicita ayuda al negocio.",invalid:"Introduce cuatro dígitos.",theme:"Cambiar tema"},
 EN:{title:"My digital card",help:"No active card access was found in this browser. Open your private link or request one from the business. If you have email access, you can sign in with it.",retry:"Check my access",email:"Sign in with email",back:"Return to phone access",contact:"Request a link from the business",contactText:"Hello, I need a private link to activate or recover my FidelizaPRO access.",create:"Create your personal PIN",transfer:"Confirm your PIN",reset:"Create a new PIN",createHelp:"Choose four numbers to protect your card.",transferHelp:"Enter your existing PIN. Confirming revokes the previous device.",resetHelp:"The business verified your access. Create a new PIN; the previous session will be revoked.",pin:"4-digit PIN",repeat:"Confirm your PIN",activate:"Activate my card",confirm:"Confirm access",mismatch:"The PINs do not match.",weak:"Choose a PIN that is harder to guess.",incorrect:"Incorrect PIN. Try again.",locked:"PIN locked. Ask the business for a new recovery link.",unavailable:"The link is unavailable, used or expired. Request a new one if you cannot access your card.",service:"Couldn't verify access. Try again.",cancel:"Cancel activation",remember:"Your access is remembered in this browser. If you change devices or forget your PIN, ask the business for help.",invalid:"Enter four digits.",theme:"Change theme"},
 PT:{title:"Meu cartão digital",help:"Nenhum acesso ativo foi encontrado neste navegador. Abra seu link privado ou solicite um ao negócio. Se tiver acesso por e-mail, entre com ele.",retry:"Consultar meu acesso",email:"Entrar com e-mail",back:"Voltar ao acesso por celular",contact:"Solicitar link ao negócio",contactText:"Olá, preciso de um link privado para ativar ou recuperar meu acesso ao FidelizaPRO.",create:"Crie seu PIN pessoal",transfer:"Confirme seu PIN",reset:"Crie um novo PIN",createHelp:"Escolha quatro números para proteger seu cartão.",transferHelp:"Digite seu PIN atual. Ao confirmar, o aparelho anterior é revogado.",resetHelp:"O negócio verificou seu acesso. Crie um novo PIN; a sessão anterior será revogada.",pin:"PIN de 4 dígitos",repeat:"Confirme seu PIN",activate:"Ativar meu cartão",confirm:"Confirmar acesso",mismatch:"Os PINs não coincidem.",weak:"Escolha um PIN mais difícil de adivinhar.",incorrect:"PIN incorreto. Tente novamente.",locked:"PIN bloqueado. Solicite um novo link de recuperação.",unavailable:"O link não está disponível, foi usado ou venceu. Solicite um novo se não conseguir acessar.",service:"Não foi possível verificar o acesso. Tente novamente.",cancel:"Cancelar ativação",remember:"Seu acesso é lembrado neste navegador. Se trocar de aparelho ou esquecer o PIN, peça ajuda ao negócio.",invalid:"Digite quatro dígitos.",theme:"Alterar tema"},
 FR:{title:"Ma carte numérique",help:"Aucun accès actif n’a été trouvé dans ce navigateur. Ouvrez votre lien privé ou demandez-en un au commerce. Si vous avez un accès par e-mail, connectez-vous avec celui-ci.",retry:"Vérifier mon accès",email:"Se connecter par e-mail",back:"Revenir à l’accès par téléphone",contact:"Demander un lien au commerce",contactText:"Bonjour, j’ai besoin d’un lien privé pour activer ou récupérer mon accès FidelizaPRO.",create:"Créez votre PIN personnel",transfer:"Confirmez votre PIN",reset:"Créez un nouveau PIN",createHelp:"Choisissez quatre chiffres pour protéger votre carte.",transferHelp:"Saisissez votre PIN actuel. La confirmation révoque l’ancien appareil.",resetHelp:"Le commerce a vérifié votre accès. Créez un nouveau PIN; l’ancienne session sera révoquée.",pin:"PIN à 4 chiffres",repeat:"Confirmez votre PIN",activate:"Activer ma carte",confirm:"Confirmer l’accès",mismatch:"Les PIN ne correspondent pas.",weak:"Choisissez un PIN moins facile à deviner.",incorrect:"PIN incorrect. Réessayez.",locked:"PIN bloqué. Demandez un nouveau lien de récupération.",unavailable:"Lien indisponible, utilisé ou expiré. Demandez-en un nouveau si nécessaire.",service:"Impossible de vérifier l’accès. Réessayez.",cancel:"Annuler l’activation",remember:"Votre accès est mémorisé dans ce navigateur. Pour un nouvel appareil ou un PIN oublié, contactez le commerce.",invalid:"Saisissez quatre chiffres.",theme:"Changer de thème"},
 IT:{title:"La mia carta digitale",help:"Nessun accesso attivo trovato in questo browser. Apri il tuo link privato o richiedine uno all’attività. Se hai accesso tramite e-mail, puoi accedere con quella.",retry:"Verifica il mio accesso",email:"Accedi con e-mail",back:"Torna all’accesso da telefono",contact:"Richiedi un link all’attività",contactText:"Ciao, ho bisogno di un link privato per attivare o recuperare il mio accesso FidelizaPRO.",create:"Crea il tuo PIN personale",transfer:"Conferma il tuo PIN",reset:"Crea un nuovo PIN",createHelp:"Scegli quattro numeri per proteggere la tua carta.",transferHelp:"Inserisci il PIN attuale. Confermando, revochi il dispositivo precedente.",resetHelp:"L’attività ha verificato il tuo accesso. Crea un nuovo PIN; la sessione precedente sarà revocata.",pin:"PIN di 4 cifre",repeat:"Conferma il PIN",activate:"Attiva la mia carta",confirm:"Conferma accesso",mismatch:"I PIN non coincidono.",weak:"Scegli un PIN meno facile da indovinare.",incorrect:"PIN errato. Riprova.",locked:"PIN bloccato. Richiedi un nuovo link di recupero.",unavailable:"Link non disponibile, usato o scaduto. Richiedine uno nuovo se necessario.",service:"Impossibile verificare l’accesso. Riprova.",cancel:"Annulla attivazione",remember:"L’accesso è memorizzato in questo browser. Se cambi dispositivo o dimentichi il PIN, contatta l’attività.",invalid:"Inserisci quattro cifre.",theme:"Cambia tema"}
} as const;
// Reingreso: solo cuando el servidor reconoce la credencial privada.
const textosReingreso={
 ES:{button:"Ingresar con mi PIN",intro:"Si ya tienes tu tarjeta, ingresa desde tu navegador habitual.",help:"Introduce tu PIN de cuatro dígitos para recuperar tu acceso.",missing:"Este navegador no conserva una vinculación válida. Abre tu tarjeta desde el dispositivo y navegador habituales o solicita un enlace privado al negocio.",back:"Volver"},
 EN:{button:"Sign in with my PIN",intro:"If you already have your card, sign in using your usual browser.",help:"Enter your four-digit PIN to restore access.",missing:"This browser has no valid device link. Open your card in your usual device and browser or request a private link from the business.",back:"Go back"},
 PT:{button:"Entrar com meu PIN",intro:"Se já tem seu cartão, entre pelo navegador habitual.",help:"Digite seu PIN de quatro dígitos para recuperar o acesso.",missing:"Este navegador não possui um vínculo válido. Abra seu cartão no dispositivo e navegador habituais ou solicite um link privado ao negócio.",back:"Voltar"},
 FR:{button:"Accéder avec mon PIN",intro:"Si vous avez déjà votre carte, utilisez votre navigateur habituel.",help:"Saisissez votre PIN à quatre chiffres pour récupérer votre accès.",missing:"Ce navigateur ne dispose plus d’une liaison valide. Ouvrez votre carte sur votre appareil et navigateur habituels ou demandez un lien privé au commerce.",back:"Retour"},
 IT:{button:"Accedi con il mio PIN",intro:"Se hai già la tua carta, accedi dal browser abituale.",help:"Inserisci il PIN di quattro cifre per recuperare l’accesso.",missing:"Questo browser non ha un collegamento valido. Apri la carta sul dispositivo e browser abituali oppure richiedi un link privato all’attività.",back:"Indietro"}
} as const;
// Recuperación asistida: la solicitud no concede acceso ni modifica la ficha.
const textosRecuperacion = {
 ES:{title:"¿Olvidaste tu PIN?",help:"Solicita al negocio un enlace privado de recuperación. Tras verificar tu identidad, podrás crear un PIN nuevo sin perder tus puntos, recompensas ni historial.",safety:"No compartas tu PIN ni tu enlace privado.",request:"Solicitar recuperación por WhatsApp",message:"Hola, necesito recuperar mi PIN de acceso a FidelizaPRO. ¿Podrían verificar mi identidad y enviarme un enlace privado de recuperación?",fallback:"Consultar los datos de contacto del negocio"},
 EN:{title:"Forgot your PIN?",help:"Ask the business for a private recovery link. After it verifies your identity, you can create a new PIN without losing your points, rewards or history.",safety:"Do not share your PIN or private link.",request:"Request recovery via WhatsApp",message:"Hello, I need to recover my FidelizaPRO access PIN. Could you verify my identity and send me a private recovery link?",fallback:"View business contact information"},
 PT:{title:"Esqueceu seu PIN?",help:"Peça ao negócio um link privado de recuperação. Após a verificação da sua identidade, você poderá criar um novo PIN sem perder pontos, recompensas ou histórico.",safety:"Não compartilhe seu PIN nem seu link privado.",request:"Solicitar recuperação pelo WhatsApp",message:"Olá, preciso recuperar meu PIN de acesso ao FidelizaPRO. Poderiam verificar minha identidade e me enviar um link privado de recuperação?",fallback:"Consultar os contatos do negócio"},
 FR:{title:"Code PIN oublié ?",help:"Demandez au commerce un lien privé de récupération. Après vérification de votre identité, vous pourrez créer un nouveau PIN sans perdre vos points, récompenses ou historique.",safety:"Ne partagez ni votre PIN ni votre lien privé.",request:"Demander la récupération via WhatsApp",message:"Bonjour, je dois récupérer mon PIN d’accès à FidelizaPRO. Pourriez-vous vérifier mon identité et m’envoyer un lien privé de récupération ?",fallback:"Consulter les coordonnées du commerce"},
 IT:{title:"Hai dimenticato il PIN?",help:"Chiedi all’attività un link privato di recupero. Dopo la verifica della tua identità, potrai creare un nuovo PIN senza perdere punti, premi o cronologia.",safety:"Non condividere il PIN né il link privato.",request:"Richiedi il recupero tramite WhatsApp",message:"Ciao, devo recuperare il PIN di accesso a FidelizaPRO. Potreste verificare la mia identità e inviarmi un link privato di recupero?",fallback:"Consulta i recapiti dell’attività"}
} as const;
type ModoInvitacion="initial"|"transfer"|"reset";
type ModoPIN=ModoInvitacion|"reentry";
type ErrorPIN="mismatch"|"weak"|"incorrect"|"locked"|"unavailable"|"service"|"invalid"|"device_unavailable";
type ApiDispositivo={ok:boolean;code?:string;mode?:ModoInvitacion;context?:unknown};
async function apiDispositivo(businessId:string,body?:Record<string,unknown>):Promise<ApiDispositivo>{
 const res=await fetch(`/api/cliente/dispositivo/${encodeURIComponent(businessId)}`,{
   method:body?"POST":"GET",credentials:"same-origin",cache:"no-store",
   ...(body?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})
 });
 const data=await res.json() as ApiDispositivo;
 if(typeof data?.ok!=="boolean")throw new Error("Bad response");
 if(!res.ok&&data.ok)throw new Error("Bad status");
 return data;
}

// Tarjetas personales: solo lectura, separadas del acceso y de la campanita.
const tarjetasTextos={
 ES:{title:"Mis tarjetas de fidelización",loading:"Consultando tus tarjetas…",failed:"No pudimos consultar tus tarjetas. Inténtalo nuevamente.",empty:"Todavía no hay programas vigentes.",progress:"Mi progreso",target:"Meta",remaining:"Te faltan",units:"para alcanzar la meta",cycles:"Ciclos completados",next:"Próxima recompensa",valid:"Vigente hasta",noEnd:"Sin fecha de finalización",transition:"Programas en transición",transitionHelp:"Esta tarjeta no admite nuevas acumulaciones.",deadline:"Fin de transición",disabled:"La acumulación está deshabilitada.",reward:"Mis recompensas",available:"Disponibles",none:"Todavía no tienes recompensas disponibles.",claimBy:"Reclamar hasta",redeemed:"Canjeada",expired:"Vencida",reversed:"Revertida",status:"Estado no disponible",history:"Mis canjes",noHistory:"No tienes canjes registrados.",previous:"Anterior",following:"Siguiente",slots:"Casillas",invalid:"Meta no disponible",min:"Compra mínima",max:"Compra máxima",service:"Producto o servicio elegible",earned:"Obtenida",redeemedAt:"Canjeada el"},
 EN:{title:"My loyalty cards",loading:"Loading your cards…",failed:"Couldn't retrieve your cards. Try again.",empty:"No current programs yet.",progress:"My progress",target:"Target",remaining:"You need",units:"to reach your target",cycles:"Completed cycles",next:"Next reward",valid:"Valid until",noEnd:"No end date",transition:"Programs in transition",transitionHelp:"This card does not accept new accruals.",deadline:"Transition ends",disabled:"Accrual is disabled.",reward:"My rewards",available:"Available",none:"No rewards available yet.",claimBy:"Claim by",redeemed:"Redeemed",expired:"Expired",reversed:"Reversed",status:"Status unavailable",history:"My redemptions",noHistory:"No redemptions recorded.",previous:"Previous",following:"Next",slots:"Stamps",invalid:"Target unavailable",min:"Minimum purchase",max:"Maximum purchase",service:"Eligible product or service",earned:"Earned",redeemedAt:"Redeemed on"},
 PT:{title:"Meus cartões de fidelidade",loading:"Consultando seus cartões…",failed:"Não foi possível consultar os cartões. Tente novamente.",empty:"Ainda não há programas vigentes.",progress:"Meu progresso",target:"Meta",remaining:"Faltam",units:"para alcançar a meta",cycles:"Ciclos concluídos",next:"Próxima recompensa",valid:"Válido até",noEnd:"Sem data de término",transition:"Programas em transição",transitionHelp:"Este cartão não aceita novos acúmulos.",deadline:"Fim da transição",disabled:"O acúmulo está desativado.",reward:"Minhas recompensas",available:"Disponíveis",none:"Ainda não há recompensas disponíveis.",claimBy:"Resgatar até",redeemed:"Resgatada",expired:"Vencida",reversed:"Estornada",status:"Estado indisponível",history:"Meus resgates",noHistory:"Não há resgates registrados.",previous:"Anterior",following:"Seguinte",slots:"Selos",invalid:"Meta indisponível",min:"Compra mínima",max:"Compra máxima",service:"Produto ou serviço elegível",earned:"Obtida",redeemedAt:"Resgatada em"},
 FR:{title:"Mes cartes de fidélité",loading:"Consultation de vos cartes…",failed:"Impossible de consulter les cartes. Réessayez.",empty:"Aucun programme actif pour le moment.",progress:"Ma progression",target:"Objectif",remaining:"Il vous manque",units:"pour atteindre l’objectif",cycles:"Cycles terminés",next:"Prochaine récompense",valid:"Valable jusqu’au",noEnd:"Sans date de fin",transition:"Programmes en transition",transitionHelp:"Cette carte n’accepte plus de cumul.",deadline:"Fin de la transition",disabled:"Le cumul est désactivé.",reward:"Mes récompenses",available:"Disponibles",none:"Aucune récompense disponible.",claimBy:"À réclamer avant",redeemed:"Échangée",expired:"Expirée",reversed:"Annulée",status:"État indisponible",history:"Mes échanges",noHistory:"Aucun échange enregistré.",previous:"Précédent",following:"Suivant",slots:"Tampons",invalid:"Objectif indisponible",min:"Achat minimum",max:"Achat maximum",service:"Produit ou service admissible",earned:"Obtenue",redeemedAt:"Échangée le"},
 IT:{title:"Le mie carte fedeltà",loading:"Consultazione delle carte…",failed:"Impossibile consultare le carte. Riprova.",empty:"Nessun programma attivo al momento.",progress:"I miei progressi",target:"Obiettivo",remaining:"Ti mancano",units:"per raggiungere l’obiettivo",cycles:"Cicli completati",next:"Prossimo premio",valid:"Valido fino al",noEnd:"Senza data di fine",transition:"Programmi in transizione",transitionHelp:"Questa carta non consente nuovi accumuli.",deadline:"Fine transizione",disabled:"Accumulo disattivato.",reward:"I miei premi",available:"Disponibili",none:"Non hai ancora premi disponibili.",claimBy:"Riscatta entro",redeemed:"Riscattato",expired:"Scaduto",reversed:"Stornato",status:"Stato non disponibile",history:"I miei riscatti",noHistory:"Nessun riscatto registrato.",previous:"Precedente",following:"Successivo",slots:"Timbri",invalid:"Obiettivo non disponibile",min:"Acquisto minimo",max:"Acquisto massimo",service:"Prodotto o servizio valido",earned:"Ottenuto",redeemedAt:"Riscattato il"}
} as const;
// El escáner y AccionesQRPersonal.ts del panel ya utilizan FP:C:1:<UUID>.
// Se presenta exclusivamente el token de la ficha devuelta por el contexto
// autorizado. No se invoca la generación administrativa ni se crea otro QR.
const qrTextos={
 ES:{title:"Mi QR personal",how:"Presenta este código al negocio al registrar una compra o visita.",safe:"Es tu código personal de fidelización. Muéstralo únicamente al personal autorizado.",empty:"Tu ficha aún no tiene un QR personal disponible. Solicita al negocio que lo habilite.",retry:"Actualizar mi QR"},
 EN:{title:"My personal QR",how:"Show this code to the business when recording a purchase or visit.",safe:"This is your personal loyalty code. Show it only to authorized staff.",empty:"Your record has no personal QR available yet. Ask the business to enable it.",retry:"Refresh my QR"},
 PT:{title:"Meu QR pessoal",how:"Apresente este código ao negócio ao registrar uma compra ou visita.",safe:"Este é seu código pessoal de fidelidade. Mostre-o apenas à equipe autorizada.",empty:"Seu cadastro ainda não tem QR pessoal disponível. Solicite a ativação ao negócio.",retry:"Atualizar meu QR"},
 FR:{title:"Mon QR personnel",how:"Présentez ce code au commerce lors d’un achat ou d’une visite.",safe:"C’est votre code de fidélité personnel. Présentez-le uniquement au personnel autorisé.",empty:"Votre fiche n’a pas encore de QR personnel disponible. Demandez au commerce de l’activer.",retry:"Actualiser mon QR"},
 IT:{title:"Il mio QR personale",how:"Mostra questo codice all’attività durante la registrazione di un acquisto o di una visita.",safe:"È il tuo codice fedeltà personale. Mostralo solo al personale autorizzato.",empty:"La tua scheda non ha ancora un QR personale disponibile. Chiedi all’attività di abilitarlo.",retry:"Aggiorna il mio QR"}
} as const;
function contenidoQRPersonal(token:unknown):string|null{
 return typeof token==="string"&&UUID.test(token)?"FP:C:1:"+token.toLowerCase():null;
}
type TarjetaPrograma={program_id:string;name:string;description?:string|null;reward_name:string;effective_target_quantity:number;accumulated_quantity:string;completed_cycles:string;remaining_quantity:string;expires_at?:string|null;closing_deadline_at?:string|null;program_status:"active"|"transition";minimum_amount?:number|null;maximum_amount?:number|null;currency_code?:string|null;service_name?:string|null};
type PremioPersonal={earned_reward_id:string;program_id:string;reward_name:string;status:string;can_redeem:boolean;earned_at?:string|null;expires_at?:string|null;redeemed_at?:string|null};
type TarjetasPersonales={business_id:string;customer_id:string;loyalty_engine_enabled:boolean;programs:TarjetaPrograma[];transition_programs:TarjetaPrograma[];rewards:PremioPersonal[]};
type EstadoTarjetas={identidad:string;estado:"listo"|"error";datos?:TarjetasPersonales};
const cantidad=(v:unknown):v is string=>typeof v==="string"&&/^\d{1,19}$/.test(v);
function leerTarjetas(v:unknown,businessId:string,customerId:string):TarjetasPersonales{
 if(!v||typeof v!=="object")throw new Error("Invalid cards");
 const d=v as TarjetasPersonales;
 if(d.business_id!==businessId||d.customer_id!==customerId||typeof d.loyalty_engine_enabled!=="boolean"||!Array.isArray(d.programs)||!Array.isArray(d.transition_programs)||!Array.isArray(d.rewards))throw new Error("Invalid cards");
 const valido=(p:TarjetaPrograma,estado:"active"|"transition")=>p&&UUID.test(p.program_id)&&typeof p.name==="string"&&typeof p.reward_name==="string"&&Number.isSafeInteger(p.effective_target_quantity)&&p.effective_target_quantity>0&&cantidad(p.accumulated_quantity)&&cantidad(p.completed_cycles)&&cantidad(p.remaining_quantity)&&p.program_status===estado;
 if(!d.programs.every(p=>valido(p,"active"))||!d.transition_programs.every(p=>valido(p,"transition"))||!d.rewards.every(r=>r&&UUID.test(r.earned_reward_id)&&UUID.test(r.program_id)&&typeof r.reward_name==="string"&&typeof r.status==="string"&&typeof r.can_redeem==="boolean"))throw new Error("Invalid card data");
 return d;
}
function numeroTarjeta(n:string|number,idioma:IdiomaCliente){try{return BigInt(n).toLocaleString(locales[idioma]);}catch{return "—";}}
function fechaTarjeta(s:string|null|undefined,idioma:IdiomaCliente){try{return s?new Intl.DateTimeFormat(locales[idioma],{dateStyle:"medium"}).format(new Date(s)):"—";}catch{return "—";}}
function monedaTarjeta(n:number,code:string|null|undefined,idioma:IdiomaCliente){try{return new Intl.NumberFormat(locales[idioma],{style:"currency",currency:code||"COP"}).format(n);}catch{return new Intl.NumberFormat(locales[idioma]).format(n);}}
function iconoTarjeta(categoria:string){
 const n=categoria.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return /barber|peluquer|hair|salon|belleza|beauty/.test(n)?Scissors:/cafe|coffee|cafeter/.test(n)?Coffee:/panader|bakery|pasteler|reposter/.test(n)?Croissant:/gimnas|fitness|gym|deporte/.test(n)?Dumbbell:/restaurant|comida|alimenta|food|gastronom/.test(n)?Utensils:/tienda|comercio|retail|shop|supermerc|insumo/.test(n)?ShoppingBag:Store;
}
// Identidad comercial de la tarjeta, independiente del tema de navegación.
// No se modifican los colores institucionales de FidelizaPRO.
const colorTarjeta=(v:unknown,f:string)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
function luzTarjeta(hex:string){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrasteTarjeta(a:string,b:string){const x=luzTarjeta(a),y=luzTarjeta(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function textoSeguroTarjeta(fondo:string,preferido:string){
 return contrasteTarjeta(fondo,preferido)>=4.5?preferido:contrasteTarjeta(fondo,"#FFFFFF")>=contrasteTarjeta(fondo,"#000000")?"#FFFFFF":"#000000";
}
function variablesTarjeta(marca:MarcaCliente):CSSProperties{
 const fondo=colorTarjeta(marca.fondo,"#111827"),acento=colorTarjeta(marca.principal,"#14B8A6");
 const texto=textoSeguroTarjeta(fondo,colorTarjeta(marca.texto,"#FFFFFF"));
 const borde=contrasteTarjeta(fondo,acento)>=3?acento:texto;
 return {"--ft-fondo":fondo,"--fc-texto":texto,"--fc-acento":acento,"--fc-acento-text":textoSeguroTarjeta(acento,"#FFFFFF"),"--ft-borde":borde,"--fc-line":texto+"40"} as CSSProperties;
}
function TarjetaDinamica({programa,idioma,categoria,marco,marca}:{programa:TarjetaPrograma;idioma:IdiomaCliente;categoria:string;marco?:string|null;marca:MarcaCliente}){
 const t=tarjetasTextos[idioma], [pagina,setPagina]=useState(0);
 const meta=programa.effective_target_quantity;
 const completas=BigInt(programa.accumulated_quantity)>BigInt(meta)?meta:Number(BigInt(programa.accumulated_quantity));
 const porPagina=24,paginas=Math.ceil(meta/porPagina),actual=Math.min(pagina,paginas-1),desde=actual*porPagina,hasta=Math.min(meta,desde+porPagina);
 const porcentaje=Math.floor(completas*100/meta),Icono=iconoTarjeta(categoria),transicion=programa.program_status==="transition";
 return <article className="fpc-box fpc-tarjeta" data-frame={marco==="elegante"||marco==="sin_marco"?marco:"moderno"} style={variablesTarjeta(marca)}>
   <div className="fpc-row"><CreditCard size={21}/><h3>{programa.name}</h3></div>
   {programa.description&&<p className="fpc-card-description">{programa.description}</p>}
   <div className="fpc-card-progress"><span>{t.progress}</span><strong>{numeroTarjeta(programa.accumulated_quantity,idioma)} / {numeroTarjeta(meta,idioma)}</strong><b>{porcentaje}%</b></div>
   <div className="fpc-stamps" role="img" aria-label={t.progress+": "+numeroTarjeta(completas,idioma)+" / "+numeroTarjeta(meta,idioma)}>
     {Array.from({length:hasta-desde},(_,i)=><span key={desde+i} className="fpc-stamp" data-filled={desde+i<completas} aria-hidden="true">{desde+i<completas?<Check size={21} strokeWidth={3}/>:<Icono size={21}/>}</span>)}
   </div>
   {paginas>1&&<div className="fpc-stamp-nav"><button type="button" className="fpc-button" aria-label={t.previous} disabled={actual===0} onClick={()=>setPagina(actual-1)}><ChevronLeft size={18}/></button><small>{t.slots} {numeroTarjeta(desde+1,idioma)}–{numeroTarjeta(hasta,idioma)} / {numeroTarjeta(meta,idioma)}</small><button type="button" className="fpc-button" aria-label={t.following} disabled={actual===paginas-1} onClick={()=>setPagina(actual+1)}><ChevronRight size={18}/></button></div>}
   <div className="fpc-progress-track" role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}><div style={{width:porcentaje+"%"}}/></div>
   {!transicion&&programa.remaining_quantity!=="0"&&<small>{t.remaining} <strong>{numeroTarjeta(programa.remaining_quantity,idioma)}</strong> {t.units}.</small>}
   <div className="fpc-next-reward"><Gift size={25}/><div><small>{t.next}</small><strong>{programa.reward_name}</strong></div></div>
   {!transicion&&<>{typeof programa.minimum_amount==="number"&&<small>{t.min}: {monedaTarjeta(programa.minimum_amount,programa.currency_code,idioma)}</small>}{typeof programa.maximum_amount==="number"&&<small>{t.max}: {monedaTarjeta(programa.maximum_amount,programa.currency_code,idioma)}</small>}{programa.service_name&&<small>{t.service}: {programa.service_name}</small>}</>}
   <small>{t.cycles}: {numeroTarjeta(programa.completed_cycles,idioma)}</small>
   <div className="fpc-row"><CalendarDays size={16}/><small>{transicion? t.deadline+": "+fechaTarjeta(programa.closing_deadline_at,idioma):programa.expires_at?t.valid+": "+fechaTarjeta(programa.expires_at,idioma):t.noEnd}</small></div>
   {transicion&&<p className="fpc-card-warning">{t.transitionHelp}</p>}
 </article>;
}
function PremioTarjeta({premio,idioma}:{premio:PremioPersonal;idioma:IdiomaCliente}){
 const t=tarjetasTextos[idioma],estado=premio.can_redeem?t.available:premio.status==="redeemed"?t.redeemed:premio.status==="expired"?t.expired:premio.status==="reversed"?t.reversed:t.status;
 return <article className="fpc-box fpc-premio" data-available={premio.can_redeem}>
   <div className="fpc-row"><Gift size={23}/><strong>{premio.reward_name}</strong><small>{estado===premio.status?t.status:estado}</small></div>
   {premio.can_redeem&&<p>{t.claimBy}: <strong>{fechaTarjeta(premio.expires_at,idioma)}</strong></p>}
   {premio.earned_at&&<small>{t.earned}: {fechaTarjeta(premio.earned_at,idioma)}</small>}
   {premio.redeemed_at&&<small>{t.redeemedAt}: {fechaTarjeta(premio.redeemed_at,idioma)}</small>}
 </article>;
}

// Historial de solo lectura: misma fuente unificada del panel. Cada consulta
// devuelve una página de la ficha autorizada, nunca una lista del negocio.
const filtrosHistoria=["all","operation","purchase","visit","adjustment","redemption","reversal"] as const;
type FiltroHistoria=typeof filtrosHistoria[number];
type ModoHistoria="resumen"|"historial"|"visitas"|"canjes";
type EfectoHistoria={program_name:string|null;rule_type:string|null;movement_type:string|null;quantity_change:string|null;balance_after:string|null};
type EventoHistoria={event_id:string;event_at:string|null;category:string;event_type:string;event_status:string;amount:string|null;currency_code:string|null;points_delta:string|null;points_balance_after:string|null;reward_name:string|null;service_name:string|null;product_quantity:string|null;program_effects:EfectoHistoria[]};
type ResumenHistoria={purchases:number;visits:number;services:number;renewals:number;redemptions:number};
type DatosHistoria={business_id:string;customer_id:string;time_zone:string;server_time:string;filter:FiltroHistoria;page:number;page_size:10;total_pages:number;total_records:number;summary:ResumenHistoria;records:EventoHistoria[]};
const historiaTextos={
 ES:{title:"Mi actividad",confirmedOnly:"Operaciones confirmadas",purchases:"Compras",visits:"Visitas",redemptions:"Canjes",all:"Todos",operation:"Operaciones",purchase:"Compra",visit:"Visita",adjustment:"Ajustes",redemption:"Canjes",reversal:"Reversiones",service:"Servicio",monthly_renewal:"Renovación mensual",points_movement:"Movimiento de puntos",program_movement:"Movimiento de programa",earned_redemption:"Canje de recompensa",legacy_redemption:"Canje por puntos",operation_reversal:"Reversión de operación",points_reversal:"Reversión de puntos",program_reversal:"Reversión de programa",confirmed:"Confirmado",reversed:"Revertido",reversal_applied:"Reversión aplicada",incomplete:"En revisión",loading:"Consultando tu historial…",failed:"No pudimos consultar tu historial. Inténtalo nuevamente.",empty:"No tienes movimientos registrados en esta consulta.",retry:"Actualizar",previous:"Anterior",next:"Siguiente",page:"Página",of:"de",records:"Movimientos",points:"Puntos",balance:"Saldo después del movimiento",amount:"Valor de compra",qty:"Cantidad",program:"Programa",change:"Cambio de progreso",programBalance:"Saldo del programa",details:"Detalle de recompensas canjeadas",filter:"Filtrar historial",serviceName:"Servicio registrado",time:"Horario del negocio"},
 EN:{title:"My activity",confirmedOnly:"Confirmed transactions",purchases:"Purchases",visits:"Visits",redemptions:"Redemptions",all:"All",operation:"Transactions",purchase:"Purchase",visit:"Visit",adjustment:"Adjustments",redemption:"Redemptions",reversal:"Reversals",service:"Service",monthly_renewal:"Monthly renewal",points_movement:"Points movement",program_movement:"Program movement",earned_redemption:"Reward redemption",legacy_redemption:"Points redemption",operation_reversal:"Transaction reversal",points_reversal:"Points reversal",program_reversal:"Program reversal",confirmed:"Confirmed",reversed:"Reversed",reversal_applied:"Reversal applied",incomplete:"Under review",loading:"Loading your history…",failed:"Couldn't load your history. Try again.",empty:"No transactions are recorded for this view.",retry:"Refresh",previous:"Previous",next:"Next",page:"Page",of:"of",records:"Transactions",points:"Points",balance:"Balance after transaction",amount:"Purchase amount",qty:"Quantity",program:"Program",change:"Progress change",programBalance:"Program balance",details:"Redeemed reward details",filter:"Filter history",serviceName:"Recorded service",time:"Business time zone"},
 PT:{title:"Minha atividade",confirmedOnly:"Operações confirmadas",purchases:"Compras",visits:"Visitas",redemptions:"Resgates",all:"Todos",operation:"Operações",purchase:"Compra",visit:"Visita",adjustment:"Ajustes",redemption:"Resgates",reversal:"Estornos",service:"Serviço",monthly_renewal:"Renovação mensal",points_movement:"Movimento de pontos",program_movement:"Movimento de programa",earned_redemption:"Resgate de prêmio",legacy_redemption:"Resgate por pontos",operation_reversal:"Estorno de operação",points_reversal:"Estorno de pontos",program_reversal:"Estorno de programa",confirmed:"Confirmado",reversed:"Estornado",reversal_applied:"Estorno aplicado",incomplete:"Em revisão",loading:"Consultando seu histórico…",failed:"Não foi possível consultar seu histórico. Tente novamente.",empty:"Não há movimentos registrados nesta consulta.",retry:"Atualizar",previous:"Anterior",next:"Próximo",page:"Página",of:"de",records:"Movimentos",points:"Pontos",balance:"Saldo após o movimento",amount:"Valor da compra",qty:"Quantidade",program:"Programa",change:"Alteração de progresso",programBalance:"Saldo do programa",details:"Detalhes dos prêmios resgatados",filter:"Filtrar histórico",serviceName:"Serviço registrado",time:"Fuso do negócio"},
 FR:{title:"Mon activité",confirmedOnly:"Opérations confirmées",purchases:"Achats",visits:"Visites",redemptions:"Échanges",all:"Tous",operation:"Opérations",purchase:"Achat",visit:"Visite",adjustment:"Ajustements",redemption:"Échanges",reversal:"Annulations",service:"Service",monthly_renewal:"Renouvellement mensuel",points_movement:"Mouvement de points",program_movement:"Mouvement de programme",earned_redemption:"Échange de récompense",legacy_redemption:"Échange de points",operation_reversal:"Annulation d’opération",points_reversal:"Annulation de points",program_reversal:"Annulation de programme",confirmed:"Confirmé",reversed:"Annulé",reversal_applied:"Annulation appliquée",incomplete:"En cours de vérification",loading:"Consultation de votre historique…",failed:"Impossible de consulter votre historique. Réessayez.",empty:"Aucun mouvement enregistré pour cette consultation.",retry:"Actualiser",previous:"Précédent",next:"Suivant",page:"Page",of:"sur",records:"Mouvements",points:"Points",balance:"Solde après le mouvement",amount:"Montant de l’achat",qty:"Quantité",program:"Programme",change:"Variation de progression",programBalance:"Solde du programme",details:"Détails des récompenses échangées",filter:"Filtrer l’historique",serviceName:"Service enregistré",time:"Fuseau du commerce"},
 IT:{title:"La mia attività",confirmedOnly:"Operazioni confermate",purchases:"Acquisti",visits:"Visite",redemptions:"Riscatti",all:"Tutti",operation:"Operazioni",purchase:"Acquisto",visit:"Visita",adjustment:"Rettifiche",redemption:"Riscatti",reversal:"Storni",service:"Servizio",monthly_renewal:"Rinnovo mensile",points_movement:"Movimento punti",program_movement:"Movimento programma",earned_redemption:"Riscatto premio",legacy_redemption:"Riscatto punti",operation_reversal:"Storno operazione",points_reversal:"Storno punti",program_reversal:"Storno programma",confirmed:"Confermato",reversed:"Stornato",reversal_applied:"Storno applicato",incomplete:"In verifica",loading:"Consultazione dello storico…",failed:"Impossibile consultare lo storico. Riprova.",empty:"Nessun movimento registrato per questa vista.",retry:"Aggiorna",previous:"Precedente",next:"Successivo",page:"Pagina",of:"di",records:"Movimenti",points:"Punti",balance:"Saldo dopo il movimento",amount:"Importo dell’acquisto",qty:"Quantità",program:"Programma",change:"Variazione del progresso",programBalance:"Saldo del programma",details:"Dettagli dei premi riscattati",filter:"Filtra storico",serviceName:"Servizio registrato",time:"Fuso orario dell’attività"}
} as const;
const countHistoria=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const strHistoria=(v:unknown):v is string|null=>v===null||typeof v==="string";
const intHistoria=(v:unknown):v is string|null=>v===null||(typeof v==="string"&&/^-?\d{1,19}$/.test(v));
const idHistoria=/^(operation|operation_reversal|earned_redemption|legacy_redemption|points|program):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function validarHistoria(value:unknown,business:string,customer:string,filtro:FiltroHistoria,pagina:number):DatosHistoria{
 if(!value||typeof value!=="object")throw new Error("Historial");
 const h=value as DatosHistoria;
 if(h.business_id!==business||h.customer_id!==customer||h.filter!==filtro||h.page_size!==10||
 !countHistoria(h.total_records)||!countHistoria(h.total_pages)||h.total_pages!==Math.max(1,Math.ceil(h.total_records/10))||
 h.page!==Math.min(pagina,h.total_pages)||!h.summary||!["purchases","visits","services","renewals","redemptions"].every(k=>countHistoria(h.summary[k as keyof ResumenHistoria]))||
 typeof h.time_zone!=="string"||typeof h.server_time!=="string"||!Number.isFinite(Date.parse(h.server_time))||
 !Array.isArray(h.records)||h.records.length!==Math.min(10,Math.max(0,h.total_records-(h.page-1)*10)))throw new Error("Historial");
 // Valida zona horaria sin adivinar la ubicación del cliente.
 new Intl.DateTimeFormat("es-CO",{timeZone:h.time_zone});
 const ids=new Set<string>();
 for(const r of h.records){
   if(!r||!idHistoria.test(r.event_id)||ids.has(r.event_id)||!["operation","adjustment","redemption","reversal"].includes(r.category)||
   typeof r.event_type!=="string"||!r.event_type||!["confirmed","reversed","reversal_applied","incomplete"].includes(r.event_status)||
   (r.event_at!==null&&(typeof r.event_at!=="string"||!Number.isFinite(Date.parse(r.event_at))))||
   !intHistoria(r.points_delta)||!intHistoria(r.points_balance_after)||!intHistoria(r.product_quantity)||
   !strHistoria(r.amount)||!strHistoria(r.currency_code)||!strHistoria(r.reward_name)||!strHistoria(r.service_name)||
   !Array.isArray(r.program_effects)||!r.program_effects.every(e=>e&&strHistoria(e.program_name)&&strHistoria(e.rule_type)&&strHistoria(e.movement_type)&&intHistoria(e.quantity_change)&&intHistoria(e.balance_after)))throw new Error("Historial");
   ids.add(r.event_id);
 }
 return h;
}
function fechaHistoria(s:string|null,idioma:IdiomaCliente,zona:string){
 try{return s?new Intl.DateTimeFormat(locales[idioma],{dateStyle:"medium",timeStyle:"short",timeZone:zona}).format(new Date(s)):"—";}catch{return "—";}
}
function importeHistoria(s:string,code:string|null,idioma:IdiomaCliente){
 if(!/^-?\d+(?:\.\d+)?$/.test(s))return s;
 const n=Number(s);
 if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)return s+(code?" "+code:"");
 try{return new Intl.NumberFormat(locales[idioma],code&&/^[A-Z]{3}$/.test(code)?{style:"currency",currency:code}:{style:"decimal"}).format(n);}catch{return s+(code?" "+code:"");}
}
function cambioHistoria(s:string,idioma:IdiomaCliente){return (BigInt(s)>BigInt(0)?"+":"")+numeroTarjeta(s,idioma);}
function HistorialPersonal({business,customer,source,idioma,supabase,modo}:{business:string;customer:string;source:"device"|"email"|null;idioma:IdiomaCliente;supabase:ReturnType<typeof createClient>;modo:ModoHistoria}){
 const t=historiaTextos[idioma];
 const [filtro,setFiltro]=useState<FiltroHistoria>("all"),[pagina,setPagina]=useState(1),[revision,setRevision]=useState(0);
 const tipo:FiltroHistoria=modo==="visitas"?"visit":modo==="canjes"?"redemption":modo==="resumen"?"all":filtro;
 const queryKey=[business,customer,source,modo,tipo,pagina,revision].join(":");
 const [estado,setEstado]=useState<{key:string;error?:boolean;datos?:DatosHistoria}|null>(null);
 const visible=estado?.key===queryKey?estado:null;
 useEffect(()=>{
   let activo=true;const controller=new AbortController();
   void (async()=>{
     try{
       let data:unknown;
       if(source==="device"){
         const q=new URLSearchParams({seccion:"historial",tipo,pagina:String(pagina)});
         const response=await fetch("/api/cliente/dispositivo/"+encodeURIComponent(business)+"?"+q.toString(),{credentials:"same-origin",cache:"no-store",signal:controller.signal});
         const r=await response.json();
         if(!response.ok||r?.ok!==true)throw new Error("Historial");
         data=r.historial;
       }else if(source==="email"){
         const r=await supabase.rpc("fp_cliente_historial_email",{p_business_id:business,p_tipo:tipo,p_pagina:pagina});
         if(r.error)throw r.error;
         data=r.data;
       }else throw new Error("Historial");
       const datos=validarHistoria(data,business,customer,tipo,pagina);
       if(activo)setEstado({key:queryKey,datos});
     }catch{if(activo)setEstado({key:queryKey,error:true});}
   })();
   return()=>{activo=false;controller.abort();};
 },[business,customer,source,modo,tipo,pagina,revision,queryKey,supabase]);
 const datos=visible?.datos;
 const refrescar=()=>setRevision(n=>n+1);
 const cambiar=(v:FiltroHistoria)=>{setFiltro(v);setPagina(1);};
 const resumen=datos?<div className="fpc-history-summary">
   <div><ShoppingCart size={21}/><small>{t.purchases}</small><strong>{numeroTarjeta(datos.summary.purchases,idioma)}</strong></div>
   <div><CalendarDays size={21}/><small>{t.visits}</small><strong>{numeroTarjeta(datos.summary.visits,idioma)}</strong></div>
   <div><TicketCheck size={21}/><small>{t.redemptions}</small><strong>{numeroTarjeta(datos.summary.redemptions,idioma)}</strong></div>
 </div>:null;
 const cabecera=<div className="fpc-row fpc-history-heading"><h2><History size={21}/>{modo==="resumen"?t.title:modo==="visitas"?t.visits:modo==="canjes"?t.redemptions:t.records}</h2><button type="button" className="fpc-button fpc-refresh" onClick={refrescar} aria-label={t.retry}><RefreshCw size={17}/></button></div>;
 return <section className="fpc-history">
   {cabecera}
   {modo==="historial"&&<div className="fpc-history-filters" role="group" aria-label={t.filter}>{filtrosHistoria.map(f=><button type="button" key={f} aria-pressed={tipo===f} onClick={()=>cambiar(f)}>{f==="purchase"?t.purchases:f==="visit"?t.visits:t[f]}</button>)}</div>}
   {!visible&&<p role="status" className="fpc-box">{t.loading}</p>}
   {visible?.error&&<div className="fpc-box"><p role="alert">{t.failed}</p><button type="button" className="fpc-button" onClick={refrescar}>{t.retry}</button></div>}
   {datos&&<>
     {(modo==="resumen"||modo==="historial")&&<><small>{t.confirmedOnly}</small>{resumen}</>}
     {modo==="visitas"&&<div className="fpc-box fpc-history-total"><CalendarDays size={25}/><strong>{numeroTarjeta(datos.summary.visits,idioma)}</strong><span>{t.confirmedOnly}</span></div>}
     {modo==="canjes"&&<div className="fpc-box fpc-history-total"><TicketCheck size={25}/><strong>{numeroTarjeta(datos.summary.redemptions,idioma)}</strong><span>{t.confirmedOnly}</span></div>}
     {modo!=="resumen"&&<>
       <div className="fpc-row fpc-history-count"><strong>{numeroTarjeta(datos.total_records,idioma)} {t.records.toLowerCase()}</strong><small>{t.time}: {datos.time_zone}</small></div>
       {datos.records.length===0?<p className="fpc-box">{t.empty}</p>:datos.records.map(r=>{
         const Icono=r.category==="reversal"?RotateCcw:r.category==="redemption"?Gift:r.event_type==="visit"?CalendarDays:r.event_type==="purchase"?ShoppingCart:Coins;
         const label=Object.hasOwn(t,r.event_type)?t[r.event_type as keyof typeof t]:t.operation;
         const status=t[r.event_status as "confirmed"|"reversed"|"reversal_applied"|"incomplete"];
         return <article className="fpc-box fpc-history-event" key={r.event_id}>
           <div className="fpc-row"><Icono size={22}/><strong>{label}</strong><span className="fpc-history-status" data-status={r.event_status}>{status}</span></div>
           <small>{fechaHistoria(r.event_at,idioma,datos.time_zone)}</small>
           {r.reward_name&&<strong>{r.reward_name}</strong>}
           {r.service_name&&<p>{t.serviceName}: {r.service_name}</p>}
           {r.amount!==null&&<p>{t.amount}: <strong>{importeHistoria(r.amount,r.currency_code,idioma)}</strong></p>}
           {r.product_quantity!==null&&<small>{t.qty}: {numeroTarjeta(r.product_quantity,idioma)}</small>}
           {r.points_delta!==null&&<p className="fpc-history-delta" data-negative={BigInt(r.points_delta)<BigInt(0)}>{cambioHistoria(r.points_delta,idioma)} {t.points.toLowerCase()}</p>}
           {r.points_balance_after!==null&&<small>{t.balance}: {numeroTarjeta(r.points_balance_after,idioma)}</small>}
           {r.program_effects.map((e,i)=><div className="fpc-history-effect" key={i}><strong>{e.program_name||t.program}</strong>{e.quantity_change!==null&&<small>{t.change}: {cambioHistoria(e.quantity_change,idioma)}</small>}{e.balance_after!==null&&<small>{t.programBalance}: {numeroTarjeta(e.balance_after,idioma)}</small>}</div>)}
         </article>;
       })}
       {datos.total_pages>1&&<div className="fpc-history-pagination"><button type="button" className="fpc-button" aria-label={t.previous} disabled={datos.page<=1} onClick={()=>setPagina(datos.page-1)}><ChevronLeft size={19}/></button><small>{t.page} {numeroTarjeta(datos.page,idioma)} {t.of} {numeroTarjeta(datos.total_pages,idioma)}</small><button type="button" className="fpc-button" aria-label={t.next} disabled={datos.page>=datos.total_pages} onClick={()=>setPagina(datos.page+1)}><ChevronRight size={19}/></button></div>}
     </>}
   </>}
 </section>;
}

// NEG-25.2.4.2.4.3.8.2: actualización del código sin cerrar la sesión.
// Una carga inicial puede actualizarse sola; si el cliente ya está usando
// el portal, se ofrece actualizar con un toque para no perder su trabajo.
const versionValida=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9._-]{1,253}$/.test(v);
const textosVersion:Record<IdiomaCliente,[string,string]>={
 ES:["Nueva versión disponible","Actualizar"],
 EN:["New version available","Update"],
 PT:["Nova versão disponível","Atualizar"],
 FR:["Nouvelle version disponible","Actualiser"],
 IT:["Nuova versione disponibile","Aggiorna"]
};
function actualizarPortal(version:string){
 if(!versionValida(version)||document.visibilityState==="hidden")return;
 const url=new URL(window.location.href);
 // No reenviar un secreto de invitación ni interferir con la activación.
 if(url.hash)return;
 if(url.searchParams.get("fpv")===version){window.location.reload();return;}
 url.searchParams.set("fpv",version);
 window.location.replace(url.href);
}
function useVersionPortal(version:string|null|undefined,activo:boolean,bloqueado:boolean){
 const [nueva,setNueva]=useState<string|null>(null);
 const bloqueo=useRef(bloqueado);bloqueo.current=bloqueado;
 const primera=useRef(true);
 useEffect(()=>{
   if(!activo||!versionValida(version)){setNueva(null);return;}
   let vigente=true,consultando=false;
   let automatico=primera.current;
   primera.current=false;
   const cancelarAuto=()=>{automatico=false;};
   const controller=new AbortController();
   const verificar=async()=>{
     if(!vigente||consultando||document.visibilityState==="hidden")return;
     consultando=true;
     try{
       const r=await fetch("/api/version?_="+Date.now(),{cache:"no-store",credentials:"same-origin",signal:controller.signal});
       if(!r.ok)return;
       const data=await r.json();
       if(!vigente||data?.ok!==true||!versionValida(data.version))return;
       if(data.version===version){setNueva(null);return;}
       const url=new URL(window.location.href);
       // El parámetro de revisión evita repetir indefinidamente una recarga
       // automática si el navegador o una CDN sigue entregando código antiguo.
       if(automatico&&!bloqueo.current&&!url.hash&&document.visibilityState==="visible"&&
          url.searchParams.get("fpv")!==data.version&&
          !document.activeElement?.matches("input,textarea,select,[contenteditable=true]")){
         automatico=false;
         actualizarPortal(data.version);
       }
       setNueva(data.version);
     }catch{
       // Una caída de internet no cambia la sesión ni impide usar la tarjeta.
     }finally{consultando=false;automatico=false;}
   };
   const revisar=()=>{cancelarAuto();void verificar();};
   document.addEventListener("pointerdown",cancelarAuto,true);
   document.addEventListener("keydown",cancelarAuto,true);
   window.addEventListener("focus",revisar);
   window.addEventListener("pageshow",revisar);
   document.addEventListener("visibilitychange",revisar);
   void verificar();
   const timer=window.setInterval(revisar,60000);
   return ()=>{
     vigente=false;controller.abort();window.clearInterval(timer);
     document.removeEventListener("pointerdown",cancelarAuto,true);
     document.removeEventListener("keydown",cancelarAuto,true);
     window.removeEventListener("focus",revisar);
     window.removeEventListener("pageshow",revisar);
     document.removeEventListener("visibilitychange",revisar);
   };
 },[version,activo]);
 return nueva;
}

// NEG-25.2.4.2.5.7.2.5 — Solicitud asistida. No identifica ni autentica
// al cliente: únicamente prepara un mensaje con los datos que él escribe.
const solicitudTextos={
 ES:{title:"Solicitar mi acceso",help:"Introduce tus datos para que el negocio pueda localizar tu tarjeta.",name:"Nombre y apellidos",country:"País e indicativo",phone:"Número de celular registrado",choose:"Selecciona tu país",send:"Solicitar por WhatsApp",close:"Cancelar",preview:"Vista previa del mensaje",hint:"Escribe solo el número, sin el indicativo.",invalid:"Verifica el número registrado y el país.",privacy:"Los datos se incluirán en el mensaje de WhatsApp. No compartas tu PIN.",greet:"Hola,",intro:"Me gustaría activar o recuperar el acceso a mi tarjeta digital de FidelizaPRO.",nameLabel:"Nombre",phoneLabel:"Celular",end:"¿Podrían verificar mi registro y enviarme mi enlace privado? Muchas gracias."},
 EN:{title:"Request my access",help:"Enter your details so the business can locate your card.",name:"Full name",country:"Country and calling code",phone:"Registered mobile number",choose:"Select your country",send:"Request via WhatsApp",close:"Cancel",preview:"Message preview",hint:"Enter only your number, without the country code.",invalid:"Check your registered number and country.",privacy:"The details will be included in the WhatsApp message. Do not share your PIN.",greet:"Hello,",intro:"I would like to activate or recover access to my FidelizaPRO digital loyalty card.",nameLabel:"Name",phoneLabel:"Mobile",end:"Could you verify my registration and send me my private link? Thank you."},
 PT:{title:"Solicitar meu acesso",help:"Informe seus dados para que o estabelecimento possa localizar seu cartão.",name:"Nome completo",country:"País e código",phone:"Celular cadastrado",choose:"Selecione seu país",send:"Solicitar pelo WhatsApp",close:"Cancelar",preview:"Prévia da mensagem",hint:"Digite apenas o número, sem o código do país.",invalid:"Confira o número cadastrado e o país.",privacy:"Os dados serão incluídos na mensagem do WhatsApp. Não compartilhe seu PIN.",greet:"Olá,",intro:"Gostaria de ativar ou recuperar o acesso ao meu cartão digital FidelizaPRO.",nameLabel:"Nome",phoneLabel:"Celular",end:"Poderiam verificar meu cadastro e enviar meu link privado? Muito obrigado."},
 FR:{title:"Demander mon accès",help:"Saisissez vos coordonnées pour que le commerce puisse retrouver votre carte.",name:"Nom complet",country:"Pays et indicatif",phone:"Téléphone portable enregistré",choose:"Sélectionnez votre pays",send:"Demander via WhatsApp",close:"Annuler",preview:"Aperçu du message",hint:"Saisissez uniquement le numéro, sans indicatif.",invalid:"Vérifiez le numéro enregistré et le pays.",privacy:"Les données seront incluses dans le message WhatsApp. Ne partagez pas votre PIN.",greet:"Bonjour,",intro:"Je souhaite activer ou récupérer l’accès à ma carte numérique FidelizaPRO.",nameLabel:"Nom",phoneLabel:"Téléphone",end:"Pourriez-vous vérifier mon inscription et m’envoyer mon lien privé ? Merci."},
 IT:{title:"Richiedi il mio accesso",help:"Inserisci i tuoi dati per consentire all’attività di trovare la tua carta.",name:"Nome e cognome",country:"Paese e prefisso",phone:"Cellulare registrato",choose:"Seleziona il tuo paese",send:"Richiedi tramite WhatsApp",close:"Annulla",preview:"Anteprima del messaggio",hint:"Inserisci solo il numero, senza prefisso.",invalid:"Verifica il numero registrato e il paese.",privacy:"I dati saranno inclusi nel messaggio WhatsApp. Non condividere il tuo PIN.",greet:"Ciao,",intro:"Vorrei attivare o recuperare l’accesso alla mia carta digitale FidelizaPRO.",nameLabel:"Nome",phoneLabel:"Cellulare",end:"Potreste verificare la mia registrazione e inviarmi il mio link privato? Grazie."}
} as const;

// NEG-25.2.4.2.5.7.2.6 — Misma ventana, motivo explícito de recuperación.
const solicitudRecuperacion={
 ES:{title:"Recuperar mi PIN",help:"Introduce tus datos registrados. El negocio verificará tu identidad y podrá enviarte un enlace privado para crear un nuevo PIN.",send:"Solicitar recuperación por WhatsApp",intro:"He olvidado mi PIN personal de FidelizaPRO y me gustaría recuperar el acceso a mi tarjeta digital.",end:"¿Podrían verificar mi identidad y enviarme un enlace privado para crear un nuevo PIN? Muchas gracias."},
 EN:{title:"Recover my PIN",help:"Enter your registered details. The business will verify your identity and can send a private link to create a new PIN.",send:"Request recovery via WhatsApp",intro:"I forgot my personal FidelizaPRO PIN and would like to recover access to my digital card.",end:"Could you verify my identity and send me a private link to create a new PIN? Thank you."},
 PT:{title:"Recuperar meu PIN",help:"Informe seus dados cadastrados. O estabelecimento verificará sua identidade e poderá enviar um link privado para criar um novo PIN.",send:"Solicitar recuperação pelo WhatsApp",intro:"Esqueci meu PIN pessoal do FidelizaPRO e gostaria de recuperar o acesso ao meu cartão digital.",end:"Poderiam verificar minha identidade e enviar um link privado para criar um novo PIN? Muito obrigado."},
 FR:{title:"Récupérer mon PIN",help:"Saisissez vos coordonnées enregistrées. Le commerce vérifiera votre identité et pourra envoyer un lien privé pour créer un nouveau PIN.",send:"Demander la récupération via WhatsApp",intro:"J’ai oublié mon PIN personnel FidelizaPRO et je souhaite récupérer l’accès à ma carte numérique.",end:"Pourriez-vous vérifier mon identité et m’envoyer un lien privé pour créer un nouveau PIN ? Merci."},
 IT:{title:"Recupera il mio PIN",help:"Inserisci i tuoi dati registrati. L’attività verificherà la tua identità e potrà inviarti un link privato per creare un nuovo PIN.",send:"Richiedi il recupero tramite WhatsApp",intro:"Ho dimenticato il mio PIN personale FidelizaPRO e vorrei recuperare l’accesso alla mia carta digitale.",end:"Potreste verificare la mia identità e inviarmi un link privato per creare un nuovo PIN? Grazie."}
} as const;
type ModoSolicitud="access"|"reset";

function SolicitudAcceso({idioma,negocio,phone,modo,cerrar}:{idioma:IdiomaCliente;negocio:string;phone:string;modo:ModoSolicitud;cerrar:()=>void}){
 const t=modo==="reset"?{...solicitudTextos[idioma],...solicitudRecuperacion[idioma]}:solicitudTextos[idioma];
 const dialogo=useRef<HTMLDialogElement>(null);
 const nombreInput=useRef<HTMLInputElement>(null);
 const [nombre,setNombre]=useState("");
 const [pais,setPais]=useState<string>(()=>normalizarTelefono("+"+phone).pais??"");
 const [numero,setNumero]=useState("");
 const nombres=useMemo(()=>new Intl.DisplayNames([locales[idioma]],{type:"region",fallback:"code"}),[idioma]);
 const opciones=useMemo(()=>obtenerPaisesTelefono().sort((a,b)=>(nombres.of(a.pais)??a.pais).localeCompare(nombres.of(b.pais)??b.pais,locales[idioma])),[nombres,idioma]);
 const prefijo=opciones.find(x=>x.pais===pais)?.prefijo??"+";
 const normalizado=normalizarTelefono(numero,pais||null);
 const internacional=normalizado.valido&&normalizado.pais===pais&&normalizado.internacional&&/^\+[1-9]\d{6,14}$/.test(normalizado.internacional)?normalizado.internacional:null;
 const n=nombre.trim();
 const nombreValido=n.length>0&&n.length<=150&&!/[\u0000-\u001f\u007f]/.test(n);
 const marca=negocio.replace(/[\u0000-\u001f\u007f]/g," ").trim();
 const saludo=t.greet+" "+marca+". "+t.intro;
 const mensaje=saludo+"\n\n*"+t.nameLabel+":* "+(nombreValido?n:t.name)+"\n*"+t.phoneLabel+":* "+(internacional??t.phone)+"\n\n"+t.end;
 const url=nombreValido&&internacional&&safePhone(phone)===phone?"https://wa.me/"+phone+"?text="+encodeURIComponent(mensaje):null;
 useEffect(()=>{
  const d=dialogo.current;
  if(!d)return;
  if(typeof d.showModal==="function"){if(!d.open)d.showModal();}
  else d.setAttribute("open","");
  nombreInput.current?.focus();
  return()=>{if(d.open&&typeof d.close==="function")d.close();};
 },[]);
 function ajustar(valor:string){
  if(/^\s*(?:\+|00)/.test(valor)){
   const r=normalizarTelefono(valor);
   if(r.valido&&r.pais&&r.nacional){setPais(r.pais);setNumero(r.nacional);return;}
  }
  setNumero(valor);
 }
 return <dialog className="fpc-request" ref={dialogo} aria-modal="true" aria-labelledby="fpc-request-title" onCancel={e=>{e.preventDefault();cerrar();}}>
  <div className="fpc-request-body">
   <h2 id="fpc-request-title"><MessageCircle size={25} aria-hidden="true"/>{t.title}</h2>
   <p>{t.help}</p>
   <label>{t.name}<input ref={nombreInput} className="fpc-input" type="text" autoComplete="name" maxLength={150} value={nombre} onChange={e=>setNombre(e.target.value)}/></label>
   <label>{t.country}<select className="fpc-input" autoComplete="country" value={pais} onChange={e=>{setPais(e.target.value);setNumero("");}}><option value="">{t.choose}</option>{opciones.map(x=><option key={x.pais} value={x.pais}>{nombres.of(x.pais)??x.pais} ({x.prefijo})</option>)}</select></label>
   <label>{t.phone}<div className="fpc-request-phone"><span aria-hidden="true">{prefijo}</span><input className="fpc-input" type="tel" inputMode="tel" autoComplete="tel-national" disabled={!pais} maxLength={40} value={numero} onChange={e=>ajustar(e.target.value)} aria-describedby="fpc-request-hint"/></div></label>
   <small id="fpc-request-hint">{numero&&!internacional?t.invalid:t.hint}</small>
   {url?<a className="fpc-button fpc-request-wa" href={url} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} aria-hidden="true"/>{t.send}</a>:<button type="button" className="fpc-button fpc-request-wa" disabled><MessageCircle size={20} aria-hidden="true"/>{t.send}</button>}
   <small>{t.preview}</small>
   <div className="fpc-request-preview"><p>{saludo}</p><p><strong>{t.nameLabel}:</strong> {nombreValido?n:t.name}<br/><strong>{t.phoneLabel}:</strong> {internacional??t.phone}</p><p>{t.end}</p></div>
   <small>{t.privacy}</small>
   <button type="button" className="fpc-button" onClick={cerrar}>{t.close}</button>
  </div>
 </dialog>;
}

export default function ClienteConectado(p:Props) {
 const supabase=useMemo(()=>createClient(),[]);
 const [idioma,setIdioma]=useState<IdiomaCliente>("ES");
 const [oscuro,setOscuro]=useState(true);
 const [fase,setFase]=useState<"cargando"|"dispositivo"|"pin"|"login"|"vincular"|"listo"|"error">("cargando");
 const [ctx,setCtx]=useState<Contexto|null>(null);
 const [estadoTarjetas,setEstadoTarjetas]=useState<EstadoTarjetas|null>(null);
 const [tickTarjetas,setTickTarjetas]=useState(0);
 const [correo,setCorreo]=useState("");
 const [clave,setClave]=useState("");
 const [token,setToken]=useState("");
 const [puedeVincular,setPuedeVincular]=useState(false);
 const [ocupado,setOcupado]=useState(false);
 const [error,setError]=useState("");
 const [pin,setPin]=useState("");
 const [confirmPin,setConfirmPin]=useState("");
 const [modoPIN,setModoPIN]=useState<ModoPIN|null>(null);
 const [pinError,setPinError]=useState<ErrorPIN|null>(null);
 const [solicitud,setSolicitud]=useState<ModoSolicitud|null>(null);
 const inviteRef=useRef("");
 const pinBusy=useRef(false);
 const ending=useRef(false);
 const accessMode=useRef<"device"|"email"|null>(null);
 const deviceOnly=useRef(false);
 const emailChosen=useRef(false);
 const [mensaje,setMensaje]=useState<string|null>(null);
 const [audioError,setAudioError]=useState(false);
 const mounted=useRef(false);
 const generation=useRef(0);
 const owner=useRef<string|null>(null);
 const snapshot=useRef<{ids:Set<string>;latest:number}|null>(null);
 const audio=useRef<AudioContext|null>(null);
 const updating=useRef(false);
 const t=texto[idioma], dpin=textosPIN[idioma], dre=textosReingreso[idioma];
 // NEG-25.2.4.2.4.3.5.6.9.1: el WhatsApp comercial se actualiza
 // independientemente de la sesión personal y de las props iniciales.
 // Se consulta la MISMA RPC pública de la página, sin acceder a fichas
 // privadas, sin credenciales de servidor y sin cambiar el PIN.
 const [contactoComercial,setContactoComercial]=useState<{businessId:string;phone:string}|null>(null);
 const phone=contactoComercial?.businessId===p.businessId
   ?contactoComercial.phone:safePhone(p.whatsapp);
 useEffect(()=>{setSolicitud(null);},[p.businessId,fase,phone]);
 useEffect(()=>{
   if(!UUID.test(p.businessId))return;
   let vigente=true,consultando=false;
   const businessId=p.businessId;
   const actualizar=async()=>{
     if(!vigente||consultando||document.visibilityState==="hidden")return;
     consultando=true;
     try{
       const {data,error}=await supabase.rpc("consultar_perfil_publico_negocio",{p_business_id:businessId});
       if(!vigente||error)return;
       if(data===null){
         setContactoComercial({businessId,phone:""});
         return;
       }
       if(!data||typeof data!=="object"||Array.isArray(data)||data.id!==businessId)return;
       const raw=typeof data.whatsapp==="string"?data.whatsapp:null;
       const numero=safePhone(raw);
       setContactoComercial(prev=>prev?.businessId===businessId&&prev.phone===numero
         ?prev:{businessId,phone:numero});
     }catch{
       // No cambiar la sesión ni interrumpir el portal por un fallo temporal.
     }finally{consultando=false;}
   };
   const refrescar=()=>{void actualizar();};
   refrescar();
   const intervalo=window.setInterval(refrescar,60000);
   window.addEventListener("focus",refrescar);
   window.addEventListener("pageshow",refrescar);
   document.addEventListener("visibilitychange",refrescar);
   return ()=>{
     vigente=false;
     window.clearInterval(intervalo);
     window.removeEventListener("focus",refrescar);
     window.removeEventListener("pageshow",refrescar);
     document.removeEventListener("visibilitychange",refrescar);
   };
 },[supabase,p.businessId]);

 useEffect(()=>{
   try {const i=localStorage.getItem("fp-idioma-cliente");if(i&&Object.hasOwn(texto,i))setIdioma(i as IdiomaCliente);
   const tema=localStorage.getItem("fp-tema-cliente");if(tema==="claro")setOscuro(false);}catch{}
 },[]);
 function cambiarIdioma(i:IdiomaCliente){setIdioma(i);try{localStorage.setItem("fp-idioma-cliente",i);}catch{}}
 function cambiarTema(){setOscuro(v=>{try{localStorage.setItem("fp-tema-cliente",v?"claro":"oscuro");}catch{}return !v;});}
 const desbloquear=useCallback(async()=>{
   try{
     const C=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
     if(!C)return false;
     if(!audio.current||audio.current.state==="closed")audio.current=new C();
     if(audio.current.state!=="running")await audio.current.resume();
     return audio.current.state==="running";
   }catch{return false;}
 },[]);
 const sonar=useCallback(()=>{
   try{
     const a=audio.current;if(!a||a.state!=="running")return false;
     const ahora=a.currentTime;
     [523.25,659.25].forEach((f,i)=>{
       const o=a.createOscillator(),g=a.createGain(),inicio=ahora+i*.12;
       o.type="sine";o.frequency.value=f;
       g.gain.setValueAtTime(.0001,inicio);
       g.gain.exponentialRampToValueAtTime(.032,inicio+.025);
       g.gain.exponentialRampToValueAtTime(.0001,inicio+.19);
       o.connect(g);g.connect(a.destination);o.start(inicio);o.stop(inicio+.21);
     });
     return true;
   }catch{return false;}
 },[]);
 const ultimoTimbre=useRef(0);
 const sonarAutomatico=useCallback(()=>{
   if(document.visibilityState!=="visible"||Date.now()-ultimoTimbre.current<1500)return false;
   const ok=sonar();if(ok)ultimoTimbre.current=Date.now();return ok;
 },[sonar]);
 // Los avisos anteriores no suenan al acceder. Solo eventos nuevos posteriores
 // a la primera lectura, una vez por lote, mientras la pantalla está visible.
 const aplicar=useCallback((d:Contexto)=>{
   const old=snapshot.current;
   const ids=new Set(d.notificaciones.map(n=>n.id));
   const latest=Math.max(old?.latest??0,...d.notificaciones.map(n=>Date.parse(n.created_at)).filter(Number.isFinite));
   if(old&&d.sonido&&document.visibilityState==="visible"&&d.notificaciones.some(n=>!n.read_at&&!old.ids.has(n.id)&&Date.parse(n.created_at)>=old.latest))sonarAutomatico();
   snapshot.current={ids,latest};setCtx(d);setFase("listo");
 },[sonarAutomatico]);
 const load=useCallback(async(init=false)=>{
   if(inviteRef.current||pinBusy.current||ending.current)return;
   if(updating.current&&!init)return;
   const seq=++generation.current;
   updating.current=true;
   try{
     // Se comprueba primero la sesión del dispositivo. No depende de Supabase Auth.
     if(!emailChosen.current){
       const answer=await apiDispositivo(p.businessId);
       if(!mounted.current||seq!==generation.current)return;
       if(!answer.ok)throw new Error("Device context unavailable");
       const d=parse(answer.context??null,p.businessId);
       if(d){
         const identity="device:"+d.cliente.id;
         if(owner.current!==identity){owner.current=identity;snapshot.current=null;setMensaje(null);}
         accessMode.current="device";deviceOnly.current=true;setPuedeVincular(false);
         setError("");setPinError(null);aplicar(d);return;
       }
       if(deviceOnly.current||accessMode.current==="device"){
         owner.current=null;accessMode.current=null;snapshot.current=null;setCtx(null);setMensaje(null);
         setPuedeVincular(false);setFase("dispositivo");return;
       }
     }
     // Conserva la sesión por correo previamente vinculada; nunca usa el correo
     // del propietario para atribuirle otra ficha.
     const {data:{user},error:authError}=await supabase.auth.getUser();
     if(!mounted.current||seq!==generation.current)return;
     if(!user){
       owner.current=null;accessMode.current=null;snapshot.current=null;setCtx(null);
       setPuedeVincular(false);setFase(emailChosen.current?"login":"dispositivo");return;
     }
     if(authError)throw authError;
     if(owner.current!==user.id){owner.current=user.id;snapshot.current=null;setCtx(null);setMensaje(null);}
     const {data,error:rpcError}=await supabase.rpc("fp_cliente_mi_contexto",{p_business_id:p.businessId});
     if(!mounted.current||seq!==generation.current)return;
     if(rpcError)throw rpcError;
     const d=parse(data,p.businessId);
     if(d){accessMode.current="email";setError("");setPinError(null);aplicar(d);return;}
     accessMode.current=null;setCtx(null);snapshot.current=null;setPuedeVincular(false);
     if(!emailChosen.current){
       owner.current=null;setFase("dispositivo");return;
     }
     setFase("vincular");
     const {data:membership}=await supabase.from("business_members")
       .select("role").eq("business_id",p.businessId).eq("user_id",user.id)
       .eq("is_active",true).in("role",["owner","admin"]).maybeSingle();
     if(mounted.current&&seq===generation.current)setPuedeVincular(!!membership&&!!user.email_confirmed_at);
   }catch{
      if(mounted.current&&seq===generation.current){setCtx(null);setMensaje(null);snapshot.current=null;setFase("error");}
   }finally{if(seq===generation.current)updating.current=false;}
 },[supabase,p.businessId,aplicar]);

 const inspeccionar=useCallback(async(codigo:string)=>{
   const seq=++generation.current;
   updating.current=false;inviteRef.current=codigo;deviceOnly.current=true;emailChosen.current=false;
   accessMode.current=null;owner.current=null;snapshot.current=null;setCtx(null);setMensaje(null);
   setPuedeVincular(false);setPin("");setConfirmPin("");setModoPIN(null);setPinError(null);setError("");
   setFase("cargando");
   try{
     const ans=await apiDispositivo(p.businessId,{action:"info",token:codigo});
     if(!mounted.current||seq!==generation.current)return;
     if(!ans.ok||!ans.mode||!["initial","transfer","reset"].includes(ans.mode)){
       inviteRef.current="";setPinError(ans.code==="service_unavailable"?"service":"unavailable");
       // Si se volvió a abrir una invitación ya consumida en su navegador,
       // se permite recuperar la sesión existente, nunca se vuelve a consumir.
       await load(true);return;
     }
     setModoPIN(ans.mode);setFase("pin");
   }catch{
     if(mounted.current&&seq===generation.current){inviteRef.current="";setPinError("service");await load(true);}
   }
 },[p.businessId,load]);

 useEffect(()=>{
   mounted.current=true;setCtx(null);setFase("cargando");
   const leerEnlace=()=>{
     const fragment=new URLSearchParams(window.location.hash.slice(1));
     if(!fragment.has("device"))return false;
     const codigo=fragment.get("device")??"";
     // El secreto no queda en el historial ni en el almacenamiento del navegador.
     const url=new URL(window.location.href);url.hash="";
     window.history.replaceState(window.history.state,"",url.pathname+url.search);
     if(pinBusy.current||ending.current)return true;
     if(!/^[0-9a-f]{64}$/.test(codigo)){
       inviteRef.current="";deviceOnly.current=true;emailChosen.current=false;setPinError("unavailable");void load(true);return true;
     }
     void inspeccionar(codigo);return true;
   };
   if(!leerEnlace()){
     if(inviteRef.current)void inspeccionar(inviteRef.current);
     else{
       // Compatibilidad con el antiguo código de invitación por correo.
       const fragment=new URLSearchParams(window.location.hash.slice(1));
       const codigo=fragment.get("inv");
       if(codigo&&/^[0-9a-f]{64}$/.test(codigo)){
         setToken(codigo);emailChosen.current=true;deviceOnly.current=false;
         const url=new URL(window.location.href);url.hash="";window.history.replaceState(window.history.state,"",url.pathname+url.search);
       }
       void load(true);
     }
   }
   const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
     // La sesión por dispositivo tiene su propio ciclo de vida. Los cambios de
     // cuenta del administrador no invalidan ni sustituyen la tarjeta personal.
     if(inviteRef.current||deviceOnly.current||accessMode.current==="device"||ending.current)return;
     if(event==="SIGNED_OUT"||(!session&&event!=="INITIAL_SESSION")){
       ++generation.current;updating.current=false;owner.current=null;accessMode.current=null;snapshot.current=null;
       setCtx(null);setPuedeVincular(false);setMensaje(null);setFase(emailChosen.current?"login":"dispositivo");
     }else if(event==="SIGNED_IN"&&session&&owner.current!==session.user.id){
       ++generation.current;setCtx(null);snapshot.current=null;setFase("cargando");
       window.setTimeout(()=>{if(mounted.current&&!inviteRef.current&&!deviceOnly.current)void load(true);},0);
     }
   });
   const refrescar=()=>{if(document.visibilityState==="visible"&&owner.current&&!pinBusy.current&&!ending.current)void load();};
   const timer=window.setInterval(refrescar,30000);
   window.addEventListener("hashchange",leerEnlace);
   window.addEventListener("focus",refrescar);document.addEventListener("visibilitychange",refrescar);
   return ()=>{mounted.current=false;++generation.current;updating.current=false;subscription.unsubscribe();window.clearInterval(timer);
     window.removeEventListener("hashchange",leerEnlace);window.removeEventListener("focus",refrescar);document.removeEventListener("visibilitychange",refrescar);};
 },[supabase,load,inspeccionar]);
 // Cada actualización del contexto vuelve a consultar tarjetas. La respuesta
 // debe pertenecer a la misma ficha y modalidad; un fallo no cierra la sesión.
 const avisos=useAvisosPromociones({business:p.businessId,customer:ctx?.cliente.id??null,source:accessMode.current,activo:fase==="listo",idioma});
 const oficiales=useAvisosOficialesCliente({business:p.businessId,customer:ctx?.cliente.id??null,source:accessMode.current,activo:fase==="listo",idioma,sonido:ctx?.sonido===true,onSound:sonarAutomatico});
 const lecturaPerfil=usePerfilPersonal({business:p.businessId,customer:ctx?.cliente.id??null,source:accessMode.current,activo:fase==="listo"});
 const nuevaVersion=useVersionPortal(p.version,fase==="listo"&&Boolean(ctx),ocupado||lecturaPerfil.saving||oficiales.escribiendo);
 const identidadTarjetas=fase==="listo"&&ctx&&accessMode.current?accessMode.current+":"+p.businessId+":"+ctx.cliente.id:"";
 useEffect(()=>{
   if(!ctx||!identidadTarjetas){setEstadoTarjetas(null);return;}
   const modo=accessMode.current,clienteId=ctx.cliente.id;
   let vigente=true;
   void (async()=>{
     try{
       let data:unknown;
       if(modo==="device"){
         const res=await fetch(`/api/cliente/dispositivo/${encodeURIComponent(p.businessId)}?seccion=tarjetas`,{credentials:"same-origin",cache:"no-store"});
         const answer=await res.json();
         if(!res.ok||answer?.ok!==true)throw new Error("Cards unavailable");
         data=answer.tarjetas;
       }else if(modo==="email"){
         const result=await supabase.rpc("fp_cliente_tarjetas_email",{p_business_id:p.businessId});
         if(result.error)throw result.error;
         data=result.data;
       }else return;
       const tarjetas=leerTarjetas(data,p.businessId,clienteId);
       if(vigente&&mounted.current)setEstadoTarjetas({identidad:identidadTarjetas,estado:"listo",datos:tarjetas});
     }catch{if(vigente&&mounted.current)setEstadoTarjetas({identidad:identidadTarjetas,estado:"error"});}
   })();
   return()=>{vigente=false;};
 },[ctx,identidadTarjetas,p.businessId,supabase,tickTarjetas]);
 useEffect(()=>{
   if(fase!=="listo"||!ctx?.sonido)return;
   const activar=()=>{void desbloquear();};
   document.addEventListener("pointerdown",activar,{once:true});
   document.addEventListener("keydown",activar,{once:true});
   return()=>{document.removeEventListener("pointerdown",activar);document.removeEventListener("keydown",activar);};
 },[fase,ctx?.sonido,desbloquear]);
 useEffect(()=>()=>{if(audio.current){void audio.current.close().catch(()=>{});audio.current=null;}},[]);
 function elegirCorreo(){
   if(pinBusy.current||ending.current||ocupado)return;
   inviteRef.current="";emailChosen.current=true;deviceOnly.current=false;accessMode.current=null;
   setCtx(null);setPin("");setConfirmPin("");setModoPIN(null);setPinError(null);setError("");setFase("cargando");void load(true);
 }
 function elegirDispositivo(){
   if(pinBusy.current||ending.current||ocupado)return;
   inviteRef.current="";emailChosen.current=false;deviceOnly.current=true;accessMode.current=null;
   setCtx(null);setPin("");setConfirmPin("");setModoPIN(null);setPinError(null);setError("");setFase("cargando");void load(true);
 }
 async function iniciarReingreso(){
   if(pinBusy.current||ending.current||ocupado)return;
   pinBusy.current=true;setOcupado(true);
   const actual=++generation.current;updating.current=false;
   inviteRef.current="";deviceOnly.current=true;emailChosen.current=false;
   accessMode.current=null;owner.current=null;snapshot.current=null;
   setCtx(null);setMensaje(null);setPuedeVincular(false);
   setPin("");setConfirmPin("");setModoPIN(null);setPinError(null);setError("");
   try{
     // Si otra pestaña ya restauró la sesión, entrar sin pedir PIN.
     const respuesta=await apiDispositivo(p.businessId);
     if(!mounted.current||actual!==generation.current)return;
     if(!respuesta.ok)throw new Error("Device context unavailable");
     const d=parse(respuesta.context??null,p.businessId);
     if(d){
       owner.current="device:"+d.cliente.id;accessMode.current="device";
       aplicar(d);return;
     }
     const ans=await apiDispositivo(p.businessId,{action:"reentry_info"});
     if(!mounted.current||actual!==generation.current)return;
     if(!ans.ok){
       setPinError(ans.code==="pin_locked"?"locked":ans.code==="unavailable"||ans.code==="session_required"?"device_unavailable":"service");
       return;
     }
     setModoPIN("reentry");setFase("pin");
   }catch{
     if(mounted.current&&actual===generation.current)setPinError("service");
   }finally{
     pinBusy.current=false;
     if(mounted.current&&actual===generation.current)setOcupado(false);
   }
 }
 async function activarPIN(e:FormEvent){
   e.preventDefault();
   const codigo=inviteRef.current;
   if(pinBusy.current||ocupado||!modoPIN||(modoPIN!=="reentry"&&!codigo)||pinError==="locked"||pinError==="unavailable"||pinError==="device_unavailable")return;
   if(!/^[0-9]{4}$/.test(pin)){setPinError("invalid");return;}
   if(modoPIN!=="transfer"&&modoPIN!=="reentry"&&pin!==confirmPin){setPinError("mismatch");return;}
   pinBusy.current=true;setOcupado(true);setError("");setPinError(null);
   const actual=++generation.current;updating.current=false;
   let activada=false;
   try{
     const ans=await apiDispositivo(p.businessId,modoPIN==="reentry"
       ?{action:"reenter",pin}:{action:"activate",token:codigo,pin});
     if(!mounted.current||actual!==generation.current)return;
     if(!ans.ok){
       setPinError(ans.code==="weak_pin"?"weak":ans.code==="pin_incorrect"?"incorrect":ans.code==="pin_locked"?"locked":ans.code==="unavailable"?"unavailable":"service");
       return;
     }
     inviteRef.current="";deviceOnly.current=true;emailChosen.current=false;accessMode.current="device";
     setModoPIN(null);setFase("cargando");activada=true;
   }catch{if(mounted.current&&actual===generation.current)setPinError("service");}
   finally{
     pinBusy.current=false;
     if(mounted.current&&actual===generation.current){setPin("");setConfirmPin("");setOcupado(false);}
   }
   if(activada&&mounted.current)await load(true);
 }
 async function entrar(e:FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setError("");
   try{const {error}=await supabase.auth.signInWithPassword({email:correo.trim(),password:clave});setClave("");if(error)throw error;await load(true);}
   catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function aceptar(codigo:string){
   const {data,error}=await supabase.rpc("fp_cliente_aceptar_acceso",{p_business_id:p.businessId,p_token:codigo});
   if(error||!data?.success)throw new Error("Access denied");
   setToken("");await load(true);
 }
 async function vincular(e:FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setError("");
   try{await aceptar(token.trim().toLowerCase());}catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function autoVincular(){
   if(ocupado||!puedeVincular)return;setOcupado(true);setError("");
   try{
     const {data:{user},error}=await supabase.auth.getUser();
     if(error||!user?.email||!user.email_confirmed_at)throw new Error("No verified account");
     // La búsqueda se limita al correo propio, al negocio y a un máximo de dos
     // resultados; el RPC administrador y la aceptación verifican la autorización.
     const {data:clientes,error:customerError}=await supabase.from("customers").select("id")
       .eq("business_id",p.businessId).eq("email",user.email.trim()).limit(2);
     if(customerError||clientes?.length!==1){setError(t[27]);return;}
     const {data:inv,error:invError}=await supabase.rpc("fp_cliente_invitar_acceso",{p_business_id:p.businessId,p_customer_id:clientes[0].id});
     if(invError||typeof inv?.token!=="string")throw new Error("Invite failed");
     await aceptar(inv.token);
   }catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function salir(){
   if(ocupado||ending.current||pinBusy.current)return;
   ending.current=true;setOcupado(true);setError("");setPinError(null);
   try{
     const scope:PushLogoutScope|null=ctx?.cliente.id
       ? {profile:"customer",businessId:p.businessId,customerId:ctx.cliente.id}:null;
     if(accessMode.current==="device"){
       const push=scope?await prepareDevicePushLogout(scope):null;
       const ans=await apiDispositivo(p.businessId,{action:"logout"});
       await push?.finish(ans.ok);
       if(!ans.ok)throw new Error("Logout failed");
     }else{
       const push=await prepareAuthPushLogout(async()=>{
         const {data,error}=await supabase.auth.getSession();
         return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
       },accessMode.current==="email"?scope:null,accessMode.current==="email"?owner.current:null);
       const {error}=await supabase.auth.signOut({scope:"local"});
       await push.finish(!error);
       if(error)throw error;
     }
     ++generation.current;owner.current=null;accessMode.current=null;updating.current=false;snapshot.current=null;
     inviteRef.current="";deviceOnly.current=true;emailChosen.current=false;
     setCtx(null);setMensaje(null);setPuedeVincular(false);setFase("dispositivo");
   }catch{setError(t[5]);}finally{ending.current=false;setOcupado(false);}
 }
 async function sonido(v:boolean){if(ocupado)return;setOcupado(true);setError("");
   if(v)void desbloquear();
   try{
     if(accessMode.current==="device"){
       const ans=await apiDispositivo(p.businessId,{action:"sound",enabled:v});if(!ans.ok)throw new Error();
     }else if(accessMode.current==="email"){
       const {data,error}=await supabase.rpc("fp_cliente_preferencia_sonido",{p_business_id:p.businessId,p_enabled:v});if(error||data!==true)throw new Error();
     }else throw new Error();
     await load(true);
   }catch{setError(t[5]);await load(true);}finally{setOcupado(false);}
 }
 async function leer(eventId:string){if(ocupado)return;setOcupado(true);setError("");
   try{
     if(accessMode.current==="device"){
       const ans=await apiDispositivo(p.businessId,{action:"read",eventId});if(!ans.ok)throw new Error();
     }else if(accessMode.current==="email"){
       const {data,error}=await supabase.rpc("fp_cliente_marcar_aviso_leido",{p_business_id:p.businessId,p_event_id:eventId});if(error||data!==true)throw new Error();
     }else throw new Error();
     await load(true);
   }catch{setError(t[5]);await load(true);}finally{setOcupado(false);}
 }
 function fecha(s:string){try{return new Intl.DateTimeFormat(locales[idioma],{dateStyle:"medium",timeStyle:"short"}).format(new Date(s));}catch{return "";}}
 function puntos(s:string){try{return BigInt(s).toLocaleString(locales[idioma]);}catch{return s;}}
 const controlIdioma=<select className="fpc-input" aria-label="Idioma / Language" value={idioma} onChange={e=>cambiarIdioma(e.target.value as IdiomaCliente)}>{Object.keys(texto).map(i=><option key={i}>{i}</option>)}</select>;
 const contacto=phone?<button type="button" className="fpc-button" disabled={ocupado} aria-haspopup="dialog" onClick={()=>setSolicitud("access")}><MessageCircle size={18}/>{dpin.contact}</button>:null;
 const dr=textosRecuperacion[idioma];
 const recuperacion=phone?<button type="button" className="fpc-button" disabled={ocupado} aria-haspopup="dialog" onClick={()=>setSolicitud("reset")}><LockKeyhole size={18} aria-hidden="true"/>{dr.title}</button>:<details className="fpc-recovery">
   <summary>{dr.title}</summary>
   <div className="fpc-recovery-content">
     <p>{dr.help}</p>
     <small>{dr.safety}</small>
     <a className="fpc-button" href={`/negocio/${encodeURIComponent(p.businessId)}?vista=publica`}>{dr.fallback}</a>
   </div>
 </details>;
 const marca=<><div className="fpc-top"><strong className="fpc-brand"><MarcaFidelizaPRO/></strong><div className="fpc-header-actions">{controlIdioma}<button type="button" className="fpc-button fpc-theme" aria-label={dpin.theme} onClick={cambiarTema}>{oscuro?<Sun size={18}/>:<Moon size={18}/>}</button></div></div>{p.marca.logo&&<img className="fpc-logo" src={p.marca.logo} alt="" referrerPolicy="no-referrer"/>}<h1>{p.marca.nombre}</h1></>;
 if(fase!=="listo"||!ctx){
   return <main className="fpc-gate" data-theme={oscuro?"dark":"light"}><style>{CSS}</style><div className="fpc-form">{marca}
      {fase==="cargando"?<p role="status">{t[4]}</p>:fase==="error"?<><p role="alert">{t[5]}</p><button className="fpc-button" onClick={()=>void load(true)}>{t[20]}</button><button className="fpc-button" onClick={elegirCorreo}>{dpin.email}</button>{contacto}</>:
      fase==="dispositivo"?<>
        <h2><LockKeyhole size={20}/>{dpin.title}</h2><p>{dre.intro}</p>
        <button type="button" className="fpc-button fpc-primary" disabled={ocupado} onClick={()=>void iniciarReingreso()}><LockKeyhole size={18} aria-hidden="true"/>{ocupado?t[4]:dre.button}</button>
        {contacto}<button type="button" className="fpc-button" disabled={ocupado} onClick={elegirCorreo}>{dpin.email}</button>
      </>:fase==="pin"&&modoPIN?<form onSubmit={activarPIN}>
        <h2><LockKeyhole size={20}/>{modoPIN==="reentry"?dre.button:modoPIN==="transfer"?dpin.transfer:modoPIN==="reset"?dpin.reset:dpin.create}</h2>
        <p>{modoPIN==="reentry"?dre.help:modoPIN==="transfer"?dpin.transferHelp:modoPIN==="reset"?dpin.resetHelp:dpin.createHelp}</p>
        <label>{dpin.pin}<input className="fpc-input fpc-pin" type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={e=>{setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4));if(pinError==="mismatch"||pinError==="weak"||pinError==="incorrect"||pinError==="invalid")setPinError(null);}} pattern="[0-9]{4}" maxLength={4} required disabled={ocupado||pinError==="locked"||pinError==="unavailable"}/></label>
        {modoPIN!=="transfer"&&modoPIN!=="reentry"&&<label>{dpin.repeat}<input className="fpc-input fpc-pin" type="password" inputMode="numeric" autoComplete="off" value={confirmPin} onChange={e=>{setConfirmPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4));if(pinError==="mismatch")setPinError(null);}} pattern="[0-9]{4}" maxLength={4} required disabled={ocupado||pinError==="locked"||pinError==="unavailable"}/></label>}
        <small>{dpin.remember}</small>
        <button className="fpc-button fpc-primary" disabled={ocupado||pinError==="locked"||pinError==="unavailable"||pin.length!==4||(modoPIN!=="transfer"&&modoPIN!=="reentry"&&confirmPin.length!==4)}>{ocupado?t[4]:modoPIN==="reentry"?dre.button:modoPIN==="transfer"?dpin.confirm:dpin.activate}</button>
        {(pinError==="locked"||pinError==="unavailable")&&contacto}
        <button type="button" className="fpc-button" disabled={ocupado} onClick={elegirDispositivo}>{modoPIN==="reentry"?dre.back:dpin.cancel}</button>
      </form>:fase==="login"?<>
      <form onSubmit={entrar}>
        <h2><LockKeyhole size={20}/>{t[0]}</h2><p>{t[32]}</p>
        <label>{t[1]}<input className="fpc-input" type="email" autoComplete="email" value={correo} onChange={e=>setCorreo(e.target.value)} required/></label>
        <label>{t[2]}<input className="fpc-input" type="password" autoComplete="current-password" value={clave} onChange={e=>setClave(e.target.value)} required/></label>
        <button className="fpc-button fpc-primary" disabled={ocupado}>{ocupado?t[4]:t[3]}</button>
      </form><button className="fpc-button" onClick={elegirDispositivo} disabled={ocupado}>{dpin.back}</button></>:<><form onSubmit={vincular}><h2>{t[6]}</h2><p>{t[7]}</p>
        <label>{t[8]}<input className="fpc-input" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} pattern="[0-9a-fA-F]{64}" maxLength={64} required/></label>
        <button className="fpc-button fpc-primary" disabled={ocupado}>{t[9]}</button></form>
        {puedeVincular&&<button className="fpc-button" disabled={ocupado} onClick={()=>void autoVincular()}>{t[10]}</button>}
        <button className="fpc-button" disabled={ocupado} onClick={elegirDispositivo}>{dpin.back}</button>
        <button className="fpc-button" disabled={ocupado} onClick={()=>void salir()}>{t[11]}</button></>}
      {(fase==="dispositivo"||fase==="error"||fase==="pin")&&recuperacion}
      {pinError&&<p role="alert" className="fpc-error">{pinError==="device_unavailable"||(pinError==="unavailable"&&modoPIN==="reentry")?dre.missing:dpin[pinError]}</p>}
      {error&&<p role="alert" className="fpc-error">{error}</p>}
      {solicitud&&phone&&<SolicitudAcceso key={p.businessId+":"+solicitud} idioma={idioma} negocio={p.marca.nombre} phone={phone} modo={solicitud} cerrar={()=>setSolicitud(null)}/>}
   </div></main>;
 }
 const sugerido=`${t[24]} ${ctx.cliente.nombre}. ${t[25]} ${p.marca.nombre}. ${t[26]}`;
 const pushOwner=owner.current;
 const pushSource=accessMode.current;
 const pushIdentity={
   profile:"customer" as const,businessId:p.businessId,customerId:ctx.cliente.id,
   language:idioma.toLowerCase() as PushLanguage,
   isCurrent:()=>mounted.current&&!ending.current&&!pinBusy.current&&owner.current===pushOwner&&accessMode.current===pushSource,
 };
 const pushContext:PushContext|null=pushSource==="device"&&pushOwner
   ? {...pushIdentity,mode:"device"}
   : pushSource==="email"&&pushOwner
     ? {...pushIdentity,mode:"auth",userId:pushOwner,getSession:async()=>{
       const {data,error}=await supabase.auth.getSession();
       return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
     }}:null;
 const preferencias=<div className="fpc-box">
   <label className="fpc-row"><span>{ctx.sonido?<Volume2 size={20}/>:<VolumeX size={20}/>} {t[15]}</span><input type="checkbox" checked={ctx.sonido} disabled={ocupado} onChange={e=>void sonido(e.target.checked)}/></label>
   <button className="fpc-button" onClick={()=>{void (async()=>{const ok=await desbloquear();setAudioError(!ok||!sonar());})();}}><Volume2 size={17}/>{t[16]}</button>
   {audioError&&<p role="status">{t[28]}</p>}
 </div>;
 const panel=(child:ReactNode)=><div className="fpc-section">{child}</div>;
 const dt=tarjetasTextos[idioma];
 const estadoReal=estadoTarjetas?.identidad===identidadTarjetas?estadoTarjetas:null;
 const tarjetas=estadoReal?.datos;
 const disponibles=tarjetas?.rewards.filter(r=>r.can_redeem)??[];
 const recargarTarjetas=()=>setTickTarjetas(n=>n+1);
 const estadoLectura=!estadoReal?<p role="status">{dt.loading}</p>:estadoReal.estado==="error"?<div className="fpc-box"><p role="alert">{dt.failed}</p><button className="fpc-button" onClick={recargarTarjetas}><RefreshCw size={18}/>{t[20]}</button></div>:null;
 const resumenTarjetas=<>
   <div className="fpc-row"><h2><CreditCard size={21}/>{dt.title}</h2><button className="fpc-button fpc-refresh" onClick={recargarTarjetas} aria-label={t[20]}><RefreshCw size={17}/></button></div>
   {estadoLectura}
   {tarjetas&&<>
     {!tarjetas.loyalty_engine_enabled&&<p className="fpc-card-warning">{dt.disabled}</p>}
     {tarjetas.programs.length===0&&<p>{dt.empty}</p>}
     {tarjetas.programs.map(programa=><TarjetaDinamica key={programa.program_id} programa={programa} idioma={idioma} categoria={(p.categoria??"")+" "+p.marca.nombre} marco={p.marco} marca={p.marca}/>)}
     {tarjetas.transition_programs.length>0&&<><h2>{dt.transition}</h2>{tarjetas.transition_programs.map(programa=><TarjetaDinamica key={programa.program_id} programa={programa} idioma={idioma} categoria={(p.categoria??"")+" "+p.marca.nombre} marco={p.marco} marca={p.marca}/>)}</>}
     <div className="fpc-row"><h2><Gift size={21}/>{dt.reward}</h2><strong>{disponibles.length} {dt.available.toLowerCase()}</strong></div>
     {disponibles.length===0?<p>{dt.none}</p>:disponibles.map(premio=><PremioTarjeta key={premio.earned_reward_id} premio={premio} idioma={idioma}/>)}
   </>}
 </>;
 // El QR nunca usa el PIN, el enlace de acceso ni el identificador de ficha.
 const qt=qrTextos[idioma];
 const codigoQR=contenidoQRPersonal(ctx.qr_token);
 const historia=(modo:ModoHistoria)=><HistorialPersonal key={identidadTarjetas+":"+modo} business={p.businessId} customer={ctx.cliente.id} source={accessMode.current} idioma={idioma} supabase={supabase} modo={modo}/>;
 const secciones:InterfazClienteProps["secciones"]={
   referidos:panel(<ReferidosPersonales key={identidadTarjetas+":referidos"} business={p.businessId} customer={ctx.cliente.id} source={accessMode.current} idioma={idioma} supabase={supabase}/>),
   promociones:panel(<PromocionesPersonales key={identidadTarjetas+":promociones"} business={p.businessId} customer={ctx.cliente.id} source={accessMode.current} idioma={idioma} nombre={ctx.cliente.nombre} negocio={p.marca.nombre} phone={phone}/>),
   historial:panel(historia("historial")),
   visitas:panel(historia("visitas")),
   qr:panel(<article className="fpc-box fpc-qr-personal">
     <div className="fpc-qr-brand"><MarcaFidelizaPRO/></div>
     <div className="fpc-qr-heading"><QrCode size={23}/><h2>{qt.title}</h2></div>
     <strong className="fpc-qr-name">{ctx.cliente.nombre}</strong>
     <small>{p.marca.nombre}</small>
     {codigoQR?<><p>{qt.how}</p>
       <div className="fpc-qr-surface"><QRCodeSVG value={codigoQR} size={288} level="M" marginSize={4} bgColor="#FFFFFF" fgColor="#111827" title={qt.title}/></div>
       <p className="fpc-qr-safety"><ShieldCheck size={18}/><span>{qt.safe}</span></p>
     </>:<p role="status">{qt.empty}</p>}
     <button type="button" className="fpc-button" disabled={ocupado} onClick={()=>void load(true)}><RefreshCw size={18}/>{qt.retry}</button>
   </article>),
   inicio:panel(<><div className="fpc-box fpc-points">
     <div className="fpc-row"><Gift size={25}/><strong>{t[12]}</strong><button className="fpc-button fpc-refresh" disabled={ocupado} onClick={()=>void load(true)} aria-label={t[20]}><RefreshCw size={18}/></button></div>
     <div className="fpc-number">{puntos(ctx.cliente.puntos)}</div><p>{t[13]}</p>
   </div>{resumenTarjetas}{historia("resumen")}</>),
   recompensas:panel(<>{estadoLectura}{tarjetas&&<>{tarjetas.rewards.length===0?<p>{dt.none}</p>:tarjetas.rewards.map(premio=><PremioTarjeta key={premio.earned_reward_id} premio={premio} idioma={idioma}/>)}</>}</>),
   canjes:panel(<>{historia("canjes")}{estadoReal?.estado==="listo"&&tarjetas&&tarjetas.rewards.some(r=>r.status==="redeemed")&&<details className="fpc-box fpc-history-details"><summary>{historiaTextos[idioma].details}</summary>{tarjetas.rewards.filter(r=>r.status==="redeemed").map(premio=><PremioTarjeta key={premio.earned_reward_id} premio={premio} idioma={idioma}/>)}</details>}</>),
   perfil:panel(<><PerfilPersonal key={identidadTarjetas+":perfil"} lectura={lecturaPerfil} idioma={idioma} logo={p.marca.logo} nombre={ctx.cliente.nombre} phone={phone}/>{accessMode.current==="device"&&recuperacion}{preferencias}</>),
   notificaciones:panel(<>{preferencias}{pushContext&&<PermisosWebPush dark={oscuro} context={pushContext}/>}<PanelAvisosOficialesCliente datos={oficiales} idioma={idioma}/><div className="fpc-box"><div className="fpc-row"><Bell size={20}/><h2>{t[29]}</h2><button className="fpc-button fpc-refresh" onClick={()=>void load(true)} aria-label={t[20]}><RefreshCw size={18}/></button></div>
     {ctx.notificaciones.length===0?<p>{t[18]}</p>:ctx.notificaciones.map(n=><article key={n.id} className="fpc-event" data-unread={!n.read_at}>
       <div className="fpc-row">{!n.read_at&&<BellRing size={18}/>}<strong>{n.title}</strong><small>{n.read_at?t[31]:t[30]}</small></div><p>{n.body}</p><small>{fecha(n.created_at)}</small>
       {!n.read_at&&<button className="fpc-button" disabled={ocupado} onClick={()=>void leer(n.id)}>{t[17]}</button>}
     </article>)}
   </div></>)
 };
 if(phone)secciones.whatsapp=panel(<WhatsAppPersonal key={identidadTarjetas+":whatsapp"} nombre={ctx.cliente.nombre} negocio={p.marca.nombre} phone={phone} idioma={idioma}/>);
 return <><style>{CSS}</style>{nuevaVersion&&<aside className="fpc-update-notice" role="status"><span>{textosVersion[idioma][0]}</span><button type="button" disabled={ocupado||lecturaPerfil.saving||oficiales.escribiendo} onClick={()=>actualizarPortal(nuevaVersion)}>{textosVersion[idioma][1]}</button></aside>}{error&&<div role="alert" className="fpc-fixed-error">{error}</div>}<InterfazCliente key={ctx.cliente.id} marca={p.marca} cliente={{nombre:ctx.cliente.nombre,avatar:lecturaPerfil.perfil?.avatar_mode==="personal"?lecturaPerfil.fotoUrl:lecturaPerfil.perfil?.avatar_mode==="business"?p.marca.logo:null}} idioma={idioma} oscuro={oscuro} logoFideliza={p.logoFideliza} cambiarIdioma={cambiarIdioma} cambiarTema={cambiarTema} cerrarSesion={salir} cerrandoSesion={ocupado} notificacionesPendientes={ctx.notificaciones_pendientes+oficiales.noLeidos} bannerOficial={oficiales.banner?<BannerOficialCliente datos={oficiales} idioma={idioma}/>:null} avisos={avisos} secciones={secciones}/></>;
}

const CSS=`
.fpc-request{box-sizing:border-box;width:min(calc(100% - 24px),460px);max-width:100%;max-height:calc(100dvh - 30px);overflow:auto;border:1px solid #64748b;border-radius:18px;background:#1b2535;color:#f8fafc;padding:18px;text-align:left;font-family:inherit;margin:auto}
.fpc-request::backdrop{background:#000b}.fpc-request-body{display:grid;gap:12px;min-width:0}.fpc-request h2{margin:0}.fpc-request h2 svg{color:#25d366;flex-shrink:0}.fpc-request p{margin:0;line-height:1.5;overflow-wrap:anywhere}.fpc-request small{line-height:1.45}.fpc-request .fpc-input{font-size:16px;min-height:44px;min-width:0;width:100%}.fpc-request-phone{display:flex;align-items:center;gap:8px;min-width:0}.fpc-request-phone>span{white-space:nowrap}.fpc-request-phone>input{flex:1;width:0}.fpc-request .fpc-request-wa{background:#15803d;color:white;border-color:#15803d;font-weight:700}.fpc-request .fpc-request-wa:disabled{opacity:.55;cursor:not-allowed}.fpc-request-preview{display:grid;gap:9px;padding:12px;background:#203f35;color:#fff;border-radius:12px;font-size:14px;overflow-wrap:anywhere}.fpc-gate[data-theme=light] .fpc-request{background:#fff;color:#111827}.fpc-gate[data-theme=light] .fpc-request-preview{background:#e4f5e9;color:#14532d}

.fpc-update-notice{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:55;width:min(92vw,440px);box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;background:#111827;color:#fff;border:1px solid #14b8a6;border-radius:12px;box-shadow:0 6px 24px #0005;font:inherit;font-size:13px}
.fpc-update-notice button{border:0;border-radius:8px;min-height:44px;padding:8px 14px;background:#14b8a6;color:#111827;font:inherit;font-weight:700;cursor:pointer}.fpc-update-notice button:disabled{opacity:.5;cursor:not-allowed}

.fpc-history{display:grid;gap:10px;min-width:0}.fpc-history-heading h2{flex:1}.fpc-history-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.fpc-history-summary>div{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:12px;display:grid;justify-items:center;text-align:center;gap:5px;padding:11px 5px;min-width:0;overflow-wrap:anywhere}
.fpc-history-summary svg,.fpc-history-total svg{color:var(--fc-acento)}.fpc-history-summary small{font-size:11px}.fpc-history-summary strong,.fpc-history-total strong{font-size:25px;font-variant-numeric:tabular-nums}
.fpc-history-total{justify-items:center;text-align:center}
.fpc-history-filters{display:flex;flex-wrap:wrap;gap:6px}.fpc-history-filters button{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:9px;font-size:12px;min-height:44px;padding:7px 10px}
.fpc-history-filters button[aria-pressed=true]{background:var(--fc-acento);color:var(--fc-acento-text);border-color:var(--fc-acento);font-weight:700}
.fpc-history-count{font-size:13px;overflow-wrap:anywhere}.fpc-history-count small{font-size:11px}
.fpc-history-event>.fpc-row>strong{flex:1;min-width:0}.fpc-history-event p{margin:0}.fpc-history-event{gap:8px}
.fpc-history-status{flex:0 1 auto!important;border:1px solid var(--fc-line);padding:4px 7px;border-radius:20px;font-size:10px}
.fpc-history-status[data-status=confirmed]{border-color:#16a34a}.fpc-history-status[data-status=reversed],.fpc-history-status[data-status=reversal_applied]{border-color:#f97316}.fpc-history-status[data-status=incomplete]{border-color:#eab308}
.fpc-history-delta{font-weight:750;font-size:18px}.fpc-history-delta[data-negative=true]{color:inherit}
.fpc-history-effect{display:grid;gap:5px;border:1px solid var(--fc-line);border-left:3px solid var(--fc-acento);border-radius:9px;padding:9px;overflow-wrap:anywhere}
.fpc-history-pagination{display:flex;align-items:center;justify-content:space-between;gap:8px}.fpc-history-pagination small{text-align:center}
.fpc-history-details summary{cursor:pointer;min-height:44px;padding:8px 0;font-weight:650}

.fpc-box.fpc-qr-personal{justify-items:center;text-align:center;gap:10px;padding:20px 15px;border-top:3px solid var(--fc-acento)}
.fpc-qr-brand{font-size:22px;font-weight:800;letter-spacing:-.4px}
.fpc-qr-heading{display:flex;align-items:center;justify-content:center;gap:8px}
.fpc-qr-name{font-size:19px;overflow-wrap:anywhere;max-width:100%}
.fpc-qr-surface{width:100%;max-width:320px;background:#fff;border-radius:13px;padding:12px;box-sizing:border-box;display:grid;place-items:center}
.fpc-qr-surface svg{display:block;width:100%;height:auto;max-width:288px;aspect-ratio:1}
.fpc-qr-safety{display:flex;align-items:flex-start;gap:8px;text-align:left;font-size:12px;max-width:320px;opacity:.9}
.fpc-qr-safety svg{flex-shrink:0}
.fpc-qr-personal .fpc-button{width:100%;max-width:320px}

.fpc-box.fpc-tarjeta{background:var(--ft-fondo);color:var(--fc-texto);border:1px solid var(--ft-borde);border-top:3px solid var(--fc-acento);gap:12px}
.fpc-box.fpc-tarjeta[data-frame=elegante]{border:2px solid var(--ft-borde);border-radius:20px}
.fpc-box.fpc-tarjeta[data-frame=sin_marco]{border:1px solid transparent}
.fpc-tarjeta .fpc-next-reward{border-color:var(--ft-borde)}
.fpc-tarjeta button{color:var(--fc-texto)}
.fpc-tarjeta h3{font-size:17px;line-height:1.35;margin:0;flex:1;min-width:0;overflow-wrap:anywhere}
.fpc-card-description{white-space:pre-wrap;font-size:13px;opacity:.85}
.fpc-card-progress{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px}.fpc-card-progress strong{font-size:18px;margin-left:auto}.fpc-card-progress b{color:var(--fc-texto)}
.fpc-stamps{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.fpc-stamp{width:40px;height:40px;box-sizing:border-box;flex:0 0 40px;display:grid;place-items:center;border:1.5px solid var(--ft-borde);border-radius:9px;color:var(--ft-borde)}
.fpc-stamp[data-filled=true]{background:var(--fc-acento);color:var(--fc-acento-text)}
.fpc-stamp-nav{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:center}.fpc-stamp-nav button{min-width:44px;padding:5px}
.fpc-progress-track{height:8px;background:var(--fc-line);border-radius:99px;overflow:hidden}.fpc-progress-track>div{height:100%;background:var(--ft-borde);border-radius:99px}
.fpc-next-reward{display:flex;align-items:center;gap:10px;border:1px solid var(--fc-acento);padding:12px;border-radius:11px}.fpc-next-reward svg{flex-shrink:0}.fpc-next-reward small,.fpc-next-reward strong{display:block;overflow-wrap:anywhere}
.fpc-card-warning{padding:8px 10px;border:1px solid var(--fc-line);border-left:3px solid var(--fc-acento);border-radius:8px;font-size:13px}
.fpc-premio[data-available=true]{border-color:var(--fc-acento)}.fpc-premio .fpc-row strong{flex:1;min-width:0}

.fpc-recovery{border:1px solid currentColor;border-color:var(--fc-line,#64748b);border-radius:10px;padding:0 12px;text-align:left}
.fpc-recovery summary{padding:12px 0;min-height:44px;box-sizing:border-box;cursor:pointer;font-weight:650;color:inherit}
.fpc-recovery summary:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}
.fpc-recovery-content{display:grid;gap:10px;padding:0 0 14px;overflow-wrap:anywhere}
.fpc-recovery-content small{line-height:1.45}

.fpc-header-actions{display:flex;align-items:center;gap:7px}.fpc-theme{padding:7px!important;min-width:44px}
.fpc-gate .fpc-pin{text-align:center;letter-spacing:.45em;font-size:22px;font-variant-numeric:tabular-nums}
.fpc-gate[data-theme=light]{background:#f1f5f9;color:#111827}.fpc-gate[data-theme=light] .fpc-form{background:#fff;border-color:#cbd5e1}.fpc-gate[data-theme=light] .fpc-back{color:#0f766e}.fpc-gate[data-theme=light] select option{background:#fff;color:#111827}

.fpc-gate{min-height:100dvh;background:#111827;color:#f8fafc;display:grid;place-items:center;padding:24px 14px;font-family:inherit}.fpc-form{width:min(100%,440px);background:#1b2535;border:1px solid #334155;border-radius:20px;padding:24px;display:grid;gap:14px;text-align:center}.fpc-form h1{margin:0;font-size:24px}.fpc-form h2,.fpc-section h2{display:flex;align-items:center;gap:8px;font-size:17px;margin:0}.fpc-form p,.fpc-section p{margin:6px 0;line-height:1.5}.fpc-form form{display:grid;gap:14px;text-align:left}.fpc-form label,.fpc-section label{display:grid;gap:7px;text-align:left;font-size:14px}.fpc-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.fpc-top select{width:auto}.fpc-brand{font-weight:850;color:#14b8a6;font-size:23px;letter-spacing:-.6px}.fpc-brand span{color:#14B8A6}.fpc-logo{width:82px;height:82px;object-fit:cover;border:2px solid #14b8a6;border-radius:50%;margin:auto}.fpc-input{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:9px;background:transparent;color:inherit;font:inherit;padding:10px;min-height:44px}.fpc-input option{background:#111827;color:white}.fpc-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:9px 12px;border:1px solid currentColor!important;background:transparent;color:inherit;border-radius:10px;text-decoration:none;font:inherit;font-weight:600;cursor:pointer}.fpc-button:disabled{opacity:.55;cursor:wait}.fpc-primary{background:#0f766e!important;color:white!important;border-color:#0f766e!important}.fpc-back{color:#5eead4}.fpc-error,.fpc-fixed-error{background:#7f1d1d;color:white;border-radius:8px;padding:10px;overflow-wrap:anywhere}.fpc-fixed-error{position:fixed;bottom:90px;left:12px;right:12px;z-index:50;max-width:600px;margin:auto}.fpc-section{display:grid;gap:12px;min-width:0}.fpc-box{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:15px;padding:15px;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere}.fpc-row{display:flex!important;align-items:center;gap:8px;flex-wrap:wrap}.fpc-row>span{display:flex;align-items:center;gap:7px;flex:1}.fpc-row>small{margin-left:auto}.fpc-row input[type=checkbox]{width:22px;height:22px;accent-color:#14b8a6}.fpc-refresh{margin-left:auto;min-height:36px;padding:6px!important}.fpc-number{font-size:clamp(38px,10vw,64px);font-weight:800;line-height:1;text-align:center;font-variant-numeric:tabular-nums}.fpc-points{text-align:center;border-top:3px solid var(--fc-acento)}.fpc-event{display:grid;gap:8px;padding:12px;border:1px solid var(--fc-line);border-radius:9px}.fpc-event[data-unread=true]{border-left:3px solid #14b8a6}.fpc-event p{white-space:pre-wrap}.fpc-section :is(button,input,a,textarea):focus-visible,.fpc-gate :is(button,input,a,select):focus-visible{outline:2px solid #14b8a6;outline-offset:3px}
`;
