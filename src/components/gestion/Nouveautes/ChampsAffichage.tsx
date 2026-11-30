"use client";

/**
 * CHAMPS D'UN AFFICHAGE (30/11). Les groupes de champs d'une nouveauté :
 * texte, endroits de l'appli, images, couleurs, cible et dates. Écrits une
 * seule fois et posés à deux endroits : le formulaire des Nouveautés, et le
 * bloc « Affichage sur l'appli et le site » des fiches d'un code promo ou
 * d'une offre de livraison.
 */
import React from "react";
import { Check, Upload, X } from "lucide-react";
import type { Audience, Emplacement } from "../../../../features/news/types/news.types";
import {
  AUDIENCES,
  EMPLACEMENTS,
  EtatFormulaire,
  IMAGES,
  imagesManquantes,
  offreDatee,
  offreSurDesPlats,
} from "../../../../features/news/utils/mise-en-avant";
import type { ImagesNouveaute } from "./useImagesNouveaute";

export const CHAMP =
  "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500";
export const LIBELLE = "block text-sm font-medium text-gray-700 mb-1.5";
export const AIDE = "text-[11px] text-gray-400 mt-1";

export type Changer = <K extends keyof EtatFormulaire>(cle: K, valeur: EtatFormulaire[K]) => void;

interface Champs {
  etat: EtatFormulaire;
  change: Changer;
  /** Début des identifiants des champs : deux formulaires ne se marchent pas dessus. */
  prefixe?: string;
}

const basculer = <T,>(liste: T[], valeur: T): T[] =>
  liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];

/** Pourquoi un emplacement ne convient pas à l'offre choisie, ou null. */
export function motifReserve(etat: EtatFormulaire, emplacement: Emplacement): string | null {
  if (emplacement === "COUNTDOWN_BAR" && !offreDatee(etat.offerType) && !etat.endsAt) {
    return "Demande une date de fin : une offre datée, ou la fin de l'annonce plus bas.";
  }
  if (emplacement === "DISH_BADGE" && !offreSurDesPlats(etat.offerType)) {
    return "Demande un code promo, une offre de livraison ou les plats en promotion.";
  }
  return null;
}

/** Images dont les endroits choisis ont besoin et qui manquent encore. */
export function manquantesDe(etat: EtatFormulaire, images: ImagesNouveaute) {
  return imagesManquantes(etat.placements, {
    image: !!images.apercus.image,
    popupImage: !!images.apercus.popupImage,
    illustration: !!images.apercus.illustration,
  });
}

// ---------------------------------------------------------------------------
// Texte
// ---------------------------------------------------------------------------

export function ChampsTexte({
  etat,
  change,
  prefixe = "nouveaute",
  exempleTitre = "Ex: Nouveau menu disponible !",
  apresTitre,
}: Champs & { exempleTitre?: string; apresTitre?: React.ReactNode }) {
  return (
    <>
      <div>
        <label className={LIBELLE} htmlFor={`${prefixe}-titre`}>Titre *</label>
        <input
          id={`${prefixe}-titre`}
          type="text"
          className={CHAMP}
          placeholder={exempleTitre}
          value={etat.title}
          onChange={(e) => change("title", e.target.value)}
        />
        {apresTitre}
      </div>
      <div>
        <label className={LIBELLE} htmlFor={`${prefixe}-description`}>Description (optionnel)</label>
        <textarea
          id={`${prefixe}-description`}
          rows={2}
          className={`${CHAMP} resize-none`}
          placeholder="Détails de la nouveauté..."
          value={etat.content}
          onChange={(e) => change("content", e.target.value)}
        />
      </div>
    </>
  );
}

