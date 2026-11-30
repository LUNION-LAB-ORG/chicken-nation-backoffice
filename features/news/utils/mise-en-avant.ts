/**
 * NOUVEAUTÉ = MISE EN AVANT (« À la une », 30/11). Règles pures du formulaire.
 *
 * Une nouveauté désigne une offre qui existe (code promo public, offre de
 * livraison, plats en promotion, jeu) ou aucune, et dit où s'afficher dans
 * l'appli. Les règles de l'offre (remise, période, cible) restent dans son
 * écran d'origine : ce formulaire ne fait que la désigner.
 *
 * Le serveur refait les mêmes contrôles (`news.service.ts`,
 * `a-la-une.rules.ts`).
 */
import type { Audience, Emplacement, News, OffresAnnoncables, TypeOffre } from "../types/news.types";

export const TYPES_OFFRE: { valeur: TypeOffre; libelle: string; aide: string }[] = [
  { valeur: "NONE", libelle: "Aucune", aide: "Une annonce libre : une image, un titre, un lien." },
  { valeur: "PROMO_CODE", libelle: "Code promo", aide: "Le client copie le code depuis la page de l'offre." },
  { valeur: "DELIVERY_OFFER", libelle: "Offre de livraison", aide: "Appliquée toute seule au calcul des frais." },
  { valeur: "DISH_PROMOTIONS", libelle: "Plats en promotion", aide: "Les plats dont le prix est réduit dans Menus." },
  { valeur: "GAME", libelle: "Jeu", aide: "Le jeu Combo ouvert en ce moment." },
];

export type ChampImage = "image" | "popupImage" | "illustration";

export const EMPLACEMENTS: { valeur: Emplacement; libelle: string; aide: string; image?: ChampImage }[] = [
  { valeur: "BANNER", libelle: "Bannière d'accueil", aide: "Les images qui défilent en haut de l'accueil.", image: "image" },
  {
    valeur: "OFFERS_BLOCK",
    libelle: "Bloc « Offres du moment »",
    aide: "Une section à part sur l'accueil, avec son compte à rebours.",
    image: "illustration",
  },
  {
    valeur: "COUNTDOWN_BAR",
    libelle: "Bandeau à compte à rebours",
    aide: "Flottant au-dessus des onglets, que le client peut fermer.",
  },
  {
    valeur: "OPENING_POPUP",
    libelle: "Fenêtre à l'ouverture",
    aide: "À l'ouverture de l'appli, une fois par jour.",
    image: "popupImage",
  },
  { valeur: "DISH_BADGE", libelle: "Pastille sur les plats", aide: "Sur chaque plat concerné par l'offre." },
];

/** Images envoyées pour les écrans de l'appli : où elles servent, et leur format. */
export const IMAGES: { champ: ChampImage; libelle: string; sert: string; format: string; ratio: string }[] = [
  {
    champ: "image",
    libelle: "Bannière",
    sert: "Bannière d'accueil. Sert aussi à la fenêtre d'annonce si celle-ci n'a pas sa photo.",
    format: "1500 × 600 px (2,5 pour 1), JPG ou PNG",
    ratio: "2.5 / 1",
  },
  {
    champ: "popupImage",
    libelle: "Photo de la fenêtre d'annonce",
    sert: "Haut de la fenêtre qui s'ouvre au lancement de l'appli.",
    format: "1200 × 600 px (2 pour 1), JPG ou PNG",
    ratio: "2 / 1",
  },
  {
    champ: "illustration",
    libelle: "Illustration de l'offre",
    sert: "Page de l'offre et bloc « Offres du moment ». Sans image, l'appli dessine un chronomètre.",
    format: "800 × 800 px (carrée), PNG sur fond transparent",
    ratio: "1 / 1",
  },
];

export const AUDIENCES: { valeur: Audience; libelle: string }[] = [
  { valeur: "ETUDIANT", libelle: "Étudiants" },
  { valeur: "STANDARD", libelle: "Standard" },
  { valeur: "VIP", libelle: "VIP" },
  { valeur: "VVIP", libelle: "VVIP" },
];

export interface EtatFormulaire {
  title: string;
  content: string;
  link: string;
  isActive: boolean;
  offerType: TypeOffre;
  promoCodeId: string;
  deliveryOfferId: string;
  placements: Emplacement[];
  buttonLabel: string;
  /** Saisies d'un champ « datetime-local » (heure de l'appareil), ou vide. */
  startsAt: string;
  endsAt: string;
  audiences: Audience[];
  backgroundColor: string;
  textColor: string;
}

