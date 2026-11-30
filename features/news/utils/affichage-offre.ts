/**
 * AFFICHAGE D'UNE OFFRE DEPUIS SA FICHE (30/11, soir). Règles pures.
 *
 * Avant : un code promo se créait dans Fidélisation, puis s'annonçait dans
 * Marketing, Nouveautés, en le resélectionnant. Deux écrans pour une seule
 * intention, et la coche « Publier sur l'appli et le site » n'affichait rien.
 *
 * Maintenant : la fiche d'un code promo ou d'une offre de livraison porte son
 * affichage. Derrière, c'est toujours UNE nouveauté (`News`) qui désigne
 * l'offre : rien ne change pour le serveur, l'appli ni le site. Ce fichier
 * écrit les textes proposés (tirés de la remise), retrouve la nouveauté d'une
 * offre et dit en un mot si le client la voit.
 *
 * ⚠️ Les pastilles (« −20 % », « Livraison offerte ») sont écrites par le
 * serveur (`backend/.../a-la-une.rules.ts`). Elles sont recopiées ICI pour
 * l'aperçu d'une offre pas encore enregistrée : garder les deux en accord.
 */
import type { Emplacement, News } from "../types/news.types";
import { EMPLACEMENTS, ETAT_VIDE, EtatFormulaire, etatDepuis } from "./mise-en-avant";

const MOINS = "−";
const INSECABLE = " ";

/** Type d'offre qui se règle depuis sa propre fiche. */
export type TypeOffreFiche = "PROMO_CODE" | "DELIVERY_OFFER";

/** Où s'affiche une offre que l'on vient de publier, avant tout autre choix. */
export const EMPLACEMENTS_PAR_DEFAUT: Emplacement[] = ["OFFERS_BLOCK"];

// ---------------------------------------------------------------------------
// Écriture des montants (comme le serveur)
// ---------------------------------------------------------------------------

/** « 5 000 F » : milliers séparés par une espace insécable. */
export function francs(montant: number): string {
  const entier = Math.round(Number(montant) || 0);
  return `${String(entier).replace(/\B(?=(\d{3})+(?!\d))/g, INSECABLE)}${INSECABLE}F`;
}

/** « 20 » ou « 12,5 », sans zéro inutile. */
const nombre = (valeur: number): string => String(Math.round((Number(valeur) || 0) * 10) / 10).replace(".", ",");

const pourCent = (valeur: number): string => `${nombre(valeur)}${INSECABLE}%`;

// ---------------------------------------------------------------------------
// Code promo
// ---------------------------------------------------------------------------

export interface RemiseCode {
  discount_type: "PERCENTAGE" | "FIXED_AMOUNT" | "BUY_X_GET_Y";
  discount_value: number;
}

/** Sur quoi porte le code, comme dans son formulaire. */
export type PorteeCode = "all" | "specific" | "categories";

/** « −20 % », « −500 F ». */
export function pastilleCode(code: RemiseCode): string {
  return code.discount_type === "PERCENTAGE"
    ? `${MOINS}${pourCent(code.discount_value)}`
    : `${MOINS}${francs(code.discount_value)}`;
}

/** Titre proposé : « −20 % sur votre commande », « −500 F sur une sélection de plats ». */
export function titreCode(code: RemiseCode, portee: PorteeCode): string {
  const sur =
    portee === "specific"
      ? "sur une sélection de plats"
      : portee === "categories"
        ? "sur une sélection de catégories"
        : "sur votre commande";
  return `${pastilleCode(code)} ${sur}`;
}

/** Phrase proposée : « Avec le code NATION20 ». */
export function phraseCode(code: string): string {
  const propre = code.trim().toUpperCase();
  return propre ? `Avec le code ${propre}` : "";
}

// ---------------------------------------------------------------------------
// Offre de livraison
// ---------------------------------------------------------------------------

export interface RemiseLivraison {
  type: "FREE_DELIVERY" | "PERCENTAGE" | "FIXED_AMOUNT" | "FIXED_PRICE";
  value: number;
  price_tiers?: { max_km: number; price: number }[] | null;
  min_order_amount?: number | null;
}

/** Paliers utilisables : une distance, un prix qui n'est pas négatif. */
const paliersValides = (offre: RemiseLivraison) =>
  (offre.price_tiers ?? []).filter(
    (p) => Number.isFinite(Number(p?.max_km)) && Number(p.max_km) > 0 && Number.isFinite(Number(p?.price)) && Number(p.price) >= 0,
  );

