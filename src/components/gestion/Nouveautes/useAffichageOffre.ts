"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as newsApi from "../../../../features/news/apis/news.api";
import { useRafraichirNouveautes, useToutesLesNouveautesQuery } from "../../../../features/news/queries/news.query";
import type { News } from "../../../../features/news/types/news.types";
import { TypeOffreFiche, affichageDe, etatAffichageInitial, suitLOffre } from "../../../../features/news/utils/affichage-offre";
import { ETAT_VIDE, EtatFormulaire, erreurFormulaire } from "../../../../features/news/utils/mise-en-avant";
import { useAuthStore } from "../../../../features/users/hook/authStore";
import { Action, Modules } from "../../../../features/users/types/auth.type";
import { Changer, manquantesDe } from "./ChampsAffichage";
import { ImagesNouveaute, useImagesNouveaute } from "./useImagesNouveaute";

interface Options {
  type: TypeOffreFiche;
  /** L'offre en modification ; `null` pendant une création. */
  offreId: string | null;
  /**
   * Code promo : sa coche « Publier sur l'appli et le site » déjà enregistrée.
   * Offre de livraison : rien, c'est sa nouveauté qui le dit.
   */
  publieAuDepart?: boolean;
  /** Textes que la remise propose, recalculés à chaque frappe dans la fiche. */
  textes: { titre: string; phrase: string };
}

export interface AffichageOffre {
  type: TypeOffreFiche;
  /** Le droit Marketing permet de régler l'affichage depuis cette fiche. */
  disponible: boolean;
  enChargement: boolean;
  publie: boolean;
  setPublie: (publie: boolean) => void;
  etat: EtatFormulaire;
  change: Changer;
  images: ImagesNouveaute;
  /** La nouveauté déjà enregistrée pour cette offre. */
  existante: News | null;
  /** Le titre et la phrase suivent encore la remise. */
  textesSuivis: boolean;
  reprendreTextes: () => void;
  /** Ce qui empêche d'enregistrer l'affichage, ou null. À lire AVANT d'enregistrer l'offre. */
  erreur: () => string | null;
  /**
   * À appeler une fois l'offre enregistrée, avec son identifiant. `publier`
   * impose la coche (une offre devenue « Call center » retire son affichage).
   */
  enregistrer: (offreId: string, publier?: boolean) => Promise<void>;
}

/**
 * L'AFFICHAGE D'UNE OFFRE, RÉGLÉ DEPUIS SA FICHE (30/11).
 *
 * La fiche d'un code promo ou d'une offre de livraison tient ici l'état de sa
 * nouveauté : publiée ou non, où, avec quels textes et quelles images. Tant
 * que personne ne retouche le titre, il suit la remise saisie à côté.
 *
 * L'enregistrement se fait en deux temps, dans cet ordre : l'offre d'abord
 * (le serveur refuse d'annoncer un code qui n'est pas « à publier »), puis
 * `enregistrer(id)`. Pour retirer l'affichage, la nouveauté est seulement
 * désactivée : ses images et ses textes attendent une prochaine fois.
 */
