/**
 * Plats reçus du serveur (30/11) : un plat qui n'a jamais eu de promotion
 * arrive avec un prix de promotion vide. Il doit rester dans la liste des
 * plats et dans les sélecteurs (codes promo, offres de livraison).
 * Données fictives.
 */
import { describe, expect, test } from "bun:test";
import { validateApiMenuData } from "../menuSchemas";

const plat = (surcharge: Record<string, unknown> = {}) => ({
  id: "plat-1",
  name: "Plat d'essai",
  price: 3500,
  is_promotion: false,
  ...surcharge,
});

describe("plat reçu du serveur : prix de promotion", () => {
  test("vide : le plat est accepté", () => {
    const lu = validateApiMenuData(plat({ promotion_price: null }));
    expect(lu.id).toBe("plat-1");
    expect(lu.promotion_price).toBeNull();
  });

  test("absent : le plat est accepté", () => {
    expect(validateApiMenuData(plat()).promotion_price).toBeUndefined();
  });

  test("chiffré : le prix est gardé", () => {
    expect(validateApiMenuData(plat({ is_promotion: true, promotion_price: 2500 })).promotion_price).toBe(2500);
  });

  test("un texte à la place du prix reste refusé", () => {
    expect(() => validateApiMenuData(plat({ promotion_price: "2500" }))).toThrow();
  });
});
