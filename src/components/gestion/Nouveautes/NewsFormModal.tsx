"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import { TabKey, useDashboardStore } from "@/store/dashboardStore";
import {
  useCreateNewsMutation,
  useOffresAnnoncablesQuery,
  useUpdateNewsMutation,
} from "../../../../features/news/queries/news.query";
import type { News, TypeOffre } from "../../../../features/news/types/news.types";
import {
  ETAT_VIDE,
  EtatFormulaire,
  TYPES_OFFRE,
  dateCourte,
  erreurFormulaire,
  etatDepuis,
  periodeDeLOffre,
} from "../../../../features/news/utils/mise-en-avant";
import { ArrowUpRight, Loader2 } from "lucide-react";
import ApercuAppli from "./ApercuAppli";
import {
  AIDE,
  CHAMP,
  ChampBouton,
  ChampsCible,
  ChampsCouleurs,
  ChampsDates,
  ChampsEmplacements,
  ChampsImages,
  ChampsTexte,
  Changer,
  LIBELLE,
  manquantesDe,
} from "./ChampsAffichage";
import { useImagesNouveaute } from "./useImagesNouveaute";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editItem?: News | null;
}

/**
 * Une offre qui se règle depuis sa propre fiche (30/11) : le code promo et
 * l'offre de livraison portent leur affichage. Ici, on ne fait que le
 * retrouver et le modifier ; on ne le crée pas.
 */
const DEPUIS_SA_FICHE: Partial<Record<TypeOffre, { ecran: TabKey; libelle: string }>> = {
  PROMO_CODE: { ecran: "promo_code" as TabKey, libelle: "Codes promo" },
  DELIVERY_OFFER: { ecran: "delivery_offers", libelle: "Offres de livraison" },
};

