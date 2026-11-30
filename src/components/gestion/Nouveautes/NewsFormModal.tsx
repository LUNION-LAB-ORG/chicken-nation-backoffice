"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import {
  useCreateNewsMutation,
  useOffresAnnoncablesQuery,
  useUpdateNewsMutation,
} from "../../../../features/news/queries/news.query";
import type { Audience, Emplacement, News, TypeOffre } from "../../../../features/news/types/news.types";
import {
  AUDIENCES,
  ChampImage,
  EMPLACEMENTS,
  ETAT_VIDE,
  EtatFormulaire,
  IMAGES,
  TYPES_OFFRE,
  dateCourte,
  erreurFormulaire,
  etatDepuis,
  imagesManquantes,
  offreDatee,
  offreSurDesPlats,
  periodeDeLOffre,
  versFormData,
} from "../../../../features/news/utils/mise-en-avant";
import { formatImageUrl } from "@/utils/imageHelpers";
import { Check, Loader2, Upload, X } from "lucide-react";
import ApercuAppli from "./ApercuAppli";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editItem?: News | null;
}

type Fichiers = Record<ChampImage, File | null>;
type Apercus = Record<ChampImage, string | null>;

const AUCUN_FICHIER: Fichiers = { image: null, popupImage: null, illustration: null };
const AUCUN_APERCU: Apercus = { image: null, popupImage: null, illustration: null };

