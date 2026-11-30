import { describe, expect, test } from "bun:test";
import type { News, OffresAnnoncables } from "../types/news.types";
import {
  ETAT_VIDE,
  depuisSaisieDate,
  erreurFormulaire,
  etatDepuis,
  imagesManquantes,
  libelleOffre,
  periodeDeLOffre,
  versChamps,
  versSaisieDate,
} from "./mise-en-avant";

const etat = (surcharge: Partial<typeof ETAT_VIDE> = {}) => ({ ...ETAT_VIDE, title: "WEEK-END NATION", ...surcharge });

const ancienne: News = {
  id: "nouveaute-1",
  title: "Nouveau menu",
  content: null,
  imageUrl: "chicken-nation/news/a.jpg",
  link: null,
  isActive: true,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
};

const offres: OffresAnnoncables = {
  codes: [{ id: "code-1", code: "NATION20", description: null, actif: true, pastille: "−20 %", debut: "2026-11-20T00:00:00.000Z", fin: "2026-11-29T23:59:00.000Z" }],
  livraisons: [{ id: "offre-1", nom: "Livraison week-end", actif: true, visible_clients: true, pastille: "Livraison offerte", debut: "2026-11-20T00:00:00.000Z", fin: "2026-11-29T23:59:00.000Z" }],
  jeu: null,
  plats_en_promotion: 2,
};

describe("etatDepuis", () => {
  test("nouveauté d'avant le 30/11 : une bannière sans offre", () => {
    expect(etatDepuis(ancienne)).toEqual({ ...ETAT_VIDE, title: "Nouveau menu" });
  });

  test("création : état vide, bannière cochée", () => {
    expect(etatDepuis(null).placements).toEqual(["BANNER"]);
  });

  test("reprend l'offre, les emplacements et les dates", () => {
    const repris = etatDepuis({
      ...ancienne,
      offerType: "PROMO_CODE",
      promoCodeId: "code-1",
      placements: ["OFFERS_BLOCK", "COUNTDOWN_BAR"],
      endsAt: "2026-11-29T20:00:00.000Z",
      audiences: ["ETUDIANT"],
      backgroundColor: "#F17922",
    });
    expect(repris.offerType).toBe("PROMO_CODE");
    expect(repris.promoCodeId).toBe("code-1");
    expect(repris.placements).toEqual(["OFFERS_BLOCK", "COUNTDOWN_BAR"]);
    expect(depuisSaisieDate(repris.endsAt)).toBe("2026-11-29T20:00:00.000Z");
    expect(repris.audiences).toEqual(["ETUDIANT"]);
    expect(repris.backgroundColor).toBe("#F17922");
  });
});

describe("dates", () => {
  test("aller et retour sans décalage", () => {
    const iso = "2026-11-29T23:59:00.000Z";
    expect(depuisSaisieDate(versSaisieDate(iso))).toBe(iso);
  });

  test("vide ou illisible : vide", () => {
    expect(versSaisieDate(null)).toBe("");
    expect(versSaisieDate("pas une date")).toBe("");
    expect(depuisSaisieDate("")).toBe("");
  });
});

describe("erreurFormulaire", () => {
  test("annonce libre en bannière : rien à redire", () => {
    expect(erreurFormulaire(etat())).toBeNull();
  });

  test("titre requis", () => {
    expect(erreurFormulaire(etat({ title: "  " }))).toBe("Le titre est requis.");
  });

  test("code promo ou offre de livraison : il faut la désigner", () => {
    expect(erreurFormulaire(etat({ offerType: "PROMO_CODE" }))).toBe("Choisissez le code promo à annoncer.");
    expect(erreurFormulaire(etat({ offerType: "DELIVERY_OFFER" }))).toBe("Choisissez l'offre de livraison à annoncer.");
    expect(erreurFormulaire(etat({ offerType: "PROMO_CODE", promoCodeId: "code-1" }))).toBeNull();
  });

  test("au moins un endroit", () => {
    expect(erreurFormulaire(etat({ placements: [] }))).toBe("Choisissez au moins un endroit où l'afficher.");
  });

  test("le bandeau demande une date de fin", () => {
    expect(erreurFormulaire(etat({ placements: ["COUNTDOWN_BAR"] }))).toContain("date de fin");
    expect(erreurFormulaire(etat({ placements: ["COUNTDOWN_BAR"], endsAt: "2026-12-01T10:00" }))).toBeNull();
    expect(erreurFormulaire(etat({ placements: ["COUNTDOWN_BAR"], offerType: "PROMO_CODE", promoCodeId: "code-1" }))).toBeNull();
    // Les plats en promotion n'ont pas de date : il faut celle de l'annonce.
    expect(erreurFormulaire(etat({ placements: ["COUNTDOWN_BAR"], offerType: "DISH_PROMOTIONS" }))).toContain("date de fin");
  });

  test("la pastille demande une offre qui désigne des plats", () => {
    expect(erreurFormulaire(etat({ placements: ["DISH_BADGE"] }))).toContain("pastille");
    expect(erreurFormulaire(etat({ placements: ["DISH_BADGE"], offerType: "GAME" }))).toContain("pastille");
    expect(erreurFormulaire(etat({ placements: ["DISH_BADGE"], offerType: "DISH_PROMOTIONS" }))).toBeNull();
  });

  test("fin après le début, couleur en #RRGGBB", () => {
    expect(erreurFormulaire(etat({ startsAt: "2026-12-02T10:00", endsAt: "2026-12-01T10:00" }))).toBe("La fin doit être après le début.");
    expect(erreurFormulaire(etat({ backgroundColor: "orange" }))).toBe("Une couleur s'écrit « #RRGGBB ».");
    expect(erreurFormulaire(etat({ backgroundColor: "#F17922" }))).toBeNull();
  });
});

