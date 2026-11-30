/** Offre annoncée par une nouveauté (« À la une », 30/11). */
export type TypeOffre = "NONE" | "PROMO_CODE" | "DELIVERY_OFFER" | "DISH_PROMOTIONS" | "GAME";

/** Où la nouveauté s'affiche, dans l'appli et sur le site. */
export type Emplacement = "BANNER" | "OFFERS_BLOCK" | "COUNTDOWN_BAR" | "OPENING_POPUP" | "DISH_BADGE";

/** Clients visés, même règle que les menus. */
export type Audience = "ETUDIANT" | "STANDARD" | "VIP" | "VVIP";

export interface News {
  id: string;
  title: string;
  content: string | null;
  imageUrl: string | null;
  link: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;

  // « À la une » (30/11). Absents d'un serveur plus ancien.
  offerType?: TypeOffre;
  promoCodeId?: string | null;
  deliveryOfferId?: string | null;
  placements?: Emplacement[];
  buttonLabel?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  audiences?: Audience[];
  backgroundColor?: string | null;
  textColor?: string | null;
  /** Illustration de la page de l'offre et du bloc « Offres du moment ». */
  illustrationUrl?: string | null;
  /** Photo de la fenêtre d'annonce. */
  popupImageUrl?: string | null;
  promoCode?: {
    id: string;
    code: string;
    is_public: boolean;
    is_active: boolean;
    start_date: string;
    expiration_date: string;
    pastille: string;
  } | null;
  deliveryOffer?: {
    id: string;
    name: string;
    is_active: boolean;
    start_date: string;
    expiration_date: string;
    pastille: string;
  } | null;
  /** La nouveauté est montrée en ce moment à ses bénéficiaires. */
  a_l_affiche?: boolean;
  /** Fin de ce qu'elle annonce (compte à rebours), ou null sans date. */
  fin?: string | null;
  /** Texte court de l'offre : « −20 % », « Livraison offerte ». */
  pastille?: string | null;
}

/** Offres qu'une nouveauté peut annoncer (`GET /marketing/admin/news/offres`). */
export interface OffresAnnoncables {
  codes: { id: string; code: string; description: string | null; actif: boolean; pastille: string; debut: string; fin: string }[];
  livraisons: { id: string; nom: string; actif: boolean; visible_clients: boolean; pastille: string; debut: string; fin: string }[];
  jeu: { id: string; titre: string; fin: string } | null;
  plats_en_promotion: number;
}

export interface NewsListResponse {
  data: News[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface NewsStats {
  total: number;
  active: number;
  inactive: number;
}

export interface CreateNewsPayload {
  title: string;
  content?: string;
  link?: string;
  isActive?: boolean;
}

export interface UpdateNewsPayload extends Partial<CreateNewsPayload> {}

export interface NewsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}