/** « Livraison offerte », « Livraison −50 % », « Livraison à 1 000 F », « Livraison dès 500 F ». */
export function pastilleLivraison(offre: RemiseLivraison): string {
  switch (offre.type) {
    case "FREE_DELIVERY":
      return "Livraison offerte";
    case "PERCENTAGE":
      return offre.value >= 100 ? "Livraison offerte" : `Livraison ${MOINS}${pourCent(offre.value)}`;
    case "FIXED_AMOUNT":
      return `Livraison ${MOINS}${francs(offre.value)}`;
    case "FIXED_PRICE": {
      const paliers = paliersValides(offre);
      const prix = paliers.length > 0 ? Math.min(...paliers.map((p) => Number(p.price))) : Number(offre.value) || 0;
      if (paliers.length > 0 && prix === 0) return "Livraison offerte";
      if (!(prix > 0)) return "Offre de livraison";
      return paliers.length > 1 ? `Livraison dès ${francs(prix)}` : `Livraison à ${francs(prix)}`;
    }
    default:
      return "Offre de livraison";
  }
}

/** Titre proposé : la pastille elle-même. */
export const titreLivraison = pastilleLivraison;

/** Phrase proposée : « Dès 5 000 F de commande », ou rien sans minimum. */
export function phraseLivraison(offre: RemiseLivraison): string {
  const minimum = Number(offre.min_order_amount) || 0;
  return minimum > 0 ? `Dès ${francs(minimum)} de commande` : "";
}

// ---------------------------------------------------------------------------
// La nouveauté d'une offre
// ---------------------------------------------------------------------------

/**
 * La nouveauté qui affiche cette offre : celle qui est publiée d'abord, puis
 * la plus récente. `null` : l'offre n'a jamais été affichée.
 */
export function affichageDe(nouveautes: News[] | undefined, type: TypeOffreFiche, offreId: string | null | undefined): News | null {
  if (!offreId) return null;
  const liees = (nouveautes ?? []).filter(
    (n) => n.offerType === type && (type === "PROMO_CODE" ? n.promoCodeId : n.deliveryOfferId) === offreId,
  );
  if (liees.length === 0) return null;
  return [...liees].sort(
    (a, b) => Number(b.isActive) - Number(a.isActive) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];
}

/** Toutes les nouveautés d'offres, rangées par offre, pour les listes. */
export function affichagesParOffre(nouveautes: News[] | undefined, type: TypeOffreFiche): Map<string, News> {
  const parOffre = new Map<string, News>();
  for (const n of nouveautes ?? []) {
    if (n.offerType !== type) continue;
    const id = type === "PROMO_CODE" ? n.promoCodeId : n.deliveryOfferId;
    if (!id || parOffre.has(id)) continue;
    const retenue = affichageDe(nouveautes, type, id);
    if (retenue) parOffre.set(id, retenue);
  }
  return parOffre;
}

/**
 * État de départ du bloc d'affichage : la nouveauté déjà enregistrée, sinon
 * les textes proposés et le bloc « Offres du moment ».
 */
export function etatAffichageInitial(
  existante: News | null,
  type: TypeOffreFiche,
  textes: { titre: string; phrase: string },
): EtatFormulaire {
  if (existante) return etatDepuis(existante);
  return {
    ...ETAT_VIDE,
    offerType: type,
    placements: [...EMPLACEMENTS_PAR_DEFAUT],
    title: textes.titre,
    content: textes.phrase,
    isActive: true,
  };
}

/** Le texte enregistré est-il celui que la remise propose (jamais retouché) ? */
export const suitLOffre = (enregistre: string | null | undefined, propose: string): boolean =>
  (enregistre ?? "").trim() === "" || (enregistre ?? "").trim() === propose.trim();

// ---------------------------------------------------------------------------
// Ce que disent les listes
// ---------------------------------------------------------------------------

export type EtatAffichage = "AFFICHE" | "EN_ATTENTE" | "NON_AFFICHE";

export interface ResumeAffichage {
  etat: EtatAffichage;
  /** « Affiché », « Affichage en attente », ou rien. */
  libelle: string | null;
  /** Endroits de l'appli, en clair. */
  emplacements: string[];
}

/**
 * Ce qu'une liste dit de l'affichage d'une offre :
 * - AFFICHE : les clients la voient en ce moment ;
 * - EN_ATTENTE : publiée, mais pas montrée (offre finie, désactivée, pas
 *   encore commencée, ou hors de la période de l'annonce) ;
 * - NON_AFFICHE : rien à dire.
 */
export function resumeAffichage(nouveaute: News | null | undefined): ResumeAffichage {
  if (!nouveaute || !nouveaute.isActive) return { etat: "NON_AFFICHE", libelle: null, emplacements: [] };
  const emplacements = (nouveaute.placements ?? []).map(
    (valeur) => EMPLACEMENTS.find((e) => e.valeur === valeur)?.libelle ?? valeur,
  );
  if (nouveaute.a_l_affiche === false) return { etat: "EN_ATTENTE", libelle: "Affichage en attente", emplacements };
  return { etat: "AFFICHE", libelle: "Affiché", emplacements };
}