describe("versChamps", () => {
  test("un champ vidé part vide, pour que le serveur l'efface", () => {
    const champs = versChamps(etat());
    expect(champs.buttonLabel).toBe("");
    expect(champs.endsAt).toBe("");
    expect(champs.backgroundColor).toBe("");
    expect(champs.placements).toBe("BANNER");
  });

  test("seul le lien du type d'offre choisi part", () => {
    const ids = { promoCodeId: "code-1", deliveryOfferId: "offre-1" };
    expect(versChamps(etat({ ...ids, offerType: "PROMO_CODE" }))).toMatchObject({ promoCodeId: "code-1", deliveryOfferId: "" });
    expect(versChamps(etat({ ...ids, offerType: "DELIVERY_OFFER" }))).toMatchObject({ promoCodeId: "", deliveryOfferId: "offre-1" });
    expect(versChamps(etat({ ...ids, offerType: "NONE" }))).toMatchObject({ promoCodeId: "", deliveryOfferId: "" });
  });

  test("une offre de livraison garde sa cible : la nouveauté n'en ajoute pas", () => {
    expect(versChamps(etat({ offerType: "DELIVERY_OFFER", deliveryOfferId: "offre-1", audiences: ["VIP"] })).audiences).toBe("");
    expect(versChamps(etat({ audiences: ["VIP", "VVIP"] })).audiences).toBe("VIP,VVIP");
  });
});

describe("textes", () => {
  test("période reprise de l'offre", () => {
    expect(periodeDeLOffre(etat({ offerType: "PROMO_CODE", promoCodeId: "code-1" }), offres)).toStartWith("Celle du code : jusqu'au ");
    expect(periodeDeLOffre(etat({ offerType: "DELIVERY_OFFER", deliveryOfferId: "offre-1" }), offres)).toStartWith("Celle de l'offre : jusqu'au ");
    expect(periodeDeLOffre(etat({ offerType: "GAME" }), offres)).toBe("Aucun jeu ouvert en ce moment.");
    expect(periodeDeLOffre(etat({ offerType: "DISH_PROMOTIONS" }), offres)).toBe("2 plats en promotion en ce moment.");
    expect(periodeDeLOffre(etat(), offres)).toBeNull();
  });

  test("libellé de l'offre dans la liste", () => {
    expect(libelleOffre(ancienne)).toBeNull();
    expect(
      libelleOffre({
        ...ancienne,
        offerType: "PROMO_CODE",
        promoCode: { id: "code-1", code: "NATION20", is_public: true, is_active: true, start_date: "", expiration_date: "", pastille: "−20 %" },
      }),
    ).toBe("Code NATION20");
    expect(libelleOffre({ ...ancienne, offerType: "DISH_PROMOTIONS" })).toBe("Plats en promotion");
  });
});

describe("imagesManquantes", () => {
  const aucune = { image: false, popupImage: false, illustration: false };
  test("la bannière demande son image", () => {
    expect(imagesManquantes(["BANNER"], aucune)).toEqual(["image"]);
    expect(imagesManquantes(["BANNER"], { ...aucune, image: true })).toEqual([]);
  });

  test("la fenêtre se contente de la bannière", () => {
    expect(imagesManquantes(["OPENING_POPUP"], aucune)).toEqual(["popupImage"]);
    expect(imagesManquantes(["OPENING_POPUP"], { ...aucune, image: true })).toEqual([]);
    expect(imagesManquantes(["OPENING_POPUP"], { ...aucune, popupImage: true })).toEqual([]);
  });

  test("le bandeau, le bloc et les pastilles n'exigent aucune image", () => {
    expect(imagesManquantes(["COUNTDOWN_BAR", "OFFERS_BLOCK", "DISH_BADGE"], aucune)).toEqual([]);
  });
});