export function useAffichageOffre({ type, offreId, publieAuDepart, textes }: Options): AffichageOffre {
  const peutLire = useAuthStore((s) => s.can(Modules.MARKETING, Action.READ));
  const peutCreer = useAuthStore((s) => s.can(Modules.MARKETING, Action.CREATE));
  const peutModifier = useAuthStore((s) => s.can(Modules.MARKETING, Action.UPDATE));
  const disponible = peutLire && peutCreer && peutModifier;

  const { data: toutes, isLoading } = useToutesLesNouveautesQuery(disponible);
  const rafraichir = useRafraichirNouveautes();
  const existante = useMemo(() => affichageDe(toutes, type, offreId), [toutes, type, offreId]);

  /**
   * Ce qui est saisi, et si le titre et la phrase suivent encore la remise.
   * Un seul état : les deux se décident ensemble (sinon le texte proposé
   * recouvrait, à l'ouverture, un titre déjà enregistré).
   */
  const [saisie, setSaisie] = useState<{ etat: EtatFormulaire; titreSuivi: boolean; phraseSuivie: boolean }>({
    etat: { ...ETAT_VIDE, offerType: type },
    titreSuivi: true,
    phraseSuivie: true,
  });
  const [publie, setPublie] = useState(false);
  const images = useImagesNouveaute(existante);

  // État de départ, une seule fois, quand la liste des nouveautés est lue.
  const pret = useRef(false);
  const enChargement = disponible && isLoading;
  useEffect(() => {
    if (pret.current || !disponible || enChargement) return;
    pret.current = true;
    setSaisie({
      etat: etatAffichageInitial(existante, type, textes),
      titreSuivi: !existante || suitLOffre(existante.title, textes.titre),
      phraseSuivie: !existante || suitLOffre(existante.content, textes.phrase),
    });
    setPublie(existante ? existante.isActive && (publieAuDepart ?? true) : (publieAuDepart ?? false));
    // Les textes proposés ne relancent pas l'état de départ : `etat` les suit ci-dessous.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disponible, enChargement, existante, type, publieAuDepart]);

  // Tant qu'ils ne sont pas retouchés, le titre et la phrase suivent la remise.
  const etat = useMemo<EtatFormulaire>(
    () => ({
      ...saisie.etat,
      title: saisie.titreSuivi ? textes.titre : saisie.etat.title,
      content: saisie.phraseSuivie ? textes.phrase : saisie.etat.content,
    }),
    [saisie, textes.titre, textes.phrase],
  );

  const change: Changer = useCallback((cle, valeur) => {
    setSaisie((precedente) => ({
      etat: { ...precedente.etat, [cle]: valeur },
      titreSuivi: cle === "title" ? false : precedente.titreSuivi,
      phraseSuivie: cle === "content" ? false : precedente.phraseSuivie,
    }));
  }, []);

  const reprendreTextes = useCallback(() => {
    setSaisie((precedente) => ({ ...precedente, titreSuivi: true, phraseSuivie: true }));
  }, []);

  /** L'état tel qu'il part : publié, lié à cette offre. */
  const complet = useCallback(
    (id: string): EtatFormulaire => ({
      ...etat,
      isActive: true,
      offerType: type,
      promoCodeId: type === "PROMO_CODE" ? id : "",
      deliveryOfferId: type === "DELIVERY_OFFER" ? id : "",
    }),
    [etat, type],
  );

  const erreur = useCallback((): string | null => {
    if (!disponible || !publie) return null;
    const probleme = erreurFormulaire(complet(offreId ?? "a-venir"));
    if (probleme) return `Affichage : ${probleme}`;
    const manquantes = manquantesDe(etat, images);
    if (manquantes.includes("image")) return "Affichage : la bannière d'accueil demande son image.";
    if (manquantes.includes("popupImage")) return "Affichage : la fenêtre à l'ouverture demande une photo, ou à défaut la bannière.";
    return null;
  }, [disponible, publie, complet, offreId, etat, images]);

  const enregistrer = useCallback(
    async (id: string, publier?: boolean): Promise<void> => {
      if (!disponible) return;
      // La nouveauté de CETTE offre : à la création, il n'y en a pas encore.
      const actuelle = offreId ? existante : null;
      if (publier ?? publie) {
        const formData = images.versFormData(complet(id), !!actuelle);
        if (actuelle) await newsApi.updateNews(actuelle.id, formData);
        else await newsApi.createNews(formData);
      } else if (actuelle?.isActive) {
        await newsApi.toggleNewsActive(actuelle.id);
      }
      await rafraichir();
    },
    [disponible, offreId, existante, publie, images, complet, rafraichir],
  );

  return {
    type,
    disponible,
    enChargement,
    publie,
    setPublie,
    etat,
    change,
    images,
    existante,
    textesSuivis: saisie.titreSuivi && saisie.phraseSuivie,
    reprendreTextes,
    erreur,
    enregistrer,
  };
}
