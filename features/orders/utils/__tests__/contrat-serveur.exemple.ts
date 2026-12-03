import type { BrouillonLigne, RelancesReponse } from "../../types/relance.types";

/**
 * RÉPONSE RÉELLE DU SERVEUR à `GET /orders/relances` (paiement à la livraison
 * sur le site, 19/10/2026), sérialisée comme en HTTP.
 *
 * Copie EXACTE de `REPONSE_RELANCES` dans
 * backend/src/modules/order/contrat-paiement-livraison.spec.ts, où le vrai
 * service la produit. Les deux copies changent ensemble.
 *
 * Fichier typé (et non `@ts-nocheck` comme les tests bun) : `tsc` vérifie que
 * les types de l'écran (`relance.types.ts`) acceptent ce que le serveur
 * envoie, sans champ en trop ni en moins. Lu par `contrat-serveur.test.ts`.
 *
 * Quatre clients : Yao (commande à confirmer de 4 h, puis une commande
 * confirmée : doublon possible), Awa (panier de l'application de 2 min, puis
 * commande à confirmer : elle devient la tête, et le panier peut-être en
 * train d'être payé est signalé), Blé (panier de l'application seul), Koffi
 * (panier de l'application créé il y a 30 s, 03/12 : déjà à relancer avec ses
 * actions, seul son son attend la fin du délai, `son_le`).
 */

const ligne = (
  id: string,
  reference: string,
  created_at: string,
  client_nom: string,
  telephone: string,
  amount: number,
  channel: string,
  paiement_a_la_livraison: boolean,
): BrouillonLigne => ({
  id,
  reference,
  created_at,
  client_nom,
  telephone,
  restaurant: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Riviera" },
  type: "DELIVERY",
  amount,
  paiement_refuse: false,
  annulee_par_client: false,
  channel,
  paiement_a_la_livraison,
});

const SIGNAUX_VIDES = {
  paiement_refuse: false,
  paiement_partiel: null,
  commande_recente: null,
  annulee_par_client: null,
  commande_suivante: null,
  paiement_en_ligne_en_cours: null,
  // Paiement KKiaPay signalé par le webhook sans confirmation (14/11).
  paiement_signale: null,
};

export const REPONSE_RELANCES = {
  maintenant: "2026-10-19T12:00:00.000Z",
  regles: { delai_minutes: 1.5, fenetre_heures: 3, duree_prise_minutes: 10, rappel_minutes: 5 },
  prochaine_echeance: "2026-10-19T12:00:30.000Z",
  compteurs: { a_relancer: 4, pris: 0, pris_par_moi: 0, en_cours: 0, ignorees: 0, a_confirmer: 2 },
  groupes: [
    {
      cle: "a0000000-0000-4000-8000-000000000003",
      etat: "A_RELANCER",
      son_le: null,
      a_confirmer: true,
      tete: ligne(
        "a0000000-0000-4000-8000-000000000003",
        "ORD-261019-00003",
        "2026-10-19T08:00:00.000Z",
        "Yao Kouassi",
        "0700000002",
        9100,
        "WEB",
        true,
      ),
      autres: [],
      alerte_le: null,
      prise: null,
      signaux: {
        ...SIGNAUX_VIDES,
        commande_suivante: { reference: "ORD-261019-00004", created_at: "2026-10-19T11:30:00.000Z" },
      },
      crm: null,
    },
    {
      cle: "a0000000-0000-4000-8000-000000000002",
      etat: "A_RELANCER",
      son_le: null,
      a_confirmer: true,
      tete: ligne(
        "a0000000-0000-4000-8000-000000000002",
        "ORD-261019-00002",
        "2026-10-19T11:59:30.000Z",
        "Awa Koné",
        "0700000001",
        7600,
        "WEB",
        true,
      ),
      autres: [
        ligne(
          "a0000000-0000-4000-8000-000000000001",
          "ORD-261019-00001",
          "2026-10-19T11:59:00.000Z",
          "Awa Koné",
          "0700000001",
          5050,
          "APP",
          false,
        ),
      ],
      alerte_le: null,
      prise: null,
      signaux: {
        ...SIGNAUX_VIDES,
        paiement_en_ligne_en_cours: { reference: "ORD-261019-00001", jusqua: "2026-10-19T12:00:30.000Z" },
      },
      crm: null,
    },
    {
      cle: "a0000000-0000-4000-8000-000000000005",
      etat: "A_RELANCER",
      son_le: null,
      a_confirmer: false,
      tete: ligne(
        "a0000000-0000-4000-8000-000000000005",
        "ORD-261019-00005",
        "2026-10-19T11:52:00.000Z",
        "Blé Gnahoré",
        "0700000003",
        3500,
        "APP",
        false,
      ),
      autres: [],
      alerte_le: null,
      prise: null,
      signaux: SIGNAUX_VIDES,
      crm: null,
    },
    {
      cle: "a0000000-0000-4000-8000-000000000006",
      etat: "A_RELANCER",
      // Créé il y a 30 s : le son retentira 1 min 30 après sa création si personne ne s'en occupe.
      son_le: "2026-10-19T12:01:00.000Z",
      a_confirmer: false,
      tete: ligne(
        "a0000000-0000-4000-8000-000000000006",
        "ORD-261019-00006",
        "2026-10-19T11:59:30.000Z",
        "Koffi Yapo",
        "0700000004",
        4200,
        "APP",
        false,
      ),
      autres: [],
      alerte_le: null,
      prise: null,
      signaux: SIGNAUX_VIDES,
      crm: null,
    },
  ],
} satisfies RelancesReponse;
