"use client";

import React, { useState } from "react";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { contactAPI } from "../../apis/contact.api";
import { useCorrigerTelephoneMutation } from "../../queries/contact.mutation";
import { fmtTelephone } from "../../utils/crm-ui";

/** Code du refus serveur quand le numéro désigne déjà une autre fiche ou un compte. */
const NUMERO_DEJA_PRIS = "NUMERO_DEJA_PRIS";

/**
 * Corriger le numéro d'un contact SANS compte sur l'application (16/12) : un
 * numéro mal relevé en caisse.
 *
 * Le composant ne décide de rien : il s'affiche quand la fiche n'a pas de
 * compte, et le serveur refuse ce qui doit l'être. Quand le nouveau numéro
 * est déjà celui de quelqu'un, le refus le nomme ; on cherche alors sa fiche
 * pour l'ouvrir d'un clic, plutôt que de laisser l'agent la chercher.
 */
export function CorrigerTelephone({
  id,
  onOuvrir,
}: {
  id: string;
  /** Ouvrir une autre fiche dans la même fenêtre. Absent : le refus s'affiche sans lien. */
  onOuvrir?: (id: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [refus, setRefus] = useState<{ message: string; ficheId?: string } | null>(null);
  const corriger = useCorrigerTelephoneMutation();

  const fermer = () => {
    setOuvert(false);
    setSaisie("");
    setRefus(null);
  };

  const enregistrer = async () => {
    const telephone = saisie.trim();
    if (!telephone || corriger.isPending) return;
    setRefus(null);
    try {
      const r = await corriger.mutateAsync({ id, dto: { telephone } });
      toast.success(
        r.remis_a_appeler
          ? `Numéro corrigé : ${fmtTelephone(r.telephone)}, remis à appeler`
          : `Numéro corrigé : ${fmtTelephone(r.telephone)}`,
      );
      fermer();
    } catch (e) {
      const erreur = e as Error & { code?: string };
      if (erreur.code !== NUMERO_DEJA_PRIS) {
        setRefus({ message: erreur.message });
        return;
      }
      // La fiche de l'autre personne, retrouvée par son numéro. Sans elle
      // (recherche refusée ou vide), le refus reste lisible sans lien.
      const autre = await contactAPI
        .rechercher(telephone)
        .then((lignes) => lignes.find((l) => l.id !== id))
        .catch(() => undefined);
      setRefus({ message: erreur.message, ficheId: autre?.id });
    }
  };

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        title="Corriger le numéro"
        aria-label="Corriger le numéro"
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-800 cursor-pointer"
      >
        <Pencil className="w-4 h-4" /> Corriger
      </button>
    );
  }

  // Entrée enregistre, Échap annule : l'agent est au téléphone, il ne vise pas
  // des boutons pendant qu'il parle.
  const touches = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") void enregistrer();
    if (e.key === "Escape") fermer();
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          autoFocus
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value);
            setRefus(null);
          }}
          onKeyDown={touches}
          placeholder="Nouveau numéro"
          aria-label="Nouveau numéro"
          inputMode="tel"
          maxLength={25}
          className="w-40 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm tabular-nums outline-none focus:border-[#F17922]"
        />
        <button
          type="button"
          onClick={enregistrer}
          disabled={corriger.isPending || !saisie.trim()}
          aria-label="Enregistrer le numéro"
          className="shrink-0 rounded-lg bg-[#F17922] p-1.5 text-blanc disabled:opacity-50 cursor-pointer"
        >
          {corriger.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={fermer}
          aria-label="Annuler"
          className="shrink-0 rounded-lg border border-gray-200 p-1.5 text-gray-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {refus && (
        <p role="alert" className="max-w-sm text-xs text-red-600">
          {refus.message}
          {refus.ficheId && onOuvrir && (
            <>
              {" "}
              <button
                type="button"
                onClick={() => onOuvrir(refus.ficheId!)}
                className="font-semibold text-[#F17922] underline cursor-pointer"
              >
                Ouvrir sa fiche
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}
