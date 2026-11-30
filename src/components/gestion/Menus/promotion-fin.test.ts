import { describe, expect, test } from "bun:test";
import { isoVersSaisie, saisieVersIso } from "./promotion-fin";

describe("fin de la promotion d'un plat", () => {
  test("aller et retour sans décalage", () => {
    const iso = "2026-12-06T23:59:00.000Z";
    expect(saisieVersIso(isoVersSaisie(iso))).toBe(iso);
  });

  test("vide ou illisible : sans fin", () => {
    expect(isoVersSaisie(null)).toBe("");
    expect(isoVersSaisie("pas une date")).toBe("");
    expect(saisieVersIso("")).toBeNull();
    expect(saisieVersIso("pas une date")).toBeNull();
  });
});