function Section({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <section className="border border-gray-100 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-gray-900">{titre}</h3>
      {aide && <p className="text-xs text-gray-500 mt-0.5">{aide}</p>}
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

export default function NewsFormModal({ isOpen, onClose, editItem }: Props) {
  const createMutation = useCreateNewsMutation();
  const updateMutation = useUpdateNewsMutation();
  const { data: offres } = useOffresAnnoncablesQuery(isOpen);

  const isEdit = !!editItem;
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [etat, setEtat] = useState<EtatFormulaire>({ ...ETAT_VIDE });
  const images = useImagesNouveaute(editItem, isOpen);
  const setActiveTab = useDashboardStore((s) => s.setActiveTab);

  useEffect(() => {
    setEtat(etatDepuis(editItem));
  }, [editItem, isOpen]);

  const change: Changer = (cle, valeur) => setEtat((precedent) => ({ ...precedent, [cle]: valeur }));

  /** Nouveauté d'un code promo ou d'une offre de livraison : son offre ne se change pas ici. */
  const offreDeFiche = DEPUIS_SA_FICHE[etat.offerType] ?? null;
  const ouvrir = (ecran: TabKey) => {
    onClose();
    setActiveTab(ecran);
  };

  const periode = periodeDeLOffre(etat, offres);
  const manquantes = manquantesDe(etat, images);

  const offreChoisie = useMemo(() => {
    // Code ou offre d'une nouveauté existante : lus sur elle, même finis ou dépubliés.
    if (etat.offerType === "PROMO_CODE") {
      const code = offres?.codes.find((c) => c.id === etat.promoCodeId);
      if (code) return { pastille: code.pastille, code: code.code, fin: code.fin };
      const lie = editItem?.promoCode;
      return lie ? { pastille: lie.pastille, code: lie.code, fin: lie.expiration_date } : null;
    }
    if (etat.offerType === "DELIVERY_OFFER") {
      const offre = offres?.livraisons.find((o) => o.id === etat.deliveryOfferId);
      if (offre) return { pastille: offre.pastille, code: null, fin: offre.fin };
      const liee = editItem?.deliveryOffer;
      return liee ? { pastille: liee.pastille, code: null, fin: liee.expiration_date } : null;
    }
    if (etat.offerType === "GAME") return offres?.jeu ? { pastille: "Jeu", code: null, fin: offres.jeu.fin } : null;
    if (etat.offerType === "DISH_PROMOTIONS") return { pastille: "Promo", code: null, fin: null };
    return null;
  }, [etat.offerType, etat.promoCodeId, etat.deliveryOfferId, offres, editItem]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const erreur = erreurFormulaire(etat);
    if (erreur) {
      toast.error(erreur);
      return;
    }
    if (manquantes.includes("image")) {
      toast.error("La bannière d'accueil demande son image.");
      return;
    }
    if (manquantes.includes("popupImage")) {
      toast.error("La fenêtre à l'ouverture demande une photo, ou à défaut la bannière.");
      return;
    }

    const formData = images.versFormData(etat, isEdit);

    const fin = { onSuccess: () => onClose() };
    if (isEdit && editItem) updateMutation.mutate({ id: editItem.id, formData }, fin);
    else createMutation.mutate(formData, fin);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? "Modifier la nouveauté" : "Nouvelle nouveauté"} size="large">
      <form onSubmit={handleSubmit} className="max-h-[75vh] overflow-y-auto pr-1">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4 min-w-0">
            {/* Ce qu'elle annonce */}
            <Section
              titre="Offre liée"
              aide={
                offreDeFiche
                  ? "Cette nouveauté affiche une offre. Ses règles et son affichage se règlent aussi depuis sa fiche."
                  : "La nouveauté désigne une offre qui existe. Ses règles se règlent dans son écran d'origine."
              }
            >
              {offreDeFiche ? (
                // Affichage d'un code promo ou d'une offre de livraison : l'offre ne se change pas ici.
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F17922] bg-orange-50 px-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-[#F17922]">
                      {etat.offerType === "PROMO_CODE"
                        ? `Code promo ${editItem?.promoCode?.code ?? ""}`
                        : (editItem?.deliveryOffer?.name ?? "Offre de livraison")}
                    </span>
                    {offreChoisie && (
                      <span className="block text-[11px] text-gray-600">
                        {offreChoisie.pastille}
                        {offreChoisie.fin ? ` · jusqu'au ${dateCourte(offreChoisie.fin)}` : ""}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => ouvrir(offreDeFiche.ecran)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-700 underline hover:text-gray-900 cursor-pointer"
                  >
                    Ouvrir {offreDeFiche.libelle}
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {TYPES_OFFRE.filter((type) => !DEPUIS_SA_FICHE[type.valeur]).map((type) => {
                      const actif = etat.offerType === type.valeur;
                      return (
                        <button
                          key={type.valeur}
                          type="button"
                          onClick={() => change("offerType", type.valeur as TypeOffre)}
                          aria-pressed={actif}
                          className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                            actif ? "border-[#F17922] bg-orange-50" : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <span className={`block text-sm font-medium ${actif ? "text-[#F17922]" : "text-gray-800"}`}>{type.libelle}</span>
                          <span className="block text-[11px] text-gray-500 leading-snug mt-0.5">{type.aide}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-600">
                    Un code promo ou une offre de livraison s&apos;affiche depuis sa fiche :{" "}
                    {Object.values(DEPUIS_SA_FICHE).map((fiche, rang) => (
                      <React.Fragment key={fiche.ecran}>
                        {rang > 0 && " ou "}
                        <button
                          type="button"
                          onClick={() => ouvrir(fiche.ecran)}
                          className="font-medium text-[#F17922] underline hover:text-hex-d96810 cursor-pointer"
                        >
                          {fiche.libelle}
                        </button>
                      </React.Fragment>
                    ))}
                    .
                  </p>
                </>
              )}

              {periode && (
                <p className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="font-medium text-gray-800">Période. </span>
                  {periode}
                </p>
              )}
            </Section>

            {/* Texte */}
            <Section titre="Texte">
              <ChampsTexte etat={etat} change={change} />
              <div className="grid gap-4 sm:grid-cols-2">
                <ChampBouton etat={etat} change={change} />
                {etat.offerType === "NONE" && (
                  <div>
                    <label className={LIBELLE} htmlFor="nouveaute-lien">Lien (optionnel)</label>
                    <input
                      id="nouveaute-lien"
                      type="text"
                      className={CHAMP}
                      placeholder="Ex: chickennation://menu/... ou https://..."
                      value={etat.link}
                      onChange={(e) => change("link", e.target.value)}
                    />
                    <p className={AIDE}>Deeplink interne (chickennation://...) ou URL externe</p>
                  </div>
                )}
              </div>
              {etat.offerType !== "NONE" && (
                <p className={AIDE}>Le bouton ouvre la page de l&apos;offre dans l&apos;appli.</p>
              )}
            </Section>

            {/* Emplacements */}
            <Section titre="Où l'afficher" aide="Un ou plusieurs endroits de l'appli.">
              <ChampsEmplacements etat={etat} change={change} />
            </Section>

            {/* Images */}
            <Section
              titre="Images"
              aide="Elles servent aux écrans de l'appli. Respectez le format pour qu'elles ne soient pas rognées."
            >
              <ChampsImages etat={etat} images={images} />
            </Section>

            {/* Couleurs */}
            <Section titre="Couleurs" aide="Fond de la page de l'offre et du bloc « Offres du moment ». Vide : les couleurs de l'appli.">
              <ChampsCouleurs etat={etat} change={change} />
            </Section>

            {/* Cible et période propres */}
            <Section titre="Pour qui, et quand">
              <ChampsCible etat={etat} change={change} />
              <ChampsDates etat={etat} change={change} />
            </Section>

            {/* Active toggle */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-700">Publier immédiatement</p>
                <p className="text-xs text-gray-400">Si désactivé, la nouveauté ne sera pas visible dans l&apos;app</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={etat.isActive}
                aria-label="Publier immédiatement"
                onClick={() => change("isActive", !etat.isActive)}
                className={`relative w-11 h-6 shrink-0 rounded-full transition-colors cursor-pointer ${etat.isActive ? "bg-[#F17922]" : "bg-gray-300"}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    etat.isActive ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Aperçu dans l'appli */}
          <div className="lg:sticky lg:top-0 lg:self-start">
            <ApercuAppli etat={etat} apercus={images.apercus} offre={offreChoisie} />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-gray-100 sticky bottom-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 bg-[#F17922] text-blanc rounded-xl text-sm font-semibold hover:bg-[#e06816] transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {isPending && <Loader2 size={16} className="animate-spin" />}
            {isEdit ? "Enregistrer" : "Créer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