export const ETAT_VIDE: EtatFormulaire = {
  title: "",
  content: "",
  link: "",
  isActive: true,
  offerType: "NONE",
  promoCodeId: "",
  deliveryOfferId: "",
  placements: ["BANNER"],
  buttonLabel: "",
  startsAt: "",
  endsAt: "",
  audiences: [],
  backgroundColor: "",
  textColor: "",
};

const deux = (n: number) => String(n).padStart(2, "0");

/** Date du serveur (ISO) vers la saisie d'un champ « datetime-local », à l'heure de l'appareil. */
export function versSaisieDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
}

/** Saisie d'un champ « datetime-local » vers une date ISO, ou vide. */
export function depuisSaisieDate(saisie: string): string {
  if (!saisie) return "";
  const d = new Date(saisie);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

/** État du formulaire pour une nouveauté existante (une d'avant le 30/11 : bannière sans offre). */
export function etatDepuis(item: News | null | undefined): EtatFormulaire {
  if (!item) return { ...ETAT_VIDE };
  return {
    title: item.title,
    content: item.content ?? "",
    link: item.link ?? "",
    isActive: item.isActive,
    offerType: item.offerType ?? "NONE",
    promoCodeId: item.promoCodeId ?? "",
    deliveryOfferId: item.deliveryOfferId ?? "",
    placements: item.placements?.length ? [...item.placements] : ["BANNER"],
    buttonLabel: item.buttonLabel ?? "",
    startsAt: versSaisieDate(item.startsAt),
    endsAt: versSaisieDate(item.endsAt),
    audiences: item.audiences ? [...item.audiences] : [],
    backgroundColor: item.backgroundColor ?? "",
    textColor: item.textColor ?? "",
  };
}

/** L'offre annoncée porte-t-elle une date de fin (code promo, offre de livraison, jeu) ? */
export const offreDatee = (type: TypeOffre): boolean =>
  type === "PROMO_CODE" || type === "DELIVERY_OFFER" || type === "GAME";

/** L'offre désigne-t-elle des plats (pastilles) ? */
export const offreSurDesPlats = (type: TypeOffre): boolean =>
  type === "PROMO_CODE" || type === "DELIVERY_OFFER" || type === "DISH_PROMOTIONS";

/** Première raison qui empêche d'enregistrer, ou null. */
export function erreurFormulaire(etat: EtatFormulaire): string | null {
  if (!etat.title.trim()) return "Le titre est requis.";
  if (etat.offerType === "PROMO_CODE" && !etat.promoCodeId) return "Choisissez le code promo à annoncer.";
  if (etat.offerType === "DELIVERY_OFFER" && !etat.deliveryOfferId) return "Choisissez l'offre de livraison à annoncer.";
  if (etat.placements.length === 0) return "Choisissez au moins un endroit où l'afficher.";
  if (etat.startsAt && etat.endsAt && new Date(etat.endsAt).getTime() <= new Date(etat.startsAt).getTime()) {
    return "La fin doit être après le début.";
  }
  if (etat.placements.includes("COUNTDOWN_BAR") && !offreDatee(etat.offerType) && !etat.endsAt) {
    return "Le bandeau à compte à rebours demande une date de fin : choisissez une offre datée, ou indiquez la fin de l'annonce.";
  }
  if (etat.placements.includes("DISH_BADGE") && !offreSurDesPlats(etat.offerType)) {
    return "La pastille sur les plats demande un code promo, une offre de livraison ou les plats en promotion.";
  }
  if (etat.buttonLabel.trim().length > 40) return "Le texte du bouton ne dépasse pas 40 caractères.";
  for (const couleur of [etat.backgroundColor, etat.textColor]) {
    if (couleur && !/^#[0-9a-fA-F]{6}$/.test(couleur)) return "Une couleur s'écrit « #RRGGBB ».";
  }
  return null;
}

export interface FichiersFormulaire {
  image?: File | null;
  popupImage?: File | null;
  illustration?: File | null;
  /** Images déjà enregistrées que l'on retire. */
  retirerPopupImage?: boolean;
  retirerIllustration?: boolean;
}

/**
 * Ce qui part au serveur. Un champ vidé part VIDE (le serveur l'efface) ; les
 * liens d'offre ne partent que pour leur type.
 */
export function versChamps(etat: EtatFormulaire): Record<string, string> {
  return {
    title: etat.title.trim(),
    content: etat.content.trim(),
    link: etat.link.trim(),
    isActive: String(etat.isActive),
    offerType: etat.offerType,
    promoCodeId: etat.offerType === "PROMO_CODE" ? etat.promoCodeId : "",
    deliveryOfferId: etat.offerType === "DELIVERY_OFFER" ? etat.deliveryOfferId : "",
    placements: etat.placements.join(","),
    buttonLabel: etat.buttonLabel.trim(),
    startsAt: depuisSaisieDate(etat.startsAt),
    endsAt: depuisSaisieDate(etat.endsAt),
    // Une offre de livraison garde sa propre cible : la nouveauté n'en ajoute pas.
    audiences: etat.offerType === "DELIVERY_OFFER" ? "" : etat.audiences.join(","),
    backgroundColor: etat.backgroundColor,
    textColor: etat.textColor,
  };
}

export function versFormData(etat: EtatFormulaire, fichiers: FichiersFormulaire = {}): FormData {
  const formData = new FormData();
  for (const [cle, valeur] of Object.entries(versChamps(etat))) formData.append(cle, valeur);
  if (fichiers.image) formData.append("image", fichiers.image);
  if (fichiers.popupImage) formData.append("popupImage", fichiers.popupImage);
  if (fichiers.illustration) formData.append("illustration", fichiers.illustration);
  if (fichiers.retirerPopupImage && !fichiers.popupImage) formData.append("removePopupImage", "true");
  if (fichiers.retirerIllustration && !fichiers.illustration) formData.append("removeIllustration", "true");
  return formData;
}

const DATE_COURTE = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** « 29/11 à 23:59 ». */
export function dateCourte(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return DATE_COURTE.format(d).replace(/,?\s+/, " à ");
}

/** Ce que dit le formulaire de la période, selon l'offre choisie. */
export function periodeDeLOffre(etat: EtatFormulaire, offres: OffresAnnoncables | undefined): string | null {
  if (etat.offerType === "PROMO_CODE") {
    const code = offres?.codes.find((c) => c.id === etat.promoCodeId);
    return code ? `Celle du code : jusqu'au ${dateCourte(code.fin)}` : null;
  }
  if (etat.offerType === "DELIVERY_OFFER") {
    const offre = offres?.livraisons.find((o) => o.id === etat.deliveryOfferId);
    return offre ? `Celle de l'offre : jusqu'au ${dateCourte(offre.fin)}` : null;
  }
  if (etat.offerType === "GAME") {
    return offres?.jeu ? `Celle du jeu « ${offres.jeu.titre} » : jusqu'au ${dateCourte(offres.jeu.fin)}` : "Aucun jeu ouvert en ce moment.";
  }
  if (etat.offerType === "DISH_PROMOTIONS") {
    const n = offres?.plats_en_promotion ?? 0;
    return n > 0 ? `${n} plat${n > 1 ? "s" : ""} en promotion en ce moment.` : "Aucun plat en promotion en ce moment.";
  }
  return null;
}

/** Libellé court de l'offre annoncée, pour la liste. */
export function libelleOffre(item: News): string | null {
  switch (item.offerType) {
    case "PROMO_CODE":
      return item.promoCode ? `Code ${item.promoCode.code}` : "Code promo";
    case "DELIVERY_OFFER":
      return item.deliveryOffer?.name ?? "Offre de livraison";
    case "DISH_PROMOTIONS":
      return "Plats en promotion";
    case "GAME":
      return "Jeu";
    default:
      return null;
  }
}

/** Images dont les emplacements choisis ont besoin et qui manquent encore. */
export function imagesManquantes(placements: Emplacement[], presentes: Record<ChampImage, boolean>): ChampImage[] {
  const manquantes: ChampImage[] = [];
  if (placements.includes("BANNER") && !presentes.image) manquantes.push("image");
  // La fenêtre se contente de la bannière.
  if (placements.includes("OPENING_POPUP") && !presentes.popupImage && !presentes.image) manquantes.push("popupImage");
  return manquantes;
}
