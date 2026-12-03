import { accord, fmtMontant } from "../../crm/utils/crm-ui";
import { LIBELLE_MOYEN, REGLES_PAR_DEFAUT } from "../constantes/relance.constante";
import {
  CompteursRelance,
  GroupeRelance,
  RelancesReponse,
  ReglesRelance,
} from "../types/relance.types";

const MINUTE = 60_000;

/** Un nombre lisible et positif, sinon la valeur par défaut du serveur. */
const valeur = (n: unknown, defaut: number) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : defaut);

/** Règles reçues, complétées par les défauts : jamais de phrase avec « undefined min ». */
export function reglesDe(data?: Pick<RelancesReponse, "regles"> | null): Required<ReglesRelance> {
  const r = data?.regles;
  return {
    delai_minutes: valeur(r?.delai_minutes, REGLES_PAR_DEFAUT.delai_minutes),
    duree_prise_minutes: valeur(r?.duree_prise_minutes, REGLES_PAR_DEFAUT.duree_prise_minutes),
    rappel_minutes: valeur(r?.rappel_minutes, REGLES_PAR_DEFAUT.rappel_minutes),
    fenetre_heures: valeur(r?.fenetre_heures, REGLES_PAR_DEFAUT.fenetre_heures),
  };
}

/** « 4 min », « 1 h », « 1 h 05 ». */
export function duree(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const reste = m % 60;
  return reste ? `${h} h ${String(reste).padStart(2, "0")}` : `${h} h`;
}

/**
 * Délai réglé, qui peut tomber sur une demi-minute : « 1 min 30 », « 3 min »,
 * « 30 s ». Jamais « 1.5 min ».
 */
export function delaiLisible(minutes: number): string {
  const secondes = Math.max(0, Math.round(minutes * 60));
  const m = Math.floor(secondes / 60);
  const s = secondes % 60;
  if (m >= 60 || s === 0) return duree(m);
  return m === 0 ? `${s} s` : `${m} min ${String(s).padStart(2, "0")}`;
}

/**
 * Ce que l'onglet dit du son (03/12) : un panier s'affiche tout de suite avec
 * ses actions ; le son ne vient qu'après le délai, si personne ne s'en occupe.
 */
export function texteDelaiSon(delaiMinutes: number): string {
  return delaiMinutes > 0
    ? `Le son retentit ${delaiLisible(delaiMinutes)} après la commande si personne ne s'en occupe.`
    : "Le son retentit dès la commande.";
}

/**
 * Le son de ce groupe n'est pas encore dû (03/12) : le panier vient d'être
 * créé, ou un paiement vient d'y être tenté. Il est déjà à relancer, avec ses
 * actions. Serveur plus ancien : champ absent, lu comme « son dû ».
 */
export function sonEnAttente(g: Pick<GroupeRelance, "etat" | "son_le">, maintenant: number): boolean {
  if (g.etat !== "A_RELANCER" || !g.son_le) return false;
  const le = Date.parse(g.son_le);
  return Number.isFinite(le) && le > maintenant;
}

/**
 * Temps restant avant le son, à dix secondes près (le rythme de l'horloge de
 * l'écran) : « 1 min 20 », « 40 s ». Arrondi vers le bas : l'horloge de
 * l'écran peut avoir dix secondes de retard, et lire « 1 min 40 » pour un
 * délai réglé à 1 min 30 ferait douter du réglage.
 */
export function resteAvantSon(iso: string, maintenant: number): string {
  const ms = Date.parse(iso) - maintenant;
  if (!Number.isFinite(ms) || ms < 10_000) return "quelques secondes";
  return delaiLisible((Math.floor(ms / 10_000) * 10) / 60);
}

/** Groupes à relancer dont le son est dû : ceux que le rappel sonore concerne. */
export function groupesASonner(groupes: GroupeRelance[] | undefined, maintenant: number): GroupeRelance[] {
  return (groupes ?? []).filter((g) => g.etat === "A_RELANCER" && !sonEnAttente(g, maintenant));
}

