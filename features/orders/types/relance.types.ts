/**
 * Relance des paniers de l'application restés en attente de paiement, et des
 * commandes du site à payer à la livraison que le centre d'appels doit
 * confirmer.
 *
 * Miroir du contrat du serveur (`GET /orders/relances` et ses actions,
 * backend/src/modules/order/controllers/order-relance.controller.ts). L'état
 * d'un groupe (à relancer, pris, paiement en cours) est calculé par le
 * serveur, jamais par l'écran : le front se contente de l'afficher.
 */

import type { CanalCommande } from "../utils/canal-commande";

/**
 * « EN_COURS » (paiement en cours, sans action possible) n'est plus envoyé
 * depuis le 03/12 : un panier est à relancer dès sa création. Gardé pour un
 * serveur plus ancien.
 */
export type EtatRelance = "A_RELANCER" | "PRIS" | "EN_COURS";

export type RaisonIgnorer =
  | "CLIENT_INJOIGNABLE"
  | "NE_VEUT_PLUS"
  | "DEJA_COMMANDE"
  | "DOUBLON"
  | "TEST_INTERNE"
  | "AUTRE";

/** Réglages appliqués par le serveur ; les textes de l'écran s'en déduisent. */
export interface ReglesRelance {
  /** Délai avant le SON, depuis la création du panier (03/12) ; 0 : tout de suite. Réglé dans Paramètres. */
  delai_minutes: number;
  duree_prise_minutes: number;
  rappel_minutes: number;
  /** Constante du serveur ; absente, l'écran reprend la même valeur par défaut. */
  fenetre_heures?: number;
}

export interface CompteursRelance {
  a_relancer: number;
  pris: number;
  pris_par_moi: number;
  en_cours: number;
  ignorees: number;
  sorties?: number;
  /**
   * Groupes à relancer ou pris dont la tête est une commande du site à payer
   * à la livraison, à confirmer. Absent d'un serveur plus ancien.
   */
  a_confirmer?: number;
}

/** Un panier non payé (brouillon) de l'application, ou une commande du site à confirmer. */
export interface BrouillonLigne {
  id: string;
  reference: string;
  created_at: string;
  /** Nom saisi, sinon celui du compte, sinon « Client sans nom » (serveur). */
  client_nom: string;
  telephone: string | null;
  restaurant: { id: string; name: string };
  type: "DELIVERY" | "PICKUP" | "TABLE";
  amount: number;
  paiement_refuse: boolean;
  /**
   * Panier annulé par le client dans l'application, sans avoir payé. Il reste
   * relançable : le reprendre au téléphone le réactive (acceptée, paiement à
   * la caisse). Absent d'un serveur plus ancien : lu comme `false`.
   */
  annulee_par_client: boolean;
  /**
   * Canal du panier (`Order.channel`) : WEB pour un panier du site. Vide pour
   * une commande antérieure au canal, absent d'un serveur plus ancien.
   */
  channel?: CanalCommande | string | null;
  /**
   * Commande du site à payer à la livraison (WEB, OFFLINE), confirmée ou non,
   * annulée par le client ou non. Absent d'un serveur plus ancien : lu comme
   * `false`.
   */
  paiement_a_la_livraison?: boolean;
}

export interface PriseRelance {
  par: { id: string; fullname: string };
  le: string;
  expire_le: string;
  par_moi: boolean;
}

export interface SignauxRelance {
  /** Un paiement a été refusé sur l'un des paniers : l'appel le plus utile. */
  paiement_refuse: boolean;
  /** Paiements réussis qui ne couvrent pas le montant : le client a payé une partie. */
  paiement_partiel?: { recu: number; montant: number } | null;
  /**
   * Commande du même client juste avant le panier : doublon probable, à
   * vérifier avant d'appeler. `payee` : elle est payée (sinon : espèces, ou
   * à payer à la livraison). Absent d'un serveur plus ancien.
   */
  commande_recente: { reference: string; created_at: string; payee?: boolean } | null;
  /**
   * Le client a annulé lui-même : date d'annulation de la tête, ou du panier
   * annulé le plus récent du groupe. Absent d'un serveur plus ancien.
   */
  annulee_par_client: { le: string } | null;
  /**
   * Seulement si la tête est à confirmer : première commande effective, non
   * annulée, du même client, passée APRÈS elle. Doublon probable (panier payé
   * en ligne entre-temps, ou seconde commande déjà confirmée). Absent d'un
   * serveur plus ancien.
   */
  commande_suivante?: { reference: string; created_at: string } | null;
  /**
   * Seulement si la tête est à confirmer : un autre panier du groupe, payable
   * en ligne, vient d'être créé ou d'avoir un paiement lancé. Le client paie
   * peut-être en ligne en ce moment : transmettre la commande à confirmer en
   * ferait deux. `jusqua` : fin du délai, la liste se relit alors. Absent d'un
   * serveur plus ancien.
   */
  paiement_en_ligne_en_cours?: { reference: string; jusqua: string } | null;
  /**
   * Le webhook a apporté une transaction KKiaPay réussie pour un panier du
   * groupe sans confirmer la commande : le client a sans doute payé. La tête
   * d'abord, sinon le premier autre panier qui en a une. Absent d'un serveur
   * plus ancien.
   */
  paiement_signale?: PaiementSignale | null;
}