export function ChampBouton({ etat, change, prefixe = "nouveaute" }: Champs) {
  return (
    <div>
      <label className={LIBELLE} htmlFor={`${prefixe}-bouton`}>Texte du bouton (optionnel)</label>
      <input
        id={`${prefixe}-bouton`}
        type="text"
        maxLength={40}
        className={CHAMP}
        placeholder={etat.offerType === "NONE" ? "Découvrir" : "Voir l'offre"}
        value={etat.buttonLabel}
        onChange={(e) => change("buttonLabel", e.target.value)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Où l'afficher
// ---------------------------------------------------------------------------

/**
 * Les endroits de l'appli. `compact` : des puces sur une ou deux lignes (fiche
 * d'une offre) ; sinon une ligne par endroit avec son explication (Nouveautés).
 */
export function ChampsEmplacements({ etat, change, compact = false }: Champs & { compact?: boolean }) {
  if (compact) {
    const motifs = EMPLACEMENTS.filter((e) => etat.placements.includes(e.valeur))
      .map((e) => ({ libelle: e.libelle, motif: motifReserve(etat, e.valeur) }))
      .filter((m) => m.motif);
    return (
      <div>
        <div className="flex flex-wrap gap-2">
          {EMPLACEMENTS.map((emplacement) => {
            const coche = etat.placements.includes(emplacement.valeur);
            return (
              <button
                key={emplacement.valeur}
                type="button"
                aria-pressed={coche}
                title={emplacement.aide}
                onClick={() => change("placements", basculer(etat.placements, emplacement.valeur))}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  coche ? "border-[#F17922] bg-orange-50 text-[#F17922]" : "border-gray-200 text-gray-700 hover:border-gray-300"
                }`}
              >
                {coche && <Check size={12} />}
                {emplacement.libelle}
              </button>
            );
          })}
        </div>
        {etat.placements.length === 0 && <p className="text-[11px] text-red-600 mt-1.5">Choisissez au moins un endroit.</p>}
        {motifs.map((m) => (
          <p key={m.libelle} className="text-[11px] text-red-600 leading-snug mt-1.5">
            {m.libelle} : {m.motif}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {EMPLACEMENTS.map((emplacement) => {
        const coche = etat.placements.includes(emplacement.valeur);
        const motif = motifReserve(etat, emplacement.valeur);
        return (
          <label
            key={emplacement.valeur}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
              coche ? "border-[#F17922] bg-orange-50" : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[#F17922] cursor-pointer"
              checked={coche}
              onChange={() => change("placements", basculer(etat.placements, emplacement.valeur))}
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-gray-800">{emplacement.libelle}</span>
              <span className="block text-[11px] text-gray-500 leading-snug">{emplacement.aide}</span>
              {coche && motif && <span className="block text-[11px] text-red-600 leading-snug mt-0.5">{motif}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/**
 * Les images envoyées pour les écrans de l'appli. `utilesSeulement` : ne
 * montre que celles dont un endroit coché a besoin (fiche d'une offre).
 */
export function ChampsImages({
  etat,
  images,
  utilesSeulement = false,
}: {
  etat: EtatFormulaire;
  images: ImagesNouveaute;
  utilesSeulement?: boolean;
}) {
  const manquantes = manquantesDe(etat, images);
  const utile = (champ: string) => EMPLACEMENTS.some((e) => e.image === champ && etat.placements.includes(e.valeur));
  const montrees = utilesSeulement ? IMAGES.filter((image) => utile(image.champ) || !!images.apercus[image.champ]) : IMAGES;

  if (montrees.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {montrees.map((image) => {
        const apercu = images.apercus[image.champ];
        const manque = manquantes.includes(image.champ);
        return (
          <div key={image.champ} className={image.champ === "image" ? "sm:col-span-2" : ""}>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-sm font-medium text-gray-700">{image.libelle}</span>
              {utile(image.champ) && (
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${manque ? "bg-red-50 text-red-600" : apercu ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"}`}
                >
                  {manque ? "À ajouter" : apercu ? "Utilisée" : "Facultative"}
                </span>
              )}
            </div>
            {apercu ? (
              <div
                className={`relative rounded-xl overflow-hidden border border-gray-100 ${image.champ === "illustration" ? "bg-[#F17922] max-w-[220px]" : "bg-gray-100"}`}
                style={{ aspectRatio: image.ratio }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={apercu}
                  alt={image.libelle}
                  className={`w-full h-full ${image.champ === "illustration" ? "object-contain p-3" : "object-cover"}`}
                />
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => images.ouvrir(image.champ)}
                    className="h-8 px-2.5 rounded-full bg-black/55 text-blanc text-[11px] font-medium hover:bg-black/70 cursor-pointer"
                  >
                    Remplacer
                  </button>
                  <button
                    type="button"
                    onClick={() => images.retirer(image.champ)}
                    className="w-8 h-8 rounded-full bg-black/55 text-blanc flex items-center justify-center hover:bg-black/70 cursor-pointer"
                    aria-label={`Retirer : ${image.libelle}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => images.ouvrir(image.champ)}
                className={`w-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-1.5 px-3 hover:border-[#F17922] hover:bg-orange-50/30 transition-all cursor-pointer ${
                  manque ? "border-red-300" : "border-gray-200"
                } ${image.champ === "illustration" ? "max-w-[220px]" : ""}`}
                style={{ aspectRatio: image.ratio }}
              >
                <Upload size={22} className="text-gray-400" />
                <span className="text-sm text-gray-500 text-center">Cliquer pour ajouter une image</span>
              </button>
            )}
            <p className={AIDE}>{image.format}</p>
            <p className="text-[11px] text-gray-500 leading-snug">{image.sert}</p>
            <input
              ref={images.attacher(image.champ)}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => images.choisir(image.champ, e)}
            />
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Couleurs
// ---------------------------------------------------------------------------

export function ChampsCouleurs({ etat, change }: Champs) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(
        [
          { cle: "backgroundColor", libelle: "Couleur de fond", defaut: "#F17922" },
          { cle: "textColor", libelle: "Couleur du texte", defaut: "#FFFFFF" },
        ] as const
      ).map((couleur) => (
        <div key={couleur.cle}>
          <span className={LIBELLE}>{couleur.libelle}</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={couleur.libelle}
              className="h-10 w-12 rounded-lg border border-gray-300 bg-transparent cursor-pointer"
              value={etat[couleur.cle] || couleur.defaut}
              onChange={(e) => change(couleur.cle, e.target.value.toUpperCase())}
            />
            <span className="text-sm text-gray-700 tabular-nums">{etat[couleur.cle] || "Par défaut"}</span>
            {etat[couleur.cle] && (
              <button
                type="button"
                onClick={() => change(couleur.cle, "")}
                className="ml-auto text-xs text-gray-500 underline hover:text-gray-700 cursor-pointer"
              >
                Par défaut
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pour qui, et quand
// ---------------------------------------------------------------------------

export function ChampsCible({ etat, change }: Champs) {
  if (etat.offerType === "DELIVERY_OFFER") {
    return <p className="text-xs text-gray-600">La cible est celle de l&apos;offre de livraison.</p>;
  }
  return (
    <div>
      <span className={LIBELLE}>Clients visés</span>
      <div className="flex flex-wrap gap-2">
        {AUDIENCES.map((audience) => {
          const coche = etat.audiences.includes(audience.valeur);
          return (
            <button
              key={audience.valeur}
              type="button"
              aria-pressed={coche}
              onClick={() => change("audiences", basculer(etat.audiences, audience.valeur as Audience))}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                coche ? "border-[#F17922] bg-orange-50 text-[#F17922]" : "border-gray-200 text-gray-700 hover:border-gray-300"
              }`}
            >
              {coche && <Check size={12} />}
              {audience.libelle}
            </button>
          );
        })}
      </div>
      <p className={AIDE}>
        {etat.audiences.length === 0 ? "Aucune case cochée : tout le monde, invités compris." : "Seuls ces clients, connectés, la voient."}
      </p>
    </div>
  );
}

export function ChampsDates({ etat, change, prefixe = "nouveaute" }: Champs) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LIBELLE} htmlFor={`${prefixe}-debut`}>Début de l&apos;annonce (optionnel)</label>
          <input
            id={`${prefixe}-debut`}
            type="datetime-local"
            className={CHAMP}
            value={etat.startsAt}
            onChange={(e) => change("startsAt", e.target.value)}
          />
        </div>
        <div>
          <label className={LIBELLE} htmlFor={`${prefixe}-fin`}>Fin de l&apos;annonce (optionnel)</label>
          <input
            id={`${prefixe}-fin`}
            type="datetime-local"
            className={CHAMP}
            value={etat.endsAt}
            onChange={(e) => change("endsAt", e.target.value)}
          />
        </div>
      </div>
      {offreDatee(etat.offerType) && (
        <p className={AIDE}>Avec une offre datée, l&apos;annonce s&apos;éteint au plus tôt des deux : sa fin ou celle de l&apos;offre.</p>
      )}
    </>
  );
}
