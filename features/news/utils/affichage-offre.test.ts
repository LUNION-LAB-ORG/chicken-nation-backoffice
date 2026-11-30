/**
 * Affichage d'une offre depuis sa fiche (30/11) : textes proposés, nouveauté
 * retrouvée, mot de la liste. Données fictives.
 */
import { describe, expect, test } from "bun:test";
import type { News } from "../types/news.types";
import {
  EMPLACEMENTS_PAR_DEFAUT,
  affichageDe,
  affichagesParOffre,
  etatAffichageInitial,
  francs,
  pastilleCode,
  pastilleLivraison,
  phraseCode,
  phraseLivraison,
  resumeAffichage,
  suitLOffre,
  titreCode,
  titreLivraison,
} from "./affichage-offre";

/** Espaces insécables lues comme des espaces, pour comparer des phrases. */
const lisible = (texte: string) => texte.replace(/ /g, " ");

const nouveaute = (surcharge: Partial<News> = {}): News => ({
  id: "nouveaute-1",
  title: "ESSAI",
  content: null,
  imageUrl: null,
  link: null,
  isActive: true,
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-20T10:00:00.000Z",
  offerType: "PROMO_CODE",
  promoCodeId: "code-1",
  deliveryOfferId: null,
  placements: ["OFFERS_BLOCK"],
  a_l_affiche: true,
  ...surcharge,
});

describe("code promo : textes proposés", () => {
  test("pastille : pourcentage ou montant", () => {
    expect(lisible(pastilleCode({ discount_type: "PERCENTAGE", discount_value: 20 }))).toBe("−20 %");
    expect(lisible(pastilleCode({ discount_type: "PERCENTAGE", discount_value: 12.5 }))).toBe("−12,5 %");
    expect(lisible(pastilleCode({ discount_type: "FIXED_AMOUNT", discount_value: 1500 }))).toBe("−1 500 F");
  });

  test("titre : la remise, puis ce sur quoi elle porte", () => {
    const remise = { discount_type: "PERCENTAGE" as const, discount_value: 20 };
    expect(lisible(titreCode(remise, "all"))).toBe("−20 % sur votre commande");
    expect(lisible(titreCode(remise, "specific"))).toBe("−20 % sur une sélection de plats");
    expect(lisible(titreCode(remise, "categories"))).toBe("−20 % sur une sélection de catégories");
  });

  test("phrase : le code en majuscules, rien tant qu'il est vide", () => {
    expect(phraseCode(" essai10 ")).toBe("Avec le code ESSAI10");
    expect(phraseCode("  ")).toBe("");
  });
});

describe("offre de livraison : textes proposés", () => {
  test("offerte, en pourcentage, en montant", () => {
    expect(pastilleLivraison({ type: "FREE_DELIVERY", value: 0 })).toBe("Livraison offerte");
    expect(pastilleLivraison({ type: "PERCENTAGE", value: 100 })).toBe("Livraison offerte");
    expect(lisible(pastilleLivraison({ type: "PERCENTAGE", value: 50 }))).toBe("Livraison −50 %");
    expect(lisible(pastilleLivraison({ type: "FIXED_AMOUNT", value: 500 }))).toBe("Livraison −500 F");
  });

  test("prix imposé : un prix partout, un seul palier, plusieurs paliers", () => {
    expect(lisible(pastilleLivraison({ type: "FIXED_PRICE", value: 1000 }))).toBe("Livraison à 1 000 F");
    expect(lisible(pastilleLivraison({ type: "FIXED_PRICE", value: 0, price_tiers: [{ max_km: 3, price: 700 }] }))).toBe(
      "Livraison à 700 F",
    );
    expect(
      lisible(
        pastilleLivraison({
          type: "FIXED_PRICE",
          value: 0,
          price_tiers: [
            { max_km: 2, price: 500 },
            { max_km: 5, price: 1000 },
          ],
        }),
      ),
    ).toBe("Livraison dès 500 F");
  });

  test("prix imposé : premier palier à 0, ou rien de saisi", () => {
    expect(pastilleLivraison({ type: "FIXED_PRICE", value: 0, price_tiers: [{ max_km: 2, price: 0 }] })).toBe("Livraison offerte");
    expect(pastilleLivraison({ type: "FIXED_PRICE", value: 0 })).toBe("Offre de livraison");
    // Une ligne de palier laissée vide ne compte pas.
    expect(lisible(pastilleLivraison({ type: "FIXED_PRICE", value: 800, price_tiers: [{ max_km: 0, price: 0 }] }))).toBe(
      "Livraison à 800 F",
    );
  });

  test("titre et phrase : la pastille, puis le minimum de commande", () => {
    expect(titreLivraison({ type: "FREE_DELIVERY", value: 0 })).toBe("Livraison offerte");
    expect(lisible(phraseLivraison({ type: "FREE_DELIVERY", value: 0, min_order_amount: 5000 }))).toBe("Dès 5 000 F de commande");
    expect(phraseLivraison({ type: "FREE_DELIVERY", value: 0, min_order_amount: 0 })).toBe("");
  });

  test("montants : milliers séparés", () => {
    expect(lisible(francs(1250000))).toBe("1 250 000 F");
  });
});

