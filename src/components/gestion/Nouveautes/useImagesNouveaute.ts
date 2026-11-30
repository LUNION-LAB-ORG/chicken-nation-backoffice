"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { News } from "../../../../features/news/types/news.types";
import { ChampImage, EtatFormulaire, versFormData } from "../../../../features/news/utils/mise-en-avant";
import { formatImageUrl } from "@/utils/imageHelpers";

type Fichiers = Record<ChampImage, File | null>;
export type Apercus = Record<ChampImage, string | null>;
type Retirees = Record<ChampImage, boolean>;

const AUCUN_FICHIER: Fichiers = { image: null, popupImage: null, illustration: null };
const RIEN_RETIRE: Retirees = { image: false, popupImage: false, illustration: false };

export interface ImagesNouveaute {
  /** Ce que montre le formulaire : l'image choisie, sinon celle déjà enregistrée. */
  apercus: Apercus;
  /** À poser en `ref` sur le champ de fichier caché de cette image. */
  attacher: (champ: ChampImage) => (element: HTMLInputElement | null) => void;
  /** Ouvre le choix d'un fichier pour cette image. */
  ouvrir: (champ: ChampImage) => void;
  choisir: (champ: ChampImage, e: React.ChangeEvent<HTMLInputElement>) => void;
  retirer: (champ: ChampImage) => void;
  /** Ce qui part au serveur : les champs, les fichiers choisis, les images retirées. */
  versFormData: (etat: EtatFormulaire, enModification: boolean) => FormData;
}

/**
 * Les trois images d'une nouveauté (bannière, photo de la fenêtre,
 * illustration) : choix, aperçu, retrait. Partagé par le formulaire des
 * Nouveautés et par le bloc d'affichage des fiches d'offre (30/11).
 *
 * `cle` : tout ce qui doit remettre le formulaire à zéro (ouverture de la
 * fenêtre, autre nouveauté).
 */
export function useImagesNouveaute(item: News | null | undefined, cle?: unknown): ImagesNouveaute {
  const [fichiers, setFichiers] = useState<Fichiers>({ ...AUCUN_FICHIER });
  const [apercus, setApercus] = useState<Apercus>({ image: null, popupImage: null, illustration: null });
  const [retirees, setRetirees] = useState<Retirees>({ ...RIEN_RETIRE });
  const entrees = useRef<Record<ChampImage, HTMLInputElement | null>>({ image: null, popupImage: null, illustration: null });

  // Remis à zéro sur ce qui est ENREGISTRÉ (identifiant, images), pas sur
  // l'objet : une relecture de la liste en arrière-plan ne doit pas faire
  // perdre l'image que l'on vient de choisir.
  const id = item?.id ?? null;
  const banniere = item?.imageUrl ?? null;
  const fenetre = item?.popupImageUrl ?? null;
  const illustration = item?.illustrationUrl ?? null;
  useEffect(() => {
    setFichiers({ ...AUCUN_FICHIER });
    setRetirees({ ...RIEN_RETIRE });
    setApercus({
      image: banniere ? formatImageUrl(banniere) : null,
      popupImage: fenetre ? formatImageUrl(fenetre) : null,
      illustration: illustration ? formatImageUrl(illustration) : null,
    });
  }, [id, banniere, fenetre, illustration, cle]);

  const choisir = useCallback((champ: ChampImage, e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    setFichiers((f) => ({ ...f, [champ]: fichier }));
    setRetirees((r) => ({ ...r, [champ]: false }));
    const lecteur = new FileReader();
    lecteur.onload = () => setApercus((a) => ({ ...a, [champ]: lecteur.result as string }));
    lecteur.readAsDataURL(fichier);
  }, []);

  const retirer = useCallback((champ: ChampImage) => {
    setFichiers((f) => ({ ...f, [champ]: null }));
    setApercus((a) => ({ ...a, [champ]: null }));
    setRetirees((r) => ({ ...r, [champ]: true }));
    const entree = entrees.current[champ];
    if (entree) entree.value = "";
  }, []);

  const attacher = useCallback(
    (champ: ChampImage) => (element: HTMLInputElement | null) => {
      entrees.current[champ] = element;
    },
    [],
  );

  const ouvrir = useCallback((champ: ChampImage) => entrees.current[champ]?.click(), []);

  const versDonnees = useCallback(
    (etat: EtatFormulaire, enModification: boolean): FormData => {
      const formData = versFormData(etat, {
        image: fichiers.image,
        popupImage: fichiers.popupImage,
        illustration: fichiers.illustration,
        retirerPopupImage: enModification && retirees.popupImage,
        retirerIllustration: enModification && retirees.illustration,
      });
      if (enModification && retirees.image && !fichiers.image) formData.append("removeImage", "true");
      return formData;
    },
    [fichiers, retirees],
  );

  return { apercus, attacher, ouvrir, choisir, retirer, versFormData: versDonnees };
}