const minutesDepuis = (iso: string, maintenant: number) => (maintenant - Date.parse(iso)) / MINUTE;

/** « depuis 4 min », « depuis 1 h 12 » ; l'âge se lit sur la création du panier. */
export function depuis(iso: string, maintenant: number): string {
  const m = minutesDepuis(iso, maintenant);
  if (!Number.isFinite(m)) return "";
  return m < 1 ? "depuis moins d'une minute" : `depuis ${duree(m)}`;
}

/** « il y a 12 min ». */
export function ilYa(iso: string, maintenant: number): string {
  const m = minutesDepuis(iso, maintenant);
  if (!Number.isFinite(m)) return "";
  return m < 1 ? "il y a moins d'une minute" : `il y a ${duree(m)}`;
}

/** Temps restant avant une échéance, arrondi à la minute supérieure : « 8 min ». */
export function reste(iso: string, maintenant: number): string {
  const ms = Date.parse(iso) - maintenant;
  if (!Number.isFinite(ms) || ms <= 0) return "moins d'une minute";
  return duree(Math.max(1, Math.ceil(ms / MINUTE)));
}

/**
 * Heure d'un instant récent, lue par l'agent au téléphone : « à 14 h 32 »
 * le jour même, « hier à 21 h 05 », sinon « le 29/09 à 9 h 40 ».
 */
export function aLHeure(iso: string, maintenant: number): string {
  const t = new Date(iso);
  if (!Number.isFinite(t.getTime())) return "";
  const heure = `${t.getHours()} h ${String(t.getMinutes()).padStart(2, "0")}`;
  const jour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const ecart = Math.round((jour(new Date(maintenant)) - jour(t)) / 86_400_000);
  if (ecart <= 0) return `à ${heure}`;
  if (ecart === 1) return `hier à ${heure}`;
  const date = `${String(t.getDate()).padStart(2, "0")}/${String(t.getMonth() + 1).padStart(2, "0")}`;
  return `le ${date} à ${heure}`;
}

/**
 * Clé d'une alerte d'un groupe : sa tête ET l'instant de l'alerte. Une prise
 * expirée réalerte la même tête avec un nouvel `alerte_le` : la clé change et
 * l'alerte sonne de nouveau, au lieu d'être prise pour un doublon.
 */
export const cleAlerte = (g: Pick<GroupeRelance, "tete" | "alerte_le">) => `${g.tete.id}@${g.alerte_le ?? ""}`;

/**
 * Pastille « annulée par le client » d'un groupe, ou null.
 *
 * Sur une commande à confirmer, l'annulation signalée par le serveur est
 * celle d'une commande PRÉCÉDENTE du même client : il a fait « Modifier ma
 * commande », puis validé celle-ci, qui reste à confirmer. Dite en ambre
 * « Annulée par le client », elle faisait croire que le client avait renoncé,
 * et l'agent risquait de ne pas appeler, ou d'annuler une commande valide.
 */
/**
 * Où se paie une commande « à la réception » (26/11) : au livreur pour une
 * livraison, au restaurant pour une commande à emporter ou sur place. Type
 * absent : « à la livraison », le seul cas d'avant.
 */
export const lieuPaiementReception = (type?: string | null): string =>
  type && type !== "DELIVERY" ? "au restaurant" : "à la livraison";

export function pastilleAnnulation(
  g: Pick<GroupeRelance, "a_confirmer" | "signaux">,
  maintenant: number,
): { texte: string; ton: "ambre" | "gris" } | null {
  // Serveur plus ancien : signal absent, lu comme « non annulée ».
  const annulee = g.signaux.annulee_par_client ?? null;
  if (!annulee) return null;
  return g.a_confirmer
    ? { texte: `Commande précédente annulée par le client ${aLHeure(annulee.le, maintenant)}`, ton: "gris" }
    : { texte: `Annulée par le client ${aLHeure(annulee.le, maintenant)}`, ton: "ambre" };
}