const CHAMP = "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500";
const LIBELLE = "block text-sm font-medium text-gray-700 mb-1.5";
const AIDE = "text-[11px] text-gray-400 mt-1";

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
  const { data: offres, isLoading: offresEnCours } = useOffresAnnoncablesQuery(isOpen);

  const isEdit = !!editItem;
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [etat, setEtat] = useState<EtatFormulaire>({ ...ETAT_VIDE });
  const [fichiers, setFichiers] = useState<Fichiers>({ ...AUCUN_FICHIER });
  const [apercus, setApercus] = useState<Apercus>({ ...AUCUN_APERCU });
  /** Images déjà enregistrées que l'on retire. */
  const [retirees, setRetirees] = useState<Record<ChampImage, boolean>>({ image: false, popupImage: false, illustration: false });
  const entrees = useRef<Record<ChampImage, HTMLInputElement | null>>({ image: null, popupImage: null, illustration: null });

  useEffect(() => {
    setEtat(etatDepuis(editItem));
    setFichiers({ ...AUCUN_FICHIER });
    setRetirees({ image: false, popupImage: false, illustration: false });
    setApercus({
      image: editItem?.imageUrl ? formatImageUrl(editItem.imageUrl) : null,
      popupImage: editItem?.popupImageUrl ? formatImageUrl(editItem.popupImageUrl) : null,
      illustration: editItem?.illustrationUrl ? formatImageUrl(editItem.illustrationUrl) : null,
    });
  }, [editItem, isOpen]);

  const change = <K extends keyof EtatFormulaire>(cle: K, valeur: EtatFormulaire[K]) =>
    setEtat((precedent) => ({ ...precedent, [cle]: valeur }));

  const basculer = <T,>(liste: T[], valeur: T): T[] =>
    liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];

  const choisirImage = (champ: ChampImage, e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    setFichiers((f) => ({ ...f, [champ]: fichier }));
    setRetirees((r) => ({ ...r, [champ]: false }));
    const lecteur = new FileReader();
    lecteur.onload = () => setApercus((a) => ({ ...a, [champ]: lecteur.result as string }));
    lecteur.readAsDataURL(fichier);
  };

  const retirerImage = (champ: ChampImage) => {
    setFichiers((f) => ({ ...f, [champ]: null }));
    setApercus((a) => ({ ...a, [champ]: null }));
    setRetirees((r) => ({ ...r, [champ]: true }));
    const entree = entrees.current[champ];
    if (entree) entree.value = "";
  };

  const periode = periodeDeLOffre(etat, offres);
  const manquantes = imagesManquantes(etat.placements, {
    image: !!apercus.image,
    popupImage: !!apercus.popupImage,
    illustration: !!apercus.illustration,
  });

  /** Pourquoi un emplacement ne convient pas à l'offre choisie, ou null. */
  const reserve = (emplacement: Emplacement): string | null => {
    if (emplacement === "COUNTDOWN_BAR" && !offreDatee(etat.offerType) && !etat.endsAt) {
      return "Demande une date de fin : une offre datée, ou la fin de l'annonce plus bas.";
    }
    if (emplacement === "DISH_BADGE" && !offreSurDesPlats(etat.offerType)) {
      return "Demande un code promo, une offre de livraison ou les plats en promotion.";
    }
    return null;
  };

  const offreChoisie = useMemo(() => {
    if (etat.offerType === "PROMO_CODE") {
      const code = offres?.codes.find((c) => c.id === etat.promoCodeId);
      return code ? { pastille: code.pastille, code: code.code, fin: code.fin } : null;
    }
    if (etat.offerType === "DELIVERY_OFFER") {
      const offre = offres?.livraisons.find((o) => o.id === etat.deliveryOfferId);
      return offre ? { pastille: offre.pastille, code: null, fin: offre.fin } : null;
    }
    if (etat.offerType === "GAME") return offres?.jeu ? { pastille: "Jeu", code: null, fin: offres.jeu.fin } : null;
    if (etat.offerType === "DISH_PROMOTIONS") return { pastille: "Promo", code: null, fin: null };
    return null;
  }, [etat.offerType, etat.promoCodeId, etat.deliveryOfferId, offres]);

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

    const formData = versFormData(etat, {
      image: fichiers.image,
      popupImage: fichiers.popupImage,
      illustration: fichiers.illustration,
      retirerPopupImage: isEdit && retirees.popupImage,
      retirerIllustration: isEdit && retirees.illustration,
    });
    if (isEdit && retirees.image && !fichiers.image) formData.append("removeImage", "true");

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
              aide="La nouveauté désigne une offre qui existe. Ses règles se règlent dans son écran d'origine."
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TYPES_OFFRE.map((type) => {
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

              {etat.offerType === "PROMO_CODE" && (
                <div>
                  <label className={LIBELLE} htmlFor="nouveaute-code">Code promo</label>
                  <select
                    id="nouveaute-code"
                    className={CHAMP}
                    value={etat.promoCodeId}
                    onChange={(e) => change("promoCodeId", e.target.value)}
                  >
                    <option value="">{offresEnCours ? "Chargement..." : "Choisir un code"}</option>
                    {(offres?.codes ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.pastille} · jusqu&apos;au {dateCourte(c.fin)}
                        {c.actif ? "" : " (désactivé)"}
                      </option>
                    ))}
                  </select>
                  <p className={AIDE}>
                    Seuls les codes cochés « Publier sur l&apos;appli et le site » sont proposés (Fidélisation, Codes promo).
                    {!offresEnCours && (offres?.codes.length ?? 0) === 0 ? " Aucun code à publier en cours." : ""}
                  </p>
                </div>
              )}

              {etat.offerType === "DELIVERY_OFFER" && (
                <div>
                  <label className={LIBELLE} htmlFor="nouveaute-livraison">Offre de livraison</label>
                  <select
                    id="nouveaute-livraison"
                    className={CHAMP}
                    value={etat.deliveryOfferId}
                    onChange={(e) => change("deliveryOfferId", e.target.value)}
                  >
                    <option value="">{offresEnCours ? "Chargement..." : "Choisir une offre"}</option>
                    {(offres?.livraisons ?? []).map((o) => (
                      <option key={o.id} value={o.id} disabled={!o.visible_clients}>
                        {o.nom} · {o.pastille} · jusqu&apos;au {dateCourte(o.fin)}
                        {!o.visible_clients ? " (call center uniquement)" : o.actif ? "" : " (désactivée)"}
                      </option>
                    ))}
                  </select>
                  <p className={AIDE}>La cible de l&apos;offre vaut aussi pour l&apos;annonce : une offre réservée aux étudiants n&apos;est montrée qu&apos;à eux.</p>
                </div>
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
              <div>
                <label className={LIBELLE} htmlFor="nouveaute-titre">Titre *</label>
                <input
                  id="nouveaute-titre"
                  type="text"
                  required
                  className={CHAMP}
                  placeholder="Ex: Nouveau menu disponible !"
                  value={etat.title}
                  onChange={(e) => change("title", e.target.value)}
                />
              </div>
              <div>
                <label className={LIBELLE} htmlFor="nouveaute-description">Description (optionnel)</label>
                <textarea
                  id="nouveaute-description"
                  rows={2}
                  className={`${CHAMP} resize-none`}
                  placeholder="Détails de la nouveauté..."
                  value={etat.content}
                  onChange={(e) => change("content", e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LIBELLE} htmlFor="nouveaute-bouton">Texte du bouton (optionnel)</label>
                  <input
                    id="nouveaute-bouton"
                    type="text"
                    maxLength={40}
                    className={CHAMP}
                    placeholder={etat.offerType === "NONE" ? "Découvrir" : "Voir l'offre"}
                    value={etat.buttonLabel}
                    onChange={(e) => change("buttonLabel", e.target.value)}
                  />
                </div>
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
              <div className="space-y-2">
                {EMPLACEMENTS.map((emplacement) => {
                  const coche = etat.placements.includes(emplacement.valeur);
                  const motif = reserve(emplacement.valeur);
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
            </Section>

            {/* Images */}
            <Section
              titre="Images"
              aide="Elles servent aux écrans de l'appli. Respectez le format pour qu'elles ne soient pas rognées."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                {IMAGES.map((image) => {
                  const apercu = apercus[image.champ];
                  const utile = EMPLACEMENTS.some((e) => e.image === image.champ && etat.placements.includes(e.valeur));
                  const manque = manquantes.includes(image.champ);
                  return (
                    <div key={image.champ} className={image.champ === "image" ? "sm:col-span-2" : ""}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-medium text-gray-700">{image.libelle}</span>
                        {utile && (
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${manque ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
                            {manque ? "À ajouter" : "Utilisée"}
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
                              onClick={() => entrees.current[image.champ]?.click()}
                              className="h-8 px-2.5 rounded-full bg-black/55 text-blanc text-[11px] font-medium hover:bg-black/70 cursor-pointer"
                            >
                              Remplacer
                            </button>
                            <button
                              type="button"
                              onClick={() => retirerImage(image.champ)}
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
                          onClick={() => entrees.current[image.champ]?.click()}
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
                        ref={(element) => {
                          entrees.current[image.champ] = element;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => choisirImage(image.champ, e)}
                      />
                    </div>
                  );
                })}
              </div>
            </Section>

            {/* Couleurs */}
            <Section titre="Couleurs" aide="Fond de la page de l'offre et du bloc « Offres du moment ». Vide : les couleurs de l'appli.">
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
            </Section>

            {/* Cible et période propres */}
            <Section titre="Pour qui, et quand">
              {etat.offerType === "DELIVERY_OFFER" ? (
                <p className="text-xs text-gray-600">La cible est celle de l&apos;offre de livraison.</p>
              ) : (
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
                  <p className={AIDE}>{etat.audiences.length === 0 ? "Aucune case cochée : tout le monde, invités compris." : "Seuls ces clients, connectés, la voient."}</p>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LIBELLE} htmlFor="nouveaute-debut">Début de l&apos;annonce (optionnel)</label>
                  <input
                    id="nouveaute-debut"
                    type="datetime-local"
                    className={CHAMP}
                    value={etat.startsAt}
                    onChange={(e) => change("startsAt", e.target.value)}
                  />
                </div>
                <div>
                  <label className={LIBELLE} htmlFor="nouveaute-fin">Fin de l&apos;annonce (optionnel)</label>
                  <input
                    id="nouveaute-fin"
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
            <ApercuAppli etat={etat} apercus={apercus} offre={offreChoisie} />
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
