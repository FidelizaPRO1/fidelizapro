"use client";
// FidelizaPRO | NEG-38.4.3.3.4.2.1
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { PermisoOperativo } from "@/lib/contexto-operativo";
import { useIdiomaPanel, useContextoCuentaPanel } from "@/app/panel/EstructuraPanel";
import { obtenerLocale } from "@/app/panel/IdiomasPanel";
const textos = {
 motorInactivo: ["El registro integral no está habilitado. Consulta con el administrador.", "Integrated registration is not enabled. Contact the administrator.", "O registro integrado não está habilitado. Consulte o administrador.", "L’enregistrement intégré n’est pas activé. Contactez l’administrateur.", "La registrazione integrata non è attiva. Contatta l’amministratore."],
 accesoCambio: ["Tu acceso ha cambiado o no está disponible. Vuelve a clientes para actualizarlo.", "Your access has changed or is unavailable. Return to customers to refresh it.", "Seu acesso mudou ou está indisponível. Volte aos clientes para atualizá-lo.", "Votre accès a changé ou est indisponible. Retournez aux clients pour l’actualiser.", "Il tuo accesso è cambiato o non è disponibile. Torna ai clienti per aggiornarlo."],
 verificando: ["Verificando acceso…", "Checking access…", "Verificando acesso…", "Vérification de l’accès…", "Verifica dell’accesso…"],
 volver: ["Volver a clientes", "Back to customers", "Voltar aos clientes", "Retour aux clients", "Torna ai clienti"],
 titulo: ["Gestión de puntos", "Points management", "Gestão de pontos", "Gestion des points", "Gestione punti"],
 disponibles: ["Puntos disponibles", "Available points", "Pontos disponíveis", "Points disponibles", "Punti disponibili"],
 sumar: ["Sumar puntos", "Add points", "Adicionar pontos", "Ajouter des points", "Aggiungi punti"],
 canjear: ["Canjear recompensa", "Redeem reward", "Resgatar recompensa", "Échanger une récompense", "Riscatta premio"],
 historial: ["Historial de puntos", "Points history", "Histórico de pontos", "Historique des points", "Cronologia punti"],
 ultimos: ["Últimos movimientos registrados del cliente.", "Latest recorded customer transactions.", "Últimas movimentações registradas do cliente.", "Dernières opérations enregistrées du client.", "Ultimi movimenti registrati del cliente."],
 vacio: ["Este cliente todavía no tiene movimientos.", "This customer has no transactions yet.", "Este cliente ainda não tem movimentações.", "Ce client n’a encore aucune opération.", "Questo cliente non ha ancora movimenti."],
 saldo: ["Saldo resultante:", "Resulting balance:", "Saldo resultante:", "Solde résultant :", "Saldo risultante:"],
 puntos: ["puntos", "points", "pontos", "points", "punti"],
 noRegistrado: ["No registrado", "Not recorded", "Não registrado", "Non enregistré", "Non registrato"],
 responsable: ["Responsable:", "Responsible person:", "Responsável:", "Responsable :", "Responsabile:"],
 sinNombre: ["Nombre no disponible", "Name unavailable", "Nome indisponível", "Nom indisponible", "Nome non disponibile"],
 reversion: ["Movimiento de reversión", "Reversal transaction", "Movimentação de estorno", "Opération d’annulation", "Movimento di storno"],
 revertido: ["Movimiento revertido", "Reversed transaction", "Movimentação estornada", "Opération annulée", "Movimento stornato"],
} as const;
const indices = { ES: 0, EN: 1, PT: 2, FR: 3, IT: 4 } as const;
export function TextoPuntos({ clave }: { clave: keyof typeof textos }) {
 const idioma = useIdiomaPanel();
 return <>{textos[clave][indices[idioma] ?? 0]}</>;
}
export function NumeroPuntos({ valor }: { valor: number }) {
 const idioma = useIdiomaPanel();
 return <>{valor.toLocaleString(obtenerLocale(idioma))}</>;
}
export function FechaPuntos({ fecha }: { fecha: string }) {
 const idioma = useIdiomaPanel();
 return <>{new Date(fecha).toLocaleString(obtenerLocale(idioma), { timeZone: "America/Bogota" })}</>;
}
export function VolverClientes() {
 const ruta = usePathname();
 const panel = ruta?.startsWith("/panel/");
 return <Link href={panel ? "/panel/clientes" : "/clientes"} style={{display:"inline-block",color:"var(--fp-text, #14B8A6)",textDecoration:"none",marginBottom:20}}>← <TextoPuntos clave="volver" /></Link>;
}


// En el panel, no mantener una ficha visible si cambia la cuenta o su acceso.
// La pagina y las acciones de servidor siguen siendo la autoridad de seguridad.
export function ProteccionFichaOperativa({
 usuarioId,negocioId,legado,permisos,children,
}:{
 usuarioId:string;
 negocioId:string;
 legado:boolean;
 permisos:PermisoOperativo[];
 children:ReactNode;
}){
 const ruta=usePathname();
 const cuenta=useContextoCuentaPanel();
 if(!ruta?.startsWith("/panel/"))return <>{children}</>;
 if(!cuenta)return <p role="status"><TextoPuntos clave="verificando"/></p>;
 const negocio=cuenta.estado==="unico"&&cuenta.negocios.length===1?cuenta.negocio:null;
 const esLegado=!!negocio&&(negocio.modo==="propietario"||negocio.modo==="legado");
 const autorizado=!!negocio&&cuenta.usuario.id===usuarioId&&negocio.id===negocioId
   &&esLegado===legado
   &&permisos.every(p=>negocio.enforcement===true
     ?negocio.permisos?.[p]===true
     :negocio.enforcement===false&&esLegado);
 if(!autorizado)return <section role="status" style={{padding:20}}>
   <VolverClientes/>
   <p><TextoPuntos clave="accesoCambio"/></p>
 </section>;
 return <>{children}</>;
}
