"use client";

/** FidelizaPRO · NEG-25.2.4.2.4.3.2
 * Conector del portal personal. No usa service_role ni consulta saldos por id de cliente.
 * La ruta servidor suministra exclusivamente la marca pública.
 */
import {useCallback,useEffect,useRef,useState,useMemo,type FormEvent,type ReactNode,type CSSProperties} from "react";
import {Bell, BellRing, Gift, LockKeyhole, RefreshCw, Volume2, VolumeX, MessageCircle, UserRound, Sun, Moon, CreditCard, Check, Scissors, Coffee, Croissant, Dumbbell, ShoppingBag, Utensils, Store, CalendarDays, ChevronLeft, ChevronRight, TicketCheck, QrCode, ShieldCheck} from "lucide-react";
import {QRCodeSVG} from "qrcode.react";
import {createClient} from "../../../lib/supabase/client";
import InterfazCliente,{MarcaFidelizaPRO,type IdiomaCliente,type MarcaCliente,type InterfazClienteProps} from "./InterfazCliente";

type Evento={id:string;event_type:string;title:string;body:string;created_at:string;read_at:string|null};
type Contexto={business_id:string;cliente:{id:string;nombre:string;puntos:string};qr_token:string|null;sonido:boolean;notificaciones_pendientes:number;notificaciones:Evento[]};
type Props={businessId:string;marca:MarcaCliente;whatsapp?:string|null;logoFideliza?:string|null;categoria?:string|null;marco?:string|null};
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
 ES:{title:"Mi tarjeta digital",help:"Abre el enlace privado que te envió el negocio. Si ya activaste tu tarjeta en este dispositivo, entra automáticamente.",retry:"Consultar mi acceso",email:"Ingresar con correo electrónico",back:"Volver al acceso por celular",contact:"Solicitar enlace al negocio",contactText:"Hola, necesito un enlace privado para activar o recuperar mi acceso a FidelizaPRO.",create:"Crea tu PIN personal",transfer:"Confirma tu PIN",reset:"Crea un nuevo PIN",createHelp:"Elige cuatro números para proteger tu tarjeta.",transferHelp:"Introduce el PIN que ya utilizabas. Al confirmar, se desactiva el dispositivo anterior.",resetHelp:"Tu acceso fue verificado por el negocio. Crea un nuevo PIN; la sesión anterior quedará revocada.",pin:"PIN de 4 dígitos",repeat:"Confirma tu PIN",activate:"Activar mi tarjeta",confirm:"Confirmar acceso",mismatch:"Los PIN no coinciden.",weak:"Elige un PIN que no sea fácil de adivinar.",incorrect:"PIN incorrecto. Inténtalo de nuevo.",locked:"PIN bloqueado. Solicita al negocio un nuevo enlace de recuperación.",unavailable:"El enlace no está disponible, ya fue utilizado o venció. Solicita uno nuevo si no puedes acceder.",service:"No pudimos verificar el acceso. Intenta nuevamente.",cancel:"Cancelar activación",remember:"Tu acceso se conserva en este navegador. Si cambias de dispositivo o olvidas el PIN, solicita ayuda al negocio.",invalid:"Introduce cuatro dígitos.",theme:"Cambiar tema"},
 EN:{title:"My digital card",help:"Open the private link sent by the business. If you already activated your card on this device, access is automatic.",retry:"Check my access",email:"Sign in with email",back:"Return to phone access",contact:"Request a link from the business",contactText:"Hello, I need a private link to activate or recover my FidelizaPRO access.",create:"Create your personal PIN",transfer:"Confirm your PIN",reset:"Create a new PIN",createHelp:"Choose four numbers to protect your card.",transferHelp:"Enter your existing PIN. Confirming revokes the previous device.",resetHelp:"The business verified your access. Create a new PIN; the previous session will be revoked.",pin:"4-digit PIN",repeat:"Confirm your PIN",activate:"Activate my card",confirm:"Confirm access",mismatch:"The PINs do not match.",weak:"Choose a PIN that is harder to guess.",incorrect:"Incorrect PIN. Try again.",locked:"PIN locked. Ask the business for a new recovery link.",unavailable:"The link is unavailable, used or expired. Request a new one if you cannot access your card.",service:"Couldn't verify access. Try again.",cancel:"Cancel activation",remember:"Your access is remembered in this browser. If you change devices or forget your PIN, ask the business for help.",invalid:"Enter four digits.",theme:"Change theme"},
 PT:{title:"Meu cartão digital",help:"Abra o link privado enviado pelo negócio. Se já ativou seu cartão neste dispositivo, o acesso é automático.",retry:"Consultar meu acesso",email:"Entrar com e-mail",back:"Voltar ao acesso por celular",contact:"Solicitar link ao negócio",contactText:"Olá, preciso de um link privado para ativar ou recuperar meu acesso ao FidelizaPRO.",create:"Crie seu PIN pessoal",transfer:"Confirme seu PIN",reset:"Crie um novo PIN",createHelp:"Escolha quatro números para proteger seu cartão.",transferHelp:"Digite seu PIN atual. Ao confirmar, o aparelho anterior é revogado.",resetHelp:"O negócio verificou seu acesso. Crie um novo PIN; a sessão anterior será revogada.",pin:"PIN de 4 dígitos",repeat:"Confirme seu PIN",activate:"Ativar meu cartão",confirm:"Confirmar acesso",mismatch:"Os PINs não coincidem.",weak:"Escolha um PIN mais difícil de adivinhar.",incorrect:"PIN incorreto. Tente novamente.",locked:"PIN bloqueado. Solicite um novo link de recuperação.",unavailable:"O link não está disponível, foi usado ou venceu. Solicite um novo se não conseguir acessar.",service:"Não foi possível verificar o acesso. Tente novamente.",cancel:"Cancelar ativação",remember:"Seu acesso é lembrado neste navegador. Se trocar de aparelho ou esquecer o PIN, peça ajuda ao negócio.",invalid:"Digite quatro dígitos.",theme:"Alterar tema"},
 FR:{title:"Ma carte numérique",help:"Ouvrez le lien privé envoyé par le commerce. Si votre carte est déjà activée sur cet appareil, l’accès est automatique.",retry:"Vérifier mon accès",email:"Se connecter par e-mail",back:"Revenir à l’accès par téléphone",contact:"Demander un lien au commerce",contactText:"Bonjour, j’ai besoin d’un lien privé pour activer ou récupérer mon accès FidelizaPRO.",create:"Créez votre PIN personnel",transfer:"Confirmez votre PIN",reset:"Créez un nouveau PIN",createHelp:"Choisissez quatre chiffres pour protéger votre carte.",transferHelp:"Saisissez votre PIN actuel. La confirmation révoque l’ancien appareil.",resetHelp:"Le commerce a vérifié votre accès. Créez un nouveau PIN; l’ancienne session sera révoquée.",pin:"PIN à 4 chiffres",repeat:"Confirmez votre PIN",activate:"Activer ma carte",confirm:"Confirmer l’accès",mismatch:"Les PIN ne correspondent pas.",weak:"Choisissez un PIN moins facile à deviner.",incorrect:"PIN incorrect. Réessayez.",locked:"PIN bloqué. Demandez un nouveau lien de récupération.",unavailable:"Lien indisponible, utilisé ou expiré. Demandez-en un nouveau si nécessaire.",service:"Impossible de vérifier l’accès. Réessayez.",cancel:"Annuler l’activation",remember:"Votre accès est mémorisé dans ce navigateur. Pour un nouvel appareil ou un PIN oublié, contactez le commerce.",invalid:"Saisissez quatre chiffres.",theme:"Changer de thème"},
 IT:{title:"La mia carta digitale",help:"Apri il link privato inviato dall’attività. Se hai già attivato la carta su questo dispositivo, l’accesso è automatico.",retry:"Verifica il mio accesso",email:"Accedi con e-mail",back:"Torna all’accesso da telefono",contact:"Richiedi un link all’attività",contactText:"Ciao, ho bisogno di un link privato per attivare o recuperare il mio accesso FidelizaPRO.",create:"Crea il tuo PIN personale",transfer:"Conferma il tuo PIN",reset:"Crea un nuovo PIN",createHelp:"Scegli quattro numeri per proteggere la tua carta.",transferHelp:"Inserisci il PIN attuale. Confermando, revochi il dispositivo precedente.",resetHelp:"L’attività ha verificato il tuo accesso. Crea un nuovo PIN; la sessione precedente sarà revocata.",pin:"PIN di 4 cifre",repeat:"Conferma il PIN",activate:"Attiva la mia carta",confirm:"Conferma accesso",mismatch:"I PIN non coincidono.",weak:"Scegli un PIN meno facile da indovinare.",incorrect:"PIN errato. Riprova.",locked:"PIN bloccato. Richiedi un nuovo link di recupero.",unavailable:"Link non disponibile, usato o scaduto. Richiedine uno nuovo se necessario.",service:"Impossibile verificare l’accesso. Riprova.",cancel:"Annulla attivazione",remember:"L’accesso è memorizzato in questo browser. Se cambi dispositivo o dimentichi il PIN, contatta l’attività.",invalid:"Inserisci quattro cifre.",theme:"Cambia tema"}
} as const;
// Recuperación asistida: la solicitud no concede acceso ni modifica la ficha.
const textosRecuperacion = {
 ES:{title:"¿Olvidaste tu PIN?",help:"Solicita al negocio un enlace privado de recuperación. Tras verificar tu identidad, podrás crear un PIN nuevo sin perder tus puntos, recompensas ni historial.",safety:"No compartas tu PIN ni tu enlace privado.",request:"Solicitar recuperación por WhatsApp",message:"Hola, necesito recuperar mi PIN de acceso a FidelizaPRO. ¿Podrían verificar mi identidad y enviarme un enlace privado de recuperación?",fallback:"Consultar los datos de contacto del negocio"},
 EN:{title:"Forgot your PIN?",help:"Ask the business for a private recovery link. After it verifies your identity, you can create a new PIN without losing your points, rewards or history.",safety:"Do not share your PIN or private link.",request:"Request recovery via WhatsApp",message:"Hello, I need to recover my FidelizaPRO access PIN. Could you verify my identity and send me a private recovery link?",fallback:"View business contact information"},
 PT:{title:"Esqueceu seu PIN?",help:"Peça ao negócio um link privado de recuperação. Após a verificação da sua identidade, você poderá criar um novo PIN sem perder pontos, recompensas ou histórico.",safety:"Não compartilhe seu PIN nem seu link privado.",request:"Solicitar recuperação pelo WhatsApp",message:"Olá, preciso recuperar meu PIN de acesso ao FidelizaPRO. Poderiam verificar minha identidade e me enviar um link privado de recuperação?",fallback:"Consultar os contatos do negócio"},
 FR:{title:"Code PIN oublié ?",help:"Demandez au commerce un lien privé de récupération. Après vérification de votre identité, vous pourrez créer un nouveau PIN sans perdre vos points, récompenses ou historique.",safety:"Ne partagez ni votre PIN ni votre lien privé.",request:"Demander la récupération via WhatsApp",message:"Bonjour, je dois récupérer mon PIN d’accès à FidelizaPRO. Pourriez-vous vérifier mon identité et m’envoyer un lien privé de récupération ?",fallback:"Consulter les coordonnées du commerce"},
 IT:{title:"Hai dimenticato il PIN?",help:"Chiedi all’attività un link privato di recupero. Dopo la verifica della tua identità, potrai creare un nuovo PIN senza perdere punti, premi o cronologia.",safety:"Non condividere il PIN né il link privato.",request:"Richiedi il recupero tramite WhatsApp",message:"Ciao, devo recuperare il PIN di accesso a FidelizaPRO. Potreste verificare la mia identità e inviarmi un link privato di recupero?",fallback:"Consulta i recapiti dell’attività"}
} as const;
type ModoPIN="initial"|"transfer"|"reset";
type ErrorPIN="mismatch"|"weak"|"incorrect"|"locked"|"unavailable"|"service"|"invalid";
type ApiDispositivo={ok:boolean;code?:string;mode?:ModoPIN;context?:unknown};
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
 const t=texto[idioma], dpin=textosPIN[idioma];
 const phone=safePhone(p.whatsapp);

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
 // Los avisos anteriores no suenan al acceder. Solo eventos nuevos posteriores
 // a la primera lectura, una vez por lote, mientras la pantalla está visible.
 const aplicar=useCallback((d:Contexto)=>{
   const old=snapshot.current;
   const ids=new Set(d.notificaciones.map(n=>n.id));
   const latest=Math.max(old?.latest??0,...d.notificaciones.map(n=>Date.parse(n.created_at)).filter(Number.isFinite));
   if(old&&d.sonido&&document.visibilityState==="visible"&&d.notificaciones.some(n=>!n.read_at&&!old.ids.has(n.id)&&Date.parse(n.created_at)>=old.latest))sonar();
   snapshot.current={ids,latest};setCtx(d);setFase("listo");
 },[sonar]);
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
     accessMode.current=null;setCtx(null);snapshot.current=null;setPuedeVincular(false);setFase("vincular");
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
 async function activarPIN(e:FormEvent){
   e.preventDefault();
   const codigo=inviteRef.current;
   if(pinBusy.current||ocupado||!codigo||!modoPIN||pinError==="locked"||pinError==="unavailable")return;
   if(!/^[0-9]{4}$/.test(pin)){setPinError("invalid");return;}
   if(modoPIN!=="transfer"&&pin!==confirmPin){setPinError("mismatch");return;}
   pinBusy.current=true;setOcupado(true);setError("");setPinError(null);
   const actual=++generation.current;updating.current=false;
   let activada=false;
   try{
     const ans=await apiDispositivo(p.businessId,{action:"activate",token:codigo,pin});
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
     if(accessMode.current==="device"){
       const ans=await apiDispositivo(p.businessId,{action:"logout"});
       if(!ans.ok)throw new Error("Logout failed");
     }else{
       const {error}=await supabase.auth.signOut({scope:"local"});if(error)throw error;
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
 const contacto=phone?<a className="fpc-button" href={`https://wa.me/${phone}?text=${encodeURIComponent(dpin.contactText)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/>{dpin.contact}</a>:null;
 const dr=textosRecuperacion[idioma];
 const recuperacion=<details className="fpc-recovery">
   <summary>{dr.title}</summary>
   <div className="fpc-recovery-content">
     <p>{dr.help}</p>
     <small>{dr.safety}</small>
     {phone?<a className="fpc-button fpc-primary" href={`https://wa.me/${phone}?text=${encodeURIComponent(dr.message)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/>{dr.request}</a>:
       <a className="fpc-button" href={`/negocio/${encodeURIComponent(p.businessId)}`}>{dr.fallback}</a>}
   </div>
 </details>;
 const marca=<><div className="fpc-top"><strong className="fpc-brand"><MarcaFidelizaPRO/></strong><div className="fpc-header-actions">{controlIdioma}<button type="button" className="fpc-button fpc-theme" aria-label={dpin.theme} onClick={cambiarTema}>{oscuro?<Sun size={18}/>:<Moon size={18}/>}</button></div></div>{p.marca.logo&&<img className="fpc-logo" src={p.marca.logo} alt="" referrerPolicy="no-referrer"/>}<h1>{p.marca.nombre}</h1></>;
 if(fase!=="listo"||!ctx){
   return <main className="fpc-gate" data-theme={oscuro?"dark":"light"}><style>{CSS}</style><div className="fpc-form">{marca}
      {fase==="cargando"?<p role="status">{t[4]}</p>:fase==="error"?<><p role="alert">{t[5]}</p><button className="fpc-button" onClick={()=>void load(true)}>{t[20]}</button><button className="fpc-button" onClick={elegirCorreo}>{dpin.email}</button>{contacto}</>:
      fase==="dispositivo"?<>
        <h2><LockKeyhole size={20}/>{dpin.title}</h2><p>{dpin.help}</p>
        <button className="fpc-button fpc-primary" onClick={()=>{setPinError(null);setFase("cargando");void load(true);}}>{dpin.retry}</button>
        {contacto}<button className="fpc-button" onClick={elegirCorreo}>{dpin.email}</button>
      </>:fase==="pin"&&modoPIN?<form onSubmit={activarPIN}>
        <h2><LockKeyhole size={20}/>{modoPIN==="transfer"?dpin.transfer:modoPIN==="reset"?dpin.reset:dpin.create}</h2>
        <p>{modoPIN==="transfer"?dpin.transferHelp:modoPIN==="reset"?dpin.resetHelp:dpin.createHelp}</p>
        <label>{dpin.pin}<input className="fpc-input fpc-pin" type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={e=>{setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4));if(pinError==="mismatch"||pinError==="weak"||pinError==="incorrect"||pinError==="invalid")setPinError(null);}} pattern="[0-9]{4}" maxLength={4} required disabled={ocupado||pinError==="locked"||pinError==="unavailable"}/></label>
        {modoPIN!=="transfer"&&<label>{dpin.repeat}<input className="fpc-input fpc-pin" type="password" inputMode="numeric" autoComplete="off" value={confirmPin} onChange={e=>{setConfirmPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4));if(pinError==="mismatch")setPinError(null);}} pattern="[0-9]{4}" maxLength={4} required disabled={ocupado||pinError==="locked"||pinError==="unavailable"}/></label>}
        <small>{dpin.remember}</small>
        <button className="fpc-button fpc-primary" disabled={ocupado||pinError==="locked"||pinError==="unavailable"||pin.length!==4||(modoPIN!=="transfer"&&confirmPin.length!==4)}>{ocupado?t[4]:modoPIN==="transfer"?dpin.confirm:dpin.activate}</button>
        {(pinError==="locked"||pinError==="unavailable")&&contacto}
        <button type="button" className="fpc-button" disabled={ocupado} onClick={elegirDispositivo}>{dpin.cancel}</button>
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
      {pinError&&<p role="alert" className="fpc-error">{dpin[pinError]}</p>}
      {error&&<p role="alert" className="fpc-error">{error}</p>}
      <a className="fpc-back" href={`/negocio/${p.businessId}`}>{p.marca.nombre}</a>
   </div></main>;
 }
 const sugerido=`${t[24]} ${ctx.cliente.nombre}. ${t[25]} ${p.marca.nombre}. ${t[26]}`;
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
 const secciones:InterfazClienteProps["secciones"]={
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
   </div>{resumenTarjetas}</>),
   recompensas:panel(<>{estadoLectura}{tarjetas&&<>{tarjetas.rewards.length===0?<p>{dt.none}</p>:tarjetas.rewards.map(premio=><PremioTarjeta key={premio.earned_reward_id} premio={premio} idioma={idioma}/>)}</>}</>),
   canjes:panel(<>{estadoLectura}{tarjetas&&<>{tarjetas.rewards.filter(r=>r.status==="redeemed").length===0?<p>{dt.noHistory}</p>:tarjetas.rewards.filter(r=>r.status==="redeemed").map(premio=><PremioTarjeta key={premio.earned_reward_id} premio={premio} idioma={idioma}/>)}</>}</>),
   perfil:panel(<><div className="fpc-box"><UserRound size={26}/><h2>{ctx.cliente.nombre}</h2><p>{t[19]}</p></div>{accessMode.current==="device"&&recuperacion}{preferencias}</>),
   notificaciones:panel(<>{preferencias}<div className="fpc-box"><div className="fpc-row"><Bell size={20}/><h2>{t[29]}</h2><button className="fpc-button fpc-refresh" onClick={()=>void load(true)} aria-label={t[20]}><RefreshCw size={18}/></button></div>
     {ctx.notificaciones.length===0?<p>{t[18]}</p>:ctx.notificaciones.map(n=><article key={n.id} className="fpc-event" data-unread={!n.read_at}>
       <div className="fpc-row">{!n.read_at&&<BellRing size={18}/>}<strong>{n.title}</strong><small>{n.read_at?t[31]:t[30]}</small></div><p>{n.body}</p><small>{fecha(n.created_at)}</small>
       {!n.read_at&&<button className="fpc-button" disabled={ocupado} onClick={()=>void leer(n.id)}>{t[17]}</button>}
     </article>)}
   </div></>)
 };
 if(phone)secciones.whatsapp=panel(<div className="fpc-box"><h2><MessageCircle size={21}/>{t[21]}</h2>
   <label>{t[22]}<textarea className="fpc-input" rows={5} maxLength={1200} value={mensaje??sugerido} onChange={e=>setMensaje(e.target.value)}/></label>
   <a className="fpc-button fpc-primary" href={`https://wa.me/${phone}?text=${encodeURIComponent(mensaje??sugerido)}`} target="_blank" rel="noopener noreferrer">{t[23]}</a></div>);
 return <><style>{CSS}</style>{error&&<div role="alert" className="fpc-fixed-error">{error}</div>}<InterfazCliente key={ctx.cliente.id} marca={p.marca} cliente={{nombre:ctx.cliente.nombre}} idioma={idioma} oscuro={oscuro} logoFideliza={p.logoFideliza} cambiarIdioma={cambiarIdioma} cambiarTema={cambiarTema} cerrarSesion={salir} cerrandoSesion={ocupado} notificacionesPendientes={ctx.notificaciones_pendientes} avisos={[]} secciones={secciones}/></>;
}

const CSS=`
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
