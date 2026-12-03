"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { BellRing, CheckCircle } from "lucide-react";
import { useSettingsQuery } from "@/hooks/useSettingsQuery";
import { updateSetting } from "@/services/settings.service";
import { relancesKey } from "../../../../../features/orders/queries/relance.query";
import {
  CLE_DELAI_SON,
  LIBELLE_REGLAGE_DELAI_SON,
  choixDelaiSon,
  delaiSonLu,
  effetDelaiSon,
  libelleDelaiSon,
  valeurAEnregistrer,
} from "./reglages-relances";

const CARTE = "bg-white rounded-2xl border border-gray-200 p-4 sm:p-6";

/**
 * PARAMÈTRES > VENTE > RELANCES (03/12).
 *
 * Un panier non payé s'affiche dans « À relancer » avec ses actions dès sa
 * création. Le son, lui, attend ce délai : il ne retentit que si personne ne
 * s'en est occupé. Les règles de l'écran sont dans `reglages-relances.ts`.
 */
const RelanceSettings: React.FC = () => {
  const reglages = useSettingsQuery("commandes.relance_");
  const queryClient = useQueryClient();
  const enBase = delaiSonLu(reglages.data?.find((s) => s.key === CLE_DELAI_SON)?.value);
  // Ce que l'on vient de choisir ; rien de choisi : ce qui est enregistré.
  const [choisi, setChoisi] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [enregistre, setEnregistre] = useState(false);

  const delai = choisi ?? enBase;
  const modifie = delai !== enBase;

  const enregistrer = async () => {
    if (!modifie) return;
    setEnCours(true);
    let reussi = false;
    try {
      await updateSetting(CLE_DELAI_SON, valeurAEnregistrer(delai), LIBELLE_REGLAGE_DELAI_SON);
      reussi = true;
      toast.success("Paramètres enregistrés");
      setEnregistre(true);
      setTimeout(() => setEnregistre(false), 2000);
    } catch (e) {
      toast.error((e as Error)?.message || "Enregistrement impossible");
    } finally {
      setEnCours(false);
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      // L'onglet « À relancer » écrit ce délai : il se relit.
      await queryClient.invalidateQueries({ queryKey: relancesKey(), exact: false });
      // Enregistré : l'écran suit de nouveau ce qui est en base. Échec : le choix reste, pour réessayer.
      if (reussi) setChoisi(null);
    }
  };

  if (reglages.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F17922]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={CARTE}>
        <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-1">
          <BellRing className="w-5 h-5 text-[#F17922]" />
          Son des relances
        </h3>
        <p className="text-sm text-gray-500 mb-5">
          Un panier non payé s&apos;affiche tout de suite dans « À relancer », avec ses actions. Le son prévient
          l&apos;équipe quand personne ne s&apos;en est occupé.
        </p>

        <p className="block text-sm font-medium text-gray-700 mb-2" id="delai-son-relances">
          Délai avant le son
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="delai-son-relances">
          {choixDelaiSon(enBase).map((minutes) => {
            const choisi = minutes === delai;
            return (
              <button
                key={minutes}
                type="button"
                role="radio"
                aria-checked={choisi}
                onClick={() => setChoisi(minutes)}
                className={`h-10 px-4 rounded-xl border text-sm font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  choisi
                    ? "border-[#F17922] bg-orange-50 text-[#F17922]"
                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                }`}
              >
                {libelleDelaiSon(minutes)}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-gray-700">{effetDelaiSon(delai)}</p>
        <p className="mt-1 text-xs text-gray-500">
          Une commande à payer à la réception, à confirmer, sonne toujours tout de suite. Le changement est pris en
          compte en moins d&apos;une minute.
        </p>
      </div>

      <div className="flex flex-wrap justify-end items-center gap-3">
        {enregistre ? (
          <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
            <CheckCircle size={16} /> Enregistré
          </span>
        ) : (
          modifie && <span className="text-sm text-gray-500">1 modification à enregistrer</span>
        )}
        <button
          type="button"
          onClick={enregistrer}
          disabled={enCours || !modifie}
          className="px-6 py-2.5 bg-[#F17922] text-blanc font-semibold rounded-xl hover:bg-[#e06816] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {enCours ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>
    </div>
  );
};

export default RelanceSettings;
