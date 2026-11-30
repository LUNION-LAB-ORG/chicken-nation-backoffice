"use client";

/**
 * BLOC « AFFICHAGE SUR L'APPLI ET LE SITE » (30/11), posé dans la fiche d'un
 * code promo et d'une offre de livraison.
 *
 * Avant, la remise se créait ici et son affichage dans Marketing, Nouveautés,
 * en la resélectionnant. Maintenant : on active la coche, les textes sont déjà
 * écrits d'après la remise, et le bouton de la fiche enregistre les deux.
 * Derrière, c'est la même nouveauté qu'avant : elle reste visible et
 * modifiable dans Nouveautés, avec les mêmes champs (`ChampsAffichage`).
 */
import React, { useState } from "react";
import { ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { resumeAffichage } from "../../../../features/news/utils/affichage-offre";
import ApercuAppli from "./ApercuAppli";
import {
  AIDE,
  ChampBouton,
  ChampsCible,
  ChampsCouleurs,
  ChampsDates,
  ChampsEmplacements,
  ChampsImages,
  ChampsTexte,
  LIBELLE,
} from "./ChampsAffichage";
import type { AffichageOffre } from "./useAffichageOffre";

/** Ce que le téléphone d'aperçu montre de l'offre : sa pastille, son code, sa fin. */
export interface OffreApercu {
  pastille: string;
  code: string | null;
  fin: string | null;
}

const TEXTES = {
  PROMO_CODE: {
    coupe: "Le code n'est montré nulle part : il reste réservé à ceux qui le reçoivent.",
    publie: "Les clients voient le code dans l'appli et sur le site, tant qu'il est actif et dans sa période.",
    attente: "Publié, mais pas montré en ce moment : le code est inactif, épuisé ou hors de sa période.",
    sansDroit: "L'affichage de ce code sur l'appli et le site se règle avec le droit Marketing.",
    exemple: "Ex: −20 % sur votre commande",
  },
  DELIVERY_OFFER: {
    coupe: "L'offre s'applique sans être annoncée : seule la jauge du panier la signale.",
    publie: "Les clients voient l'offre dans l'appli et sur le site, tant qu'elle est active et dans sa période.",
    attente: "Publiée, mais pas montrée en ce moment : l'offre est inactive, épuisée ou hors de sa période.",
    sansDroit: "L'affichage de cette offre sur l'appli et le site se règle avec le droit Marketing.",
    exemple: "Ex: Livraison offerte",
  },
} as const;

interface Props {
  affichage: AffichageOffre;
  /** Pourquoi cette offre ne peut pas s'afficher (offre réservée au call center), ou rien. */
  empeche?: string | null;
}

export function BlocAffichageOffre({ affichage, empeche }: Props) {
  const [plus, setPlus] = useState(false);
  const textes = TEXTES[affichage.type];
  const prefixe = affichage.type === "PROMO_CODE" ? "affichage-code" : "affichage-livraison";

  if (!affichage.disponible) {
    return (
      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Affichage sur l&apos;appli et le site</h3>
        <p className="text-xs text-gray-500">{textes.sansDroit}</p>
      </section>
    );
  }

  const publie = affichage.publie && !empeche;
  // « En attente » ne se dit que d'un affichage enregistré et encore publié.
  const enAttente = publie && resumeAffichage(affichage.existante).etat === "EN_ATTENTE";

  return (
    <section className="space-y-4">
      <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Affichage sur l&apos;appli et le site</h3>

      <div className="flex items-start gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={publie}
          aria-label="Publier sur l'appli et le site"
          disabled={!!empeche || affichage.enChargement}
          onClick={() => affichage.setPublie(!affichage.publie)}
          className={`relative w-11 h-6 shrink-0 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
            publie ? "bg-[#F17922]" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              publie ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
        <span className="min-w-0">
          <span className="block text-sm text-gray-700">Publier sur l&apos;appli et le site</span>
          <span className="block text-xs text-gray-500">{empeche ?? (publie ? textes.publie : textes.coupe)}</span>
        </span>
      </div>

      {affichage.enChargement && (
        <p className="flex items-center gap-2 text-xs text-gray-500">
          <Loader2 size={14} className="animate-spin" />
          Lecture de l&apos;affichage enregistré...
        </p>
      )}

      {publie && !affichage.enChargement && (
        <div className="rounded-xl border border-gray-200 p-4 space-y-4">
          {enAttente && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">{textes.attente}</p>}

          <div>
            <span className={LIBELLE}>Où l&apos;afficher</span>
            <ChampsEmplacements etat={affichage.etat} change={affichage.change} compact />
          </div>

          <ChampsTexte
            etat={affichage.etat}
            change={affichage.change}
            prefixe={prefixe}
            exempleTitre={textes.exemple}
            apresTitre={
              affichage.textesSuivis ? (
                <p className={AIDE}>Écrit d&apos;après la remise : il la suit tant que vous ne le modifiez pas.</p>
              ) : (
                <button
                  type="button"
                  onClick={affichage.reprendreTextes}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-gray-500 underline hover:text-gray-700 cursor-pointer"
                >
                  <RotateCcw size={11} />
                  Reprendre le texte proposé
                </button>
              )
            }
          />

          <ChampsImages etat={affichage.etat} images={affichage.images} utilesSeulement />

          <div className="border-t border-gray-100 pt-3">
            <button
              type="button"
              aria-expanded={plus}
              onClick={() => setPlus((ouvert) => !ouvert)}
              className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-gray-700 cursor-pointer"
            >
              Bouton, couleurs, clients visés et dates de l&apos;annonce
              <ChevronDown size={16} className={`shrink-0 text-gray-400 transition-transform ${plus ? "rotate-180" : ""}`} />
            </button>
            {plus && (
              <div className="mt-4 space-y-4">
                <ChampBouton etat={affichage.etat} change={affichage.change} prefixe={prefixe} />
                <ChampsCouleurs etat={affichage.etat} change={affichage.change} />
                <ChampsCible etat={affichage.etat} change={affichage.change} />
                <ChampsDates etat={affichage.etat} change={affichage.change} prefixe={prefixe} />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** Le téléphone d'aperçu d'une fiche d'offre : montré seulement quand elle est publiée. */
export function ApercuAffichageOffre({ affichage, offre }: { affichage: AffichageOffre; offre: OffreApercu | null }) {
  if (!affichage.disponible || !affichage.publie || affichage.enChargement) return null;
  return <ApercuAppli etat={affichage.etat} apercus={affichage.images.apercus} offre={offre} sansExemple />;
}

/** La fiche s'élargit-elle pour loger l'aperçu à côté des champs ? */
export const avecApercu = (affichage: AffichageOffre, empeche?: string | null): boolean =>
  affichage.disponible && affichage.publie && !empeche && !affichage.enChargement;
