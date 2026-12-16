"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, FileText, Headset, Megaphone, Receipt, Settings, Store, Ticket, Users } from "lucide-react";

import DashboardPageHeader from "@/components/ui/DashboardPageHeader";
import { useDashboardStore } from "@/store/dashboardStore";
import { Action, Modules } from "../../../../features/users/types/auth.type";
import { useAuthStore } from "../../../../features/users/hook/authStore";
import { useCrmSocketSync } from "../../../../features/crm/hooks/useCrmSocketSync";
import { useDroitsCrm } from "../../../../features/crm/hooks/useDroitsCrm";
import { useCampagnesQuery } from "../../../../features/crm/queries/campagne.query";
import { useMaFileQuery } from "../../../../features/crm/queries/contact.query";
import { pastilleFile } from "../../../../features/crm/utils/dossiers-file";
import { IContactFiltres, Public } from "../../../../features/crm/types/contact.type";
import { Onglet, Onglets } from "../../../../features/crm/components/commun/Onglets";
import { TableauDeBord } from "../../../../features/crm/components/analyse/TableauDeBord";
import { CouponsVue } from "../../../../features/crm/components/analyse/CouponsVue";
import { Ventes } from "../../../../features/crm/components/analyse/Ventes";
import { FILTRES_DEFAUT, ListeContacts } from "../../../../features/crm/components/liste/ListeContacts";
import { MaFile } from "../../../../features/crm/components/file/MaFile";
import { Campagnes } from "../../../../features/crm/components/campagnes/Campagnes";
import { Rapport } from "../../../../features/crm/components/analyse/Rapport";
import { Reglages } from "../../../../features/crm/components/reglages/Reglages";
import { FicheContact } from "../../../../features/crm/components/fiche/FicheContact";
import { Incidents } from "../../../../features/incidents/components/Incidents";
import { useDroitsIncidents } from "../../../../features/incidents/hooks/useDroitsIncidents";
import { useCompteursIncidentsQuery } from "../../../../features/incidents/queries/incident.query";
import { pastilleIncidents } from "../../../../features/incidents/utils/incident";

type Cle = "tableau" | "rapport" | "file" | "contacts" | "incidents" | "campagnes" | "coupons" | "ventes" | "reglages";

/**
 * CRM : relance des inscrits qui n'ont jamais commandé, des anciens clients
 * devenus inactifs (l'ancienne « Rétention clients ») et des clients
 * Glovo/Yango relevés en caisse (l'ancienne « Acquisition Glovo/Yango »).
 *
 * Les onglets suivent le rôle (cahier §9, revu le 25/09) : la direction
 * pilote (tableau de bord, campagnes, réglages), l'agent traite sa file et
 * consulte les tableaux de bord, le lecteur (marketing, manager) voit tout,
 * téléphones compris, sans aucun geste ni export. Un compte de point de
 * vente ne voit que les clients de son restaurant et jamais les campagnes.
 * Le serveur applique les mêmes règles.
 *
 * Onglet « Incidents » (11/11) : le suivi des problèmes signalés sur les
 * commandes, pont entre le CRM, les tickets et les avis. Ses droits sont à
 * lui (listes de rôles du serveur), pas ceux du CRM.
 */