describe("la nouveauté d'une offre", () => {
  test("aucune : l'offre n'a jamais été affichée", () => {
    expect(affichageDe([], "PROMO_CODE", "code-1")).toBeNull();
    expect(affichageDe([nouveaute()], "PROMO_CODE", null)).toBeNull();
    expect(affichageDe([nouveaute()], "PROMO_CODE", "code-2")).toBeNull();
  });

  test("le type compte : un code et une offre de livraison ne se confondent pas", () => {
    const livraison = nouveaute({ id: "n-2", offerType: "DELIVERY_OFFER", promoCodeId: null, deliveryOfferId: "code-1" });
    expect(affichageDe([livraison], "PROMO_CODE", "code-1")).toBeNull();
    expect(affichageDe([livraison], "DELIVERY_OFFER", "code-1")?.id).toBe("n-2");
  });

  test("plusieurs : la publiée d'abord, puis la plus récente", () => {
    const ancienne = nouveaute({ id: "ancienne", createdAt: "2026-11-01T10:00:00.000Z" });
    const recente = nouveaute({ id: "recente", createdAt: "2026-11-25T10:00:00.000Z" });
    const coupee = nouveaute({ id: "coupee", isActive: false, createdAt: "2026-11-28T10:00:00.000Z" });
    expect(affichageDe([ancienne, recente], "PROMO_CODE", "code-1")?.id).toBe("recente");
    expect(affichageDe([ancienne, coupee], "PROMO_CODE", "code-1")?.id).toBe("ancienne");
    expect(affichageDe([coupee], "PROMO_CODE", "code-1")?.id).toBe("coupee");
  });

  test("rangées par offre, pour les listes", () => {
    const parOffre = affichagesParOffre(
      [
        nouveaute({ id: "a", promoCodeId: "code-1" }),
        nouveaute({ id: "b", promoCodeId: "code-2" }),
        nouveaute({ id: "c", offerType: "NONE", promoCodeId: null }),
      ],
      "PROMO_CODE",
    );
    expect([...parOffre.keys()]).toEqual(["code-1", "code-2"]);
    expect(parOffre.get("code-2")?.id).toBe("b");
  });
});

describe("état de départ du bloc", () => {
  test("jamais affichée : textes proposés, bloc « Offres du moment »", () => {
    const etat = etatAffichageInitial(null, "DELIVERY_OFFER", { titre: "Livraison offerte", phrase: "Dès 5 000 F de commande" });
    expect(etat.offerType).toBe("DELIVERY_OFFER");
    expect(etat.placements).toEqual(EMPLACEMENTS_PAR_DEFAUT);
    expect(etat.title).toBe("Livraison offerte");
    expect(etat.content).toBe("Dès 5 000 F de commande");
    expect(etat.isActive).toBe(true);
  });

  test("déjà affichée : ce qui est enregistré", () => {
    const etat = etatAffichageInitial(
      nouveaute({ title: "WEEK-END", placements: ["BANNER", "OPENING_POPUP"] }),
      "PROMO_CODE",
      { titre: "autre", phrase: "autre" },
    );
    expect(etat.title).toBe("WEEK-END");
    expect(etat.placements).toEqual(["BANNER", "OPENING_POPUP"]);
  });

  test("texte jamais retouché : il suit encore la remise", () => {
    expect(suitLOffre("Livraison offerte", "Livraison offerte")).toBe(true);
    expect(suitLOffre("", "Livraison offerte")).toBe(true);
    expect(suitLOffre(null, "Livraison offerte")).toBe(true);
    expect(suitLOffre("WEEK-END NATION", "Livraison offerte")).toBe(false);
  });
});

describe("ce que disent les listes", () => {
  test("pas de nouveauté, ou coupée : rien à dire", () => {
    expect(resumeAffichage(null).etat).toBe("NON_AFFICHE");
    expect(resumeAffichage(nouveaute({ isActive: false })).libelle).toBeNull();
  });

  test("à l'affiche : « Affiché », avec ses endroits en clair", () => {
    const resume = resumeAffichage(nouveaute({ placements: ["OFFERS_BLOCK", "DISH_BADGE"] }));
    expect(resume.etat).toBe("AFFICHE");
    expect(resume.libelle).toBe("Affiché");
    expect(resume.emplacements).toEqual(["Bloc « Offres du moment »", "Pastille sur les plats"]);
  });

  test("publiée mais pas montrée : en attente", () => {
    const resume = resumeAffichage(nouveaute({ a_l_affiche: false }));
    expect(resume.etat).toBe("EN_ATTENTE");
    expect(resume.libelle).toBe("Affichage en attente");
  });
});