/** Transaction KKiaPay réussie restée sans confirmation (journal du webhook). */
export interface PaiementSignale {
  /** Panier visé : la tête ou l'un des autres paniers du groupe. */
  order_id: string;
  reference: string;
  transaction_id: string;
  /** Annoncé par le webhook ; seul KKiaPay fait foi, à la confirmation. */
  montant: number | null;
  /** MOBILE_MONEY, CARD, WALLET. */
  moyen: string | null;
  le: string;
  /** Pourquoi le webhook n'a rien confirmé, tel que le journal le dit. */
  motif: string | null;
}

/** Les paniers d'un même client (même compte ou même numéro) : une alerte, un appel. */
export interface GroupeRelance {
  /**
   * Identifiant de la tête : la commande à confirmer s'il y en a une, sinon le
   * panier le plus récent non ignoré.
   */
  cle: string;
  etat: EtatRelance;
  /**
   * Groupe à relancer dont le son n'est pas encore dû (03/12) : instant où il
   * retentira si personne ne s'en occupe. `null` : le son est dû, ou le groupe
   * est pris. Absent d'un serveur plus ancien.
   */
  son_le?: string | null;
  tete: BrouillonLigne;
  autres: BrouillonLigne[];
  alerte_le: string | null;
  prise: PriseRelance | null;
  signaux: SignauxRelance;
  crm: { contact_id: string; statut: string; agent: string | null } | null;
  /**
   * La tête est une commande du site à payer à la livraison, que personne n'a
   * encore confirmée : jamais « Paiement en cours », jamais ignorable, placée
   * en tête des groupes à relancer. Absent d'un serveur plus ancien.
   */
  a_confirmer?: boolean;
}

export interface RelancesReponse {
  /** Horloge du serveur : l'écran s'y recale pour afficher les âges. */
  maintenant: string;
  regles: ReglesRelance;
  /** Prochain son dû, ou prochaine fin de prise. */
  prochaine_echeance: string | null;
  compteurs: CompteursRelance;
  /**
   * Triés par le serveur : pris par moi, à confirmer, à relancer (plus ancien
   * d'abord), pris par d'autres.
   */
  groupes: GroupeRelance[];
}

export interface IgnoreeLigne extends BrouillonLigne {
  ignore_par: { id: string; fullname: string } | null;
  ignore_le: string;
  raison_code: RaisonIgnorer | string;
  raison_libelle: string;
  raison_texte: string | null;
  /** Le panier est-il toujours un brouillon (ni payé, ni annulé, ni repris) ? */
  encore_en_attente: boolean;
  /**
   * Annulée en l'ignorant (depuis le 23/11) : plus rien à rétablir.
   * Absent d'un serveur plus ancien, lu comme « non ».
   */
  annulee?: boolean;
}

export interface IgnoreesReponse {
  items: IgnoreeLigne[];
}

export interface IgnorerRelanceDTO {
  raison_code: RaisonIgnorer;
  raison_texte?: string;
}

/** « Annuler la commande » (commande à confirmer) : mêmes raisons qu'« Ignorer ». */
export type AnnulerRelanceDTO = IgnorerRelanceDTO;

/** « Confirmer le paiement » : la transaction KKiaPay, revérifiée par le serveur. */
export interface ConfirmerPaiementRelanceDTO {
  transaction_id: string;
}

export interface ConfirmerPaiementRelanceReponse {
  ok: true;
  reference: string;
  /** La commande était déjà confirmée (le webhook est passé entre-temps). */
  deja_confirmee: boolean;
  /** Ce paiement arrive sur une commande déjà réglée : à rembourser. */
  en_double: boolean;
}

/** Charge de l'événement `relance:changed` : aucune donnée personnelle. */
export interface RelanceChangeeEvenement {
  motif:
    | "alerte"
    | "creation"
    | "paiement"
    | "sortie"
    | "prise"
    | "liberation"
    | "ignore"
    | "retablissement"
    | "reprise"
    | "annulation";
  ids: string[];
  /** Seulement pour `alerte` : têtes de groupe qui viennent de passer le délai. */
  nouvelles?: string[];
  par?: string;
}