export default function Crm() {
  const moi = useAuthStore((s) => s.user?.id);
  const { peutLire, estGestionnaire, peutTraiter, peutAnalyser, peutExporter, lecteur, annuaire, pointDeVente } = useDroitsCrm();
  const voitContacts = peutTraiter || lecteur || annuaire;

  useCrmSocketSync();
  // La direction comprise : sa pastille s'affichait seulement après une première visite de l'onglet.
  const { data: file } = useMaFileQuery(peutTraiter);
  // Les campagnes se consultent au siège : un point de vente n'en demande aucune.
  const { data: campagnes = [] } = useCampagnesQuery({}, !pointDeVente);
  const pilote = peutTraiter && campagnes.some((c) => c.lead_agent.id === moi && c.status !== "COMPLETED");
  const { voir: voitIncidents } = useDroitsIncidents();
  const { data: compteursIncidents } = useCompteursIncidentsQuery(undefined, voitIncidents);

  const onglets = useMemo(() => {
    const liste: (Onglet<Cle> & { visible: boolean })[] = [
      { cle: "tableau", label: "Tableau de bord", Icone: BarChart3, visible: peutAnalyser },
      { cle: "rapport", label: "Rapport", Icone: FileText, visible: peutAnalyser },
      {
        cle: "file",
        label: "Ma file",
        Icone: Headset,
        visible: peutTraiter,
        badge: file ? pastilleFile(file) : undefined,
      },
      { cle: "contacts", label: "Contacts", Icone: Users, visible: voitContacts },
      {
        cle: "incidents",
        label: "Incidents",
        Icone: AlertTriangle,
        visible: voitIncidents,
        badge: pastilleIncidents(compteursIncidents),
      },
      { cle: "campagnes", label: "Campagnes", Icone: Megaphone, visible: !pointDeVente && !annuaire },
      { cle: "coupons", label: "Coupons", Icone: Ticket, visible: peutAnalyser },
      { cle: "ventes", label: "Ventes", Icone: Receipt, visible: peutAnalyser },
      // Réglages du réseau (messages, offres, statuts) : pas pour un point de vente.
      { cle: "reglages", label: "Réglages", Icone: Settings, visible: estGestionnaire || (lecteur && !pointDeVente) },
    ];
    return liste.filter((o) => o.visible);
  }, [peutAnalyser, peutTraiter, voitContacts, pointDeVente, estGestionnaire, lecteur, annuaire, file, voitIncidents, compteursIncidents]);

  const [cle, setCle] = useState<Cle>(estGestionnaire || !peutTraiter ? onglets[0]?.cle ?? "contacts" : "file");
  const [filtresListe, setFiltresListe] = useState<IContactFiltres>(FILTRES_DEFAUT);
  // Le numéro tapé dans « Un client appelle ? » accompagne la fiche : lui seul
  // ouvre en lecture la fiche d'un client suivi par un collègue.
  const [fiche, setFiche] = useState<{ id: string; telephone?: string } | null>(null);
  const setFicheId = (id: string | null) => setFiche(id ? { id } : null);
  const ouvrirParNumero = (id: string, telephone?: string) => setFiche({ id, telephone });
  const actif: Cle | undefined = onglets.some((o) => o.cle === cle) ? cle : onglets[0]?.cle;

  // Ouverture demandée depuis un autre écran (ex. « Rappeler » dans les statistiques clients).
  // Qui voit les contacts arrive sur la liste filtrée ; les autres, sur le tableau de
  // bord filtré sur ce public (remonté par `demande` pour repartir de ce filtre).
  const publicDemande = useDashboardStore((s) => s.pendingCrmSegment);
  /** Personne à retrouver, demandée depuis un autre écran (carte de la nation). */
  const rechercheDemandee = useDashboardStore((s) => s.pendingCrmRecherche);
  const oublierPublicDemande = useDashboardStore((s) => s.clearPendingCrm);
  const [publicsTableau, setPublicsTableau] = useState<Public[] | undefined>();
  const [demande, setDemande] = useState(0);
  /**
   * Quelqu'un à retrouver : on ouvre la liste filtrée sur son numéro. Les
   * comptes qui ne voient pas les contacts n'ont nulle part où aller, on
   * oublie simplement la demande.
   */
  useEffect(() => {
    if (!rechercheDemandee) return;
    if (voitContacts) {
      setFiltresListe({ ...FILTRES_DEFAUT, search: rechercheDemandee });
      setCle("contacts");
    }
    oublierPublicDemande();
  }, [rechercheDemandee]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!publicDemande) return;
    if (voitContacts) {
      setFiltresListe({ ...FILTRES_DEFAUT, segment: publicDemande });
      setCle("contacts");
    } else {
      setPublicsTableau([publicDemande]);
      setDemande((n) => n + 1);
      setCle("tableau");
    }
    oublierPublicDemande();
  }, [publicDemande, oublierPublicDemande, voitContacts]);

  return (
    <div className="flex-1 px-4 pt-4 pb-10">
      <DashboardPageHeader
        mode="list"
        title="CRM"
        subtitle="Inscrits sans commande, clients inactifs et clients Glovo/Yango : relance, coupons et campagnes"
      />

      {/*
        La porte s'ouvre au droit CRM, ou au seul droit CLIENTS depuis que la
        page Clients a fusionné ici. Le serveur tranche pour de bon : il
        n'accepte CLIENTS que sur la liste et la fiche, et ampute la réponse.
      */}
      {!peutLire && !annuaire ? (
        <div className="text-sm text-gray-500 bg-white border border-gray-200 rounded-xl p-6 mt-4">
          Vous n&apos;avez pas accès à ce module.
        </div>
      ) : (
      <>
        <div className="my-4">
          <Onglets<Cle> onglets={onglets} actif={actif ?? "contacts"} onChange={(k) => setCle(k)} />
        </div>

        {pointDeVente && actif !== "reglages" && actif !== "incidents" && (
          <div className="flex items-start gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 mb-4 text-sm text-gray-600">
            <Store className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
            <p>
              Clients de votre restaurant : ceux qui y ont commandé ou y ont été relevés sur Glovo/Yango. Les inscrits qui
              n&apos;ont jamais commandé ne sont rattachés à aucun restaurant.
            </p>
          </div>
        )}

        {actif === "tableau" && (
          <TableauDeBord key={demande} publicsInitiaux={publicsTableau} peutExporter={peutExporter} onOuvrir={setFicheId} />
        )}
        {actif === "file" && <MaFile onOuvrir={ouvrirParNumero} />}
        {actif === "rapport" && <Rapport />}

        {actif === "contacts" && (
          <ListeContacts
            key={JSON.stringify(filtresListe)}
            filtresInitiaux={filtresListe}
            peutAssigner={estGestionnaire || pilote}
            peutExporter={peutExporter}
            voitTousLesAgents={estGestionnaire || pilote || lecteur}
            onOuvrir={setFicheId}
          />
        )}
        {actif === "incidents" && voitIncidents && <Incidents />}
        {actif === "campagnes" && !pointDeVente && (
          <Campagnes estGestionnaire={estGestionnaire} peutTraiter={peutTraiter} peutExporter={peutExporter} peutAnalyser={peutAnalyser} />
        )}
        {actif === "coupons" && (
          <CouponsVue
            onVoir={
              voitContacts
                ? (etat) => {
                    setFiltresListe({ ...FILTRES_DEFAUT, coupon: etat, status: etat === "UTILISE" ? "CONVERTI" : undefined });
                    setCle("contacts");
                  }
                : undefined
            }
          />
        )}
        {actif === "ventes" && <Ventes onOuvrir={setFicheId} />}
        {actif === "reglages" && <Reglages lectureSeule={!estGestionnaire} />}
      </>
      )}

      <FicheContact id={fiche?.id ?? null} telephone={fiche?.telephone} onFermer={() => setFiche(null)} onOuvrir={setFicheId} estGestionnaire={estGestionnaire} />
    </div>
  );
}
