"use client";

import React from "react";
import { Eye, EyeOff } from "lucide-react";
import type { News } from "../../../../features/news/types/news.types";
import { resumeAffichage } from "../../../../features/news/utils/affichage-offre";

interface Props {
  /** La nouveauté qui affiche l'offre, si elle en a une. */
  nouveaute: News | null | undefined;
  /**
   * Code coché « Publier sur l'appli et le site » avant le 30/11, sans
   * nouveauté : il n'est encore montré nulle part.
   */
  publieSansAffichage?: boolean;
  /** Avec les endroits écrits à la suite (fiche de détail) ; sinon en infobulle (liste). */
  detaille?: boolean;
}

/**
 * Ce qu'une liste dit de l'affichage d'une offre sur l'appli et le site
 * (30/11) : « Affiché », « Affichage en attente », ou rien quand il n'y a
 * rien à dire. Une seule puce, là où l'on regarde déjà l'offre.
 */
export default function PuceAffichage({ nouveaute, publieSansAffichage = false, detaille = false }: Props) {
  const resume = resumeAffichage(nouveaute);
  const endroits = resume.emplacements.join(", ");

  if (resume.etat === "AFFICHE") {
    return (
      <span
        title={endroits ? `Sur l'appli et le site : ${endroits}` : "Sur l'appli et le site"}
        className="inline-flex items-center gap-1 text-[10px] font-medium text-green-700 bg-green-50 border border-green-100 px-1.5 py-0.5 rounded"
      >
        <Eye size={11} />
        {resume.libelle}
        {detaille && endroits ? ` : ${endroits}` : ""}
      </span>
    );
  }

  if (resume.etat === "EN_ATTENTE") {
    return (
      <span
        title="Publié, mais pas montré en ce moment : offre inactive, épuisée ou hors de sa période."
        className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded"
      >
        <EyeOff size={11} />
        {resume.libelle}
      </span>
    );
  }

  if (publieSansAffichage) {
    return (
      <span
        title="Ouvrez « Modifier » puis enregistrez : le code s'affichera sur l'appli et le site."
        className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded"
      >
        <EyeOff size={11} />
        Non affiché
      </span>
    );
  }

  return null;
}