/**
 * Pastille « commande récente » : le même client a passé une commande peu
 * avant, doublon probable. Elle ne parle de paiement que si cette commande
 * est payée (recette du 20/10 : « A déjà payé » pour une commande du site
 * confirmée, à payer au livreur). Serveur plus ancien, sans `payee` : on ne
 * dit pas « payé ».
 */
export function texteCommandeRecente(
  g: Pick<GroupeRelance, "signaux">,
  maintenant: number,
): string | null {
  const s = g.signaux.commande_recente ?? null;
  if (!s) return null;
  const verbe = s.payee === true ? "A déjà payé" : "A déjà commandé";
  return `${verbe} ${s.reference} ${ilYa(s.created_at, maintenant)} : vérifiez avant d'appeler`;
}

/**
 * Commande à confirmer dont un autre panier du même client se paie peut-être
 * en ligne en ce moment (signal du serveur, jusqu'à la fin du délai) : texte
 * de la pastille, ou null. Transmettre la commande à confirmer pendant ce
 * paiement ferait deux commandes préparées et deux encaissements.
 */
export function textePaiementEnLigne(
  g: Pick<GroupeRelance, "a_confirmer" | "signaux">,
  maintenant: number,
): string | null {
  // Serveur plus ancien : signal absent.
  const s = g.signaux.paiement_en_ligne_en_cours ?? null;
  if (!s || !g.a_confirmer || !(Date.parse(s.jusqua) > maintenant)) return null;
  return `Paiement en ligne en cours sur ${s.reference} : vérifiez avec le client avant de transmettre`;
}

/**
 * Pastille d'un paiement KKiaPay que le webhook a apporté sans confirmer la
 * commande (14/11) : « Paiement KKiaPay reçu à 14 h 32 : 8 780 F par Mobile
 * Money, non confirmé ». Le panier est cité s'il n'est pas la tête. Null sans
 * signal (serveur plus ancien compris).
 */
export function textePaiementSignale(
  g: Pick<GroupeRelance, "tete" | "signaux">,
  maintenant: number,
): string | null {
  const s = g.signaux.paiement_signale ?? null;
  if (!s) return null;
  const panier = s.order_id !== g.tete.id ? ` sur ${s.reference}` : "";
  const montant = typeof s.montant === "number" ? ` : ${fmtMontant(s.montant)}` : "";
  const moyen = s.moyen ? ` par ${LIBELLE_MOYEN[s.moyen] ?? s.moyen}` : "";
  return `Paiement KKiaPay reçu ${aLHeure(s.le, maintenant)}${panier}${montant}${moyen}, non confirmé`;
}

/**
 * Boîte « Le client confirme sa commande ? » d'une commande à confirmer dont
 * un autre panier se paie peut-être en ligne : ce qu'il faut demander avant
 * de la transmettre. Null sans ce signal.
 */
export function avertissementRepriseEnLigne(
  g: Pick<GroupeRelance, "a_confirmer" | "signaux">,
  maintenant: number,
): string | null {
  if (!textePaiementEnLigne(g, maintenant)) return null;
  const reference = g.signaux.paiement_en_ligne_en_cours!.reference;
  return (
    `Un paiement en ligne est en cours sur ${reference}. Si le client le termine, ne transmettez pas cette ` +
    `commande : annulez-la avec la raison « Doublon ».`
  );
}

/**
 * « 1 commande à relancer : Anne Marie Aka, 5 050 F, depuis 4 min » ou le
 * résumé de plusieurs. Une commande du site à payer à la livraison le dit :
 * l'agent appelle pour la confirmer, pas pour un paiement. L'annulation d'une
 * commande précédente du même client (« Modifier ma commande ») n'y est pas
 * dite : la commande à confirmer, elle, est valide.
 */
