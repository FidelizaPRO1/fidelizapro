"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";
import { obtenerLocale } from "@/app/panel/IdiomasPanel";
const textos = {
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
