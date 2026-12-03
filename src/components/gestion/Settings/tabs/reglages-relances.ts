/**
 * PARAMÈTRES > VENTE > RELANCES : règles de l'écran, sans affichage (testées
 * par `bun test`).
 *
 * Demande du client (03/12) : un panier non payé s'affiche dans « À relancer »
 * avec ses actions dès sa création ; le son, lui, ne retentit qu'après un
 * délai, si personne ne s'en est occupé. Ce délai se règle ici.
 *
 * Un seul réglage, `commandes.relance_delai_minutes`, lu par le serveur
 * (`backend/src/modules/order/relance/relance.rules.ts`, `BORNES`) : de 0 à
 * 30 minutes, à la demi-minute, 1,5 par défaut. Hors de ces bornes, le serveur
 * reprend son défaut : l'écran ne propose donc que des valeurs qu'il accepte.
 */
import { delaiLisible } from "../../../../../features/orders/utils/relance";

export const CLE_DELAI_SON = "commandes.relance_delai_minutes";

/** Défaut et bornes du serveur. */
export const DELAI_SON_PAR_DEFAUT = 1.5;
export const DELAI_SON_MAX = 30;
const PAS = 0.5;

/** Délais proposés, en minutes. 0 : le son part dès la création du panier. */
export const CHOIX_DELAI_SON = [0, 0.5, 1, 1.5, 2, 3, 5, 10];

export const LIBELLE_REGLAGE_DELAI_SON = "Relances : délai avant le son, en minutes (0 = tout de suite)";

/**
 * Délai en vigueur d'après la valeur enregistrée : comme le serveur, une
 * valeur absente, illisible, hors bornes ou hors du pas donne le défaut.
 */
export function delaiSonLu(valeur: string | null | undefined): number {
  if (valeur === null || valeur === undefined || String(valeur).trim() === "") return DELAI_SON_PAR_DEFAUT;
  const n = Number(String(valeur).trim().replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > DELAI_SON_MAX || !Number.isInteger(n / PAS)) return DELAI_SON_PAR_DEFAUT;
  return n;
}

/** « Tout de suite », « 30 s », « 1 min 30 », « 5 min ». */
export function libelleDelaiSon(minutes: number): string {
  return minutes <= 0 ? "Tout de suite" : delaiLisible(minutes);
}

/** Les délais proposés, plus celui en vigueur s'il n'en fait pas partie (réglé autrement). */
export function choixDelaiSon(enVigueur: number): number[] {
  return CHOIX_DELAI_SON.includes(enVigueur) ? CHOIX_DELAI_SON : [...CHOIX_DELAI_SON, enVigueur].sort((a, b) => a - b);
}

/** Ce que le réglage choisi change, en une phrase. */
export function effetDelaiSon(minutes: number): string {
  return minutes <= 0
    ? "Le son retentit dès qu'un panier non payé est créé."
    : `Le son retentit ${delaiLisible(minutes)} après la création du panier, si personne ne s'en est occupé.`;
}

/** Ce qui s'écrit en base : « 1.5 », « 0 ». */
export const valeurAEnregistrer = (minutes: number): string => String(minutes);