export function texteBandeau(groupes: GroupeRelance[], maintenant: number): string {
  const aRelancer = groupes.filter((g) => g.etat === "A_RELANCER");
  const n = aRelancer.length;
  if (n === 0) return "";

  // Serveur plus ancien : champ absent, lu comme « pas à confirmer ».
  const aConfirmer = aRelancer.filter((g) => !!g.a_confirmer).length;
  const refuses = aRelancer.filter((g) => g.signaux.paiement_refuse).length;
  // Serveur plus ancien : signal absent, lu comme « non annulée ». Groupe à
  // confirmer : c'est une commande précédente qui est annulée, pas celle-ci.
  const annulees = aRelancer.filter((g) => !g.a_confirmer && !!g.signaux.annulee_par_client).length;
  // Serveur plus ancien : signal absent, lu comme « aucun paiement signalé ».
  const signales = aRelancer.filter((g) => !!g.signaux.paiement_signale).length;
  const parts = [
    aConfirmer ? `${aConfirmer} à confirmer` : "",
    refuses ? `${refuses} ${accord(refuses, "paiement refusé", "paiements refusés")}` : "",
    annulees ? `${annulees} ${accord(annulees, "annulée", "annulées")} par le client` : "",
    signales ? `${signales} ${accord(signales, "paiement reçu non confirmé", "paiements reçus non confirmés")}` : "",
  ].filter(Boolean);
  const suffixe = parts.length ? `, dont ${parts.join(" et ")}` : "";

  if (n === 1) {
    const { tete, signaux, a_confirmer } = aRelancer[0];
    const motif = [
      a_confirmer ? `paiement ${lieuPaiementReception(tete?.type)}, appeler pour confirmer` : "",
      textePaiementEnLigne(aRelancer[0], maintenant) ? "paiement en ligne en cours" : "",
      !a_confirmer && signaux.annulee_par_client ? "annulée par le client" : "",
      signaux.paiement_refuse ? "paiement refusé" : "",
      signaux.paiement_signale ? "paiement KKiaPay reçu, non confirmé" : "",
    ].filter(Boolean);
    return `1 commande à relancer : ${tete.client_nom}, ${fmtMontant(tete.amount)}, ${depuis(tete.created_at, maintenant)}${motif.length ? `, ${motif.join(", ")}` : ""}`;
  }
  const plusAncienne = aRelancer.reduce((a, g) => (Date.parse(g.tete.created_at) < Date.parse(a) ? g.tete.created_at : a), aRelancer[0].tete.created_at);
  return `${n} commandes à relancer, la plus ancienne ${depuis(plusAncienne, maintenant)}${suffixe}`;
}

/** Infobulle du compteur : « 2 à relancer, 1 prise par l'équipe » ; les parts à zéro sont omises. */
export function texteInfobulle(c?: CompteursRelance | null): string {
  if (!c) return "À relancer";
  const pris = c.pris ?? 0;
  const parts = [
    c.a_relancer ? `${c.a_relancer} à relancer` : "",
    pris ? `${pris} ${accord(pris, "prise", "prises")} par l'équipe` : "",
    c.en_cours ? `${c.en_cours} ${accord(c.en_cours, "paiement", "paiements")} en cours` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Aucune commande à relancer";
}

/** Message d'un refus prêt à recevoir une suite : « Déjà prise par Koffi Yao » (sans point final). */
export const sansPointFinal = (message: string) => message.trim().replace(/[.\s]+$/, "");

/**
 * Message d'un refus de « Confirmer le paiement ». Le client HTTP remplace le
 * texte d'un 5xx par un message générique : celui du serveur (« KKiaPay ne
 * répond pas… ») dit mieux quoi faire. Les autres refus (400, 409) portent
 * déjà le texte du serveur.
 */
export function messageErreurConfirmation(e: Error & { status?: number; messageServeur?: string }): string {
  return (!!e.status && e.status >= 500 && e.messageServeur) || e.message || "Confirmation impossible.";
}
