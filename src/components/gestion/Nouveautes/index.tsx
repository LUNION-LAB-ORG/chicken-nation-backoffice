"use client";

import React, { useState } from "react";
import DashboardPageHeader from "@/components/ui/DashboardPageHeader";
import {
  useNewsListQuery,
  useNewsStatsQuery,
  useToggleNewsMutation,
  useDeleteNewsMutation,
} from "../../../../features/news/queries/news.query";
import type { News } from "../../../../features/news/types/news.types";
import { EMPLACEMENTS, dateCourte, libelleOffre } from "../../../../features/news/utils/mise-en-avant";
import { formatImageUrl } from "@/utils/imageHelpers";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
  Newspaper,
} from "lucide-react";
import NewsFormModal from "./NewsFormModal";
import { useAuthStore } from "../../../../features/users/hook/authStore";
import { Action, Modules } from "../../../../features/users/types/auth.type";

export default function Nouveautes() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<News | null>(null);

  // Sélecteurs booléens : l'écran se redessine quand les droits sont relus.
  // Le serveur garde les mêmes actions (news-admin.controller.ts).
  const peutCreer = useAuthStore((s) => s.can(Modules.MARKETING, Action.CREATE));
  const peutModifier = useAuthStore((s) => s.can(Modules.MARKETING, Action.UPDATE));
  const peutSupprimer = useAuthStore((s) => s.can(Modules.MARKETING, Action.DELETE));
  const peutGerer = peutCreer || peutModifier || peutSupprimer;

  const { data, isLoading } = useNewsListQuery({ page, limit: 10, search });
  const { data: stats } = useNewsStatsQuery();
  const toggleMutation = useToggleNewsMutation();
  const deleteMutation = useDeleteNewsMutation();

  const items = data?.data ?? [];
  const meta = data?.meta;

  const handleDelete = (item: News) => {
    if (confirm(`Supprimer "${item.title}" ?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-4">
      <DashboardPageHeader
        mode="list"
        title="Nouveautés"
        subtitle={
          peutGerer
            ? "Tout ce que l'appli et le site affichent : bannières, annonces et offres"
            : "Bannières, annonces et offres affichées dans l'appli et sur le site"
        }
        searchConfig={{
          placeholder: "Rechercher une nouveauté...",
          buttonText: "Chercher",
          onSearch: setSearch,
          realTimeSearch: true,
        }}
        actions={
          peutCreer
            ? [
                {
                  label: "Nouvelle nouveauté",
                  onClick: () => {
                    setEditItem(null);
                    setShowForm(true);
                  },
                  variant: "primary" as const,
                },
              ]
            : []
        }
      />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4 mt-4">
          <StatCard label="Total" value={stats.total} color="bg-gray-50 text-gray-700" />
          <StatCard label="Actives" value={stats.active} color="bg-green-50 text-green-700" />
          <StatCard label="Inactives" value={stats.inactive} color="bg-red-50 text-red-600" />
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-[20px] p-4 mt-4 shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-[#F17922]" size={32} />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16">
            <Newspaper size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-sm">Aucune nouveauté</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {items.map((item) => (
                <NewsCard
                  key={item.id}
                  item={item}
                  onEdit={() => {
                    setEditItem(item);
                    setShowForm(true);
                  }}
                  onToggle={() => toggleMutation.mutate(item.id)}
                  onDelete={() => handleDelete(item)}
                  isToggling={toggleMutation.isPending}
                  peutModifier={peutModifier}
                  peutSupprimer={peutSupprimer}
                />
              ))}
            </div>

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500">
                  Page {meta.page} sur {meta.totalPages} ({meta.total} résultat{meta.total > 1 ? "s" : ""})
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-50 cursor-pointer hover:bg-gray-50"
                  >
                    Précédent
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= meta.totalPages}
                    className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-50 cursor-pointer hover:bg-gray-50"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Form Modal : ouverte seulement par les boutons Créer et Modifier */}
      {(peutCreer || peutModifier) && (
        <NewsFormModal
          isOpen={showForm}
          onClose={() => {
            setShowForm(false);
            setEditItem(null);
          }}
          editItem={editItem}
        />
      )}
    </div>
  );
}

// ── Stat Card ──
function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`rounded-xl p-4 ${color}`}>
      <p className="text-xs font-medium opacity-70">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}

// ── News Card ──
function NewsCard({
  item,
  onEdit,
  onToggle,
  onDelete,
  isToggling,
  peutModifier,
  peutSupprimer,
}: {
  item: News;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  isToggling: boolean;
  /** MARKETING UPDATE : activer, désactiver et modifier. */
  peutModifier: boolean;
  /** MARKETING DELETE : supprimer. */
  peutSupprimer: boolean;
}) {
  const imageUrl = item.imageUrl ? formatImageUrl(item.imageUrl) : null;

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden hover:border-gray-200 transition-all">
      {/* Image banner with 2.5:1 aspect ratio */}
      <div className="relative" style={{ aspectRatio: "2.5 / 1" }}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : item.pastille ? (
          // Offre affichée sans bannière : la pastille sur le fond du bloc « Offres du moment ».
          // Couleurs de l'appli, écrites en `style` : elles ne suivent pas le thème du back-office.
          <div className="w-full h-full flex items-center justify-center px-4" style={{ backgroundColor: "#1F1611" }}>
            <span
              className="rounded-lg px-3 py-1.5 text-base font-extrabold"
              style={{ backgroundColor: "#E8431F", color: "#FFFFFF", transform: "rotate(-3deg)" }}
            >
              {item.pastille}
            </span>
          </div>
        ) : (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
            <ImageIcon size={32} className="text-gray-300" />
          </div>
        )}
        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              item.isActive
                ? "bg-green-500/90 text-blanc"
                : "bg-gray-500/90 text-blanc"
            }`}
          >
            {item.isActive ? "Active" : "Inactive"}
          </span>
          {/* Publiée mais pas montrée : offre finie, coupée ou hors période (30/11). */}
          {item.isActive && item.a_l_affiche === false && (
            <span className="ml-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/90 text-blanc">
              Pas à l&apos;affiche
            </span>
          )}
        </div>
        {/* Actions (masquées sans le droit correspondant) */}
        {(peutModifier || peutSupprimer) && (
          <div className="absolute top-3 right-3 flex gap-1.5">
            {peutModifier && (
              <>
                <button
                  onClick={onToggle}
                  disabled={isToggling}
                  className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-all cursor-pointer shadow-sm"
                  title={item.isActive ? "Désactiver" : "Activer"}
                >
                  {item.isActive ? (
                    <EyeOff size={14} className="text-gray-600" />
                  ) : (
                    <Eye size={14} className="text-green-600" />
                  )}
                </button>
                <button
                  onClick={onEdit}
                  className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-all cursor-pointer shadow-sm"
                  title="Modifier"
                >
                  <Pencil size={14} className="text-blue-600" />
                </button>
              </>
            )}
            {peutSupprimer && (
              <button
                onClick={onDelete}
                className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-all cursor-pointer shadow-sm"
                title="Supprimer"
              >
                <Trash2 size={14} className="text-red-500" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm">{item.title}</h3>
        {item.content && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.content}</p>
        )}
        {/* Ce qu'elle annonce, où, et jusqu'à quand (« À la une », 30/11). */}
        {(libelleOffre(item) || (item.placements?.length ?? 0) > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            {libelleOffre(item) && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-[#F17922]">
                {libelleOffre(item)}
                {item.pastille ? ` · ${item.pastille}` : ""}
              </span>
            )}
            {(item.placements ?? []).map((emplacement) => (
              <span key={emplacement} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600">
                {EMPLACEMENTS.find((e) => e.valeur === emplacement)?.libelle ?? emplacement}
              </span>
            ))}
            {item.fin && (
              <span className="text-[11px] text-gray-500">jusqu&apos;au {dateCourte(item.fin)}</span>
            )}
          </div>
        )}
        <div className="flex items-center justify-between mt-3">
          <span className="text-[11px] text-gray-400">
            {new Intl.DateTimeFormat("fr-FR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(item.createdAt))}
          </span>
          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[11px] text-blue-500 hover:underline"
            >
              <ExternalLink size={11} />
              Lien
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
