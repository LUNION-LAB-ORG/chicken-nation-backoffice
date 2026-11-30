"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  Pencil,
  Trash2,
  Copy,
  Tag,
  Percent,
  DollarSign,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { usePromoCodesQuery, usePromoCodeStatsQuery } from "../../../../features/promo_code/queries/promo-code.queries";
import {
  useCreatePromoCodeMutation,
  useUpdatePromoCodeMutation,
  useDeletePromoCodeMutation,
  useTogglePromoCodeMutation,
} from "../../../../features/promo_code/queries/promo-code.mutations";
import type {
  PromoCode,
  PromoCodeQuery,
  CreatePromoCodeDto,
  DiscountType,
  TargetType,
} from "../../../../features/promo_code/types/promo-code.types";
import ProductTargetSelector from "@/components/gestion/Promos/ProductTargetSelector";
import DashboardPageHeader from "@/components/ui/DashboardPageHeader";
import PromoCodeDetail from "./PromoCodeDetail";
import { ApercuAffichageOffre, BlocAffichageOffre, avecApercu } from "../Nouveautes/BlocAffichageOffre";
import { useAffichageOffre } from "../Nouveautes/useAffichageOffre";
import PuceAffichage from "../Nouveautes/PuceAffichage";
import { useToutesLesNouveautesQuery } from "../../../../features/news/queries/news.query";
import { affichagesParOffre, pastilleCode, phraseCode, titreCode } from "../../../../features/news/utils/affichage-offre";
import { useAuthStore } from "../../../../features/users/hook/authStore";
import { Action, Modules } from "../../../../features/users/types/auth.type";
import { getAllMenus } from "@/services/menuService";
import { getAllCategories, type Category } from "@/services/categoryService";
import type { MenuItem } from "@/types";

// --- Helpers ---

const formatFCFA = (amount: number | null | undefined) => {
  if (amount === null || amount === undefined) return "-";
  return new Intl.NumberFormat("fr-FR").format(amount) + " FCFA";
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getPromoStatus = (promo: PromoCode): "active" | "inactive" | "expired" => {
  if (!promo.is_active) return "inactive";
  if (new Date(promo.expiration_date) < new Date()) return "expired";
  return "active";
};

const statusConfig = {
  active: { label: "Actif", bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500" },
  inactive: { label: "Inactif", bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" },
  expired: { label: "Expiré", bg: "bg-red-100", text: "text-red-700", dot: "bg-red-500" },
};

const discountTypeLabels: Record<DiscountType, string> = {
  PERCENTAGE: "Pourcentage",
  FIXED_AMOUNT: "Montant fixe",
  BUY_X_GET_Y: "Achetez X obtenez Y",
};

const generateRandomCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// --- StatusBadge ---

function StatusBadge({ promo }: { promo: PromoCode }) {
  const status = getPromoStatus(promo);
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

// --- Delete Confirm Modal ---

function DeleteConfirmModal({
  promo,
  onConfirm,
  onCancel,
  isLoading,
}: {
  promo: PromoCode;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Supprimer le code promo</h3>
        <p className="text-gray-600 mb-1">
          Voulez-vous vraiment supprimer le code <strong>{promo.code}</strong> ?
        </p>
        <p className="text-sm text-gray-500 mb-6">Cette action est irréversible.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-blanc bg-red-600 rounded-lg hover:bg-red-700 dark:hover:bg-red-500 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Suppression..." : "Supprimer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Create/Edit Modal ---

type ProductTarget = "all" | "specific" | "categories";

const targetTypeToProductTarget = (t: TargetType): ProductTarget => {
  if (t === "SPECIFIC_PRODUCTS") return "specific";
  if (t === "CATEGORIES") return "categories";
  return "all";
};

const productTargetToTargetType = (t: ProductTarget): TargetType => {
  if (t === "specific") return "SPECIFIC_PRODUCTS";
  if (t === "categories") return "CATEGORIES";
  return "ALL_PRODUCTS";
};

interface PromoCodeFormData {
  code: string;
  description: string;
  discount_type: DiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | undefined;
  max_usage: number | undefined;
  max_usage_per_user: number;
  start_date: string;
  expiration_date: string;
  is_active: boolean;
  /** Code que la vitrine « À la une » peut montrer à tous (30/11). */
  is_public: boolean;
  restaurant_ids: string[];
  product_target: ProductTarget;
  selected_dish_ids: string[];
  selected_category_ids: string[];
}

const defaultFormData: PromoCodeFormData = {
  code: "",
  description: "",
  discount_type: "PERCENTAGE",
  discount_value: 0,
  min_order_amount: 0,
  max_discount_amount: undefined,
  max_usage: undefined,
  max_usage_per_user: 1,
  start_date: new Date().toISOString().slice(0, 16),
  expiration_date: "",
  is_active: true,
  is_public: false,
  restaurant_ids: [],
  product_target: "all",
  selected_dish_ids: [],
  selected_category_ids: [],
};

function PromoCodeFormModal({
  promo,
  onClose,
  onSubmit,
  isLoading,
}: {
  promo: PromoCode | null;
  onClose: () => void;
  /** Enregistre le code et le rend : son identifiant sert à enregistrer son affichage. */
  onSubmit: (data: CreatePromoCodeDto) => Promise<PromoCode>;
  isLoading: boolean;
}) {
  const [form, setForm] = useState<PromoCodeFormData>(() => {
    if (promo) {
      return {
        code: promo.code,
        description: promo.description || "",
        discount_type: promo.discount_type,
        discount_value: promo.discount_value,
        min_order_amount: promo.min_order_amount ?? 0,
        max_discount_amount: promo.max_discount_amount ?? undefined,
        max_usage: promo.max_usage ?? undefined,
        max_usage_per_user: promo.max_usage_per_user ?? 1,
        start_date: new Date(promo.start_date).toISOString().slice(0, 16),
        expiration_date: new Date(promo.expiration_date).toISOString().slice(0, 16),
        is_active: promo.is_active,
        is_public: promo.is_public ?? false,
        restaurant_ids: promo.restaurant_ids,
        product_target: targetTypeToProductTarget(promo.target_type ?? "ALL_PRODUCTS"),
        selected_dish_ids: (promo.promo_code_targeted_dishes ?? []).map((t) => t.dish_id),
        selected_category_ids: (promo.promo_code_targeted_categories ?? []).map(
          (t) => t.category_id,
        ),
      };
    }
    return { ...defaultFormData };
  });

  // Chargement menus + catégories (mêmes services que CreatePromo dans Promos)
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      try {
        setLoadingMenus(true);
        setLoadingCategories(true);
        const [menuData, categoryData] = await Promise.all([
          getAllMenus({ page: 1, limit: 100 }),
          getAllCategories(),
        ]);
        if (cancelled) return;
        setMenus(menuData.filter((m) => m.isAvailable) as unknown as MenuItem[]);
        setCategories(categoryData);
      } catch (error) {
        if (cancelled) return;
        console.error("Erreur lors du chargement des plats/catégories:", error);
        setMenus([]);
        setCategories([]);
      } finally {
        if (cancelled) return;
        setLoadingMenus(false);
        setLoadingCategories(false);
      }
    };
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Affichage sur l'appli et le site (30/11) : réglé ici, enregistré avec le code.
  // Le titre et la phrase proposés suivent la remise saisie plus haut.
  const textesAffichage = useMemo(
    () => ({
      titre: titreCode({ discount_type: form.discount_type, discount_value: form.discount_value || 0 }, form.product_target),
      phrase: phraseCode(form.code),
    }),
    [form.discount_type, form.discount_value, form.product_target, form.code],
  );
  const affichage = useAffichageOffre({
    type: "PROMO_CODE",
    offreId: promo?.id ?? null,
    publieAuDepart: promo?.is_public ?? false,
    textes: textesAffichage,
  });
  const offreApercu = useMemo(
    () => ({
      pastille: pastilleCode({ discount_type: form.discount_type, discount_value: form.discount_value || 0 }),
      code: form.code.trim() || null,
      fin: form.expiration_date ? new Date(form.expiration_date).toISOString() : null,
    }),
    [form.discount_type, form.discount_value, form.code, form.expiration_date],
  );
  const large = avecApercu(affichage);
  const [envoi, setEnvoi] = useState(false);
  const occupe = isLoading || envoi;

  // Helpers ProductTargetSelector
  const handleMenuToggle = (menuId: string) => {
    setForm((prev) => ({
      ...prev,
      selected_dish_ids: prev.selected_dish_ids.includes(menuId)
        ? prev.selected_dish_ids.filter((id) => id !== menuId)
        : [...prev.selected_dish_ids, menuId],
    }));
  };

  const handleCategoryToggle = (categoryId: string) => {
    setForm((prev) => ({
      ...prev,
      selected_category_ids: prev.selected_category_ids.includes(categoryId)
        ? prev.selected_category_ids.filter((id) => id !== categoryId)
        : [...prev.selected_category_ids, categoryId],
    }));
  };

  const handleSelectAllMenus = () => {
    setForm((prev) => ({
      ...prev,
      selected_dish_ids:
        prev.selected_dish_ids.length === menus.length ? [] : menus.map((m) => m.id),
    }));
  };

  const handleSelectAllCategories = () => {
    setForm((prev) => ({
      ...prev,
      selected_category_ids:
        prev.selected_category_ids.length === categories.length
          ? []
          : categories.map((c) => c.id),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (occupe) return;

    if (!form.code.trim()) {
      toast.error("Le code est requis");
      return;
    }
    if (form.discount_value <= 0) {
      toast.error("La valeur de réduction doit être supérieure à 0");
      return;
    }
    if (form.discount_type === "PERCENTAGE" && form.discount_value > 100) {
      toast.error("Le pourcentage ne peut pas dépasser 100%");
      return;
    }
    if (!form.start_date || !form.expiration_date) {
      toast.error("Les dates de début et d'expiration sont requises");
      return;
    }
    if (new Date(form.expiration_date) <= new Date(form.start_date)) {
      toast.error("La date d'expiration doit être après la date de début");
      return;
    }

    // Validation du ciblage
    if (form.product_target === "specific" && form.selected_dish_ids.length === 0) {
      toast.error("Sélectionnez au moins un plat pour le ciblage spécifique");
      return;
    }
    if (form.product_target === "categories" && form.selected_category_ids.length === 0) {
      toast.error("Sélectionnez au moins une catégorie pour le ciblage par catégorie");
      return;
    }

    const problemeAffichage = affichage.erreur();
    if (problemeAffichage) {
      toast.error(problemeAffichage);
      return;
    }

    const targetType = productTargetToTargetType(form.product_target);

    const dto: CreatePromoCodeDto = {
      code: form.code.toUpperCase().trim(),
      description: form.description || undefined,
      discount_type: form.discount_type,
      discount_value: form.discount_value,
      min_order_amount: form.min_order_amount || undefined,
      max_discount_amount: form.max_discount_amount || undefined,
      max_usage: form.max_usage || undefined,
      max_usage_per_user: form.max_usage_per_user || 1,
      start_date: new Date(form.start_date).toISOString(),
      expiration_date: new Date(form.expiration_date).toISOString(),
      is_active: form.is_active,
      // Publié = affiché : la coche du bloc d'affichage. Sans le droit
      // Marketing, la valeur déjà enregistrée est gardée telle quelle.
      is_public: affichage.disponible ? affichage.publie : form.is_public,
      restaurant_ids: form.restaurant_ids.length > 0 ? form.restaurant_ids : undefined,
      target_type: targetType,
      // En édition / création, on envoie toujours les listes pour que le backend
      // synchronise correctement les liaisons (replace pattern).
      targeted_dish_ids:
        targetType === "SPECIFIC_PRODUCTS" ? form.selected_dish_ids : [],
      targeted_category_ids:
        targetType === "CATEGORIES" ? form.selected_category_ids : [],
    };

    // Le code d'abord (le serveur n'annonce qu'un code « à publier »), puis son affichage.
    setEnvoi(true);
    try {
      let enregistre: PromoCode;
      try {
        enregistre = await onSubmit(dto);
      } catch {
        return; // l'erreur est déjà affichée par l'enregistrement du code
      }
      try {
        await affichage.enregistrer(enregistre.id);
      } catch (erreur) {
        const detail = erreur instanceof Error ? erreur.message : "";
        toast.error(
          `Le code est enregistré, mais pas son affichage${detail ? ` : ${detail}` : "."}${promo ? "" : " Rouvrez le code pour réessayer."}`,
        );
        // En modification, la fenêtre reste ouverte pour réessayer ; un code
        // tout juste créé ne doit pas être créé une seconde fois.
        if (promo) return;
      }
      onClose();
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 overflow-y-auto py-8">
      <div className={`bg-white rounded-xl shadow-xl w-full mx-4 transition-[max-width] ${large ? "max-w-5xl" : "max-w-2xl"}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {promo ? "Modifier le code promo" : "Nouveau code promo"}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto">
          <div className={`p-6 ${large ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
          <div className="space-y-5 min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Le code</h3>
          {/* Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Code promotionnel</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="Ex: PROMO2026"
                className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent font-mono tracking-wider"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, code: generateRandomCode() })}
                className="shrink-0 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors flex items-center gap-1.5"
                title="Générer un code aléatoire"
              >
                <Sparkles size={16} />
                Générer
              </button>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description (optionnel)</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              placeholder="Description du code promo..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent resize-none"
            />
          </div>

          <div className="border-t border-gray-100" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">La réduction</h3>
          {/* Discount type & value */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Type de réduction</label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as DiscountType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent bg-white"
              >
                <option value="PERCENTAGE">Pourcentage (%)</option>
                <option value="FIXED_AMOUNT">Montant fixe (FCFA)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Valeur {form.discount_type === "PERCENTAGE" ? "(%)" : "(FCFA)"}
              </label>
              <input
                type="number"
                value={form.discount_value || ""}
                onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
                min={0}
                max={form.discount_type === "PERCENTAGE" ? 100 : undefined}
                step={form.discount_type === "PERCENTAGE" ? 1 : 100}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
          </div>

          {/* Min order & max discount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Montant min. commande (FCFA)</label>
              <input
                type="number"
                value={form.min_order_amount || ""}
                onChange={(e) => setForm({ ...form, min_order_amount: Number(e.target.value) })}
                min={0}
                step={100}
                placeholder="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
            {form.discount_type === "PERCENTAGE" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Plafond réduction (FCFA)</label>
                <input
                  type="number"
                  value={form.max_discount_amount ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      max_discount_amount: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  min={0}
                  step={100}
                  placeholder="Illimité"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
                />
              </div>
            )}
          </div>

          <div className="border-t border-gray-100" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Limites et période</h3>
          {/* Usage limits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Utilisations max. (global)</label>
              <input
                type="number"
                value={form.max_usage ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    max_usage: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                min={1}
                placeholder="Illimité"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Utilisations max. par client</label>
              <input
                type="number"
                value={form.max_usage_per_user || ""}
                onChange={(e) => setForm({ ...form, max_usage_per_user: Number(e.target.value) })}
                min={1}
                placeholder="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Date de début</label>
              <input
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Date d'expiration</label>
              <input
                type="datetime-local"
                value={form.expiration_date}
                onChange={(e) => setForm({ ...form, expiration_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
              />
            </div>
          </div>

          {/* Product targeting (parité avec module Promotion) */}
          <div className="pt-2 border-t border-gray-100">
            <ProductTargetSelector
              activeProductTarget={form.product_target}
              onProductTargetChange={(target) =>
                setForm((prev) => ({ ...prev, product_target: target }))
              }
              menus={menus}
              categories={categories}
              loadingMenus={loadingMenus}
              loadingCategories={loadingCategories}
              selectedMenus={form.selected_dish_ids}
              selectedCategories={form.selected_category_ids}
              onMenuToggle={handleMenuToggle}
              onCategoryToggle={handleCategoryToggle}
              onSelectAllMenus={handleSelectAllMenus}
              onSelectAllCategories={handleSelectAllCategories}
              getSelectedItemsDisplay={() => null}
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setForm({ ...form, is_active: !form.is_active })}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                form.is_active ? "bg-[#F17922]" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  form.is_active ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
            <span className="text-sm text-gray-700">
              {form.is_active ? "Actif" : "Inactif"}
            </span>
          </div>

          <div className="border-t border-gray-100" />
          {/* Affichage sur l'appli et le site : réglé ici, plus dans Nouveautés (30/11) */}
          <BlocAffichageOffre affichage={affichage} />
          </div>

          {large && (
            <div className="lg:sticky lg:top-0 lg:self-start">
              <ApercuAffichageOffre affichage={affichage} offre={offreApercu} />
            </div>
          )}
          </div>
        </form>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            disabled={occupe}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit as any}
            disabled={occupe}
            className="px-4 py-2 text-sm font-medium text-blanc bg-[#F17922] rounded-lg hover:bg-[#d96810] transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {occupe && <RefreshCw size={14} className="animate-spin" />}
            {promo ? "Mettre à jour" : "Créer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Main Component ---

export default function CodesPromo() {
  const [query, setQuery] = useState<PromoCodeQuery>({
    page: 1,
    limit: 10,
    sortBy: "created_at",
    sortOrder: "desc",
  });
  const [searchInput, setSearchInput] = useState("");
  const [filterActive, setFilterActive] = useState<"all" | "active" | "inactive">("all");
  const [filterType, setFilterType] = useState<DiscountType | "all">("all");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);
  const [deletingPromo, setDeletingPromo] = useState<PromoCode | null>(null);
  const [viewingPromo, setViewingPromo] = useState<PromoCode | null>(null);

  // Mêmes droits que le serveur (/promo-code) : PROMOTIONS CREATE, UPDATE
  // (modifier, activer, désactiver) et DELETE.
  const peutCreer = useAuthStore((s) => s.can(Modules.PROMOTIONS, Action.CREATE));
  const peutModifier = useAuthStore((s) => s.can(Modules.PROMOTIONS, Action.UPDATE));
  const peutSupprimer = useAuthStore((s) => s.can(Modules.PROMOTIONS, Action.DELETE));

  // Ce que les clients voient de chaque code (30/11) : lu avec le droit Marketing.
  const peutLireAffichage = useAuthStore((s) => s.can(Modules.MARKETING, Action.READ));
  const { data: nouveautes } = useToutesLesNouveautesQuery(peutLireAffichage);
  const affichages = useMemo(() => affichagesParOffre(nouveautes, "PROMO_CODE"), [nouveautes]);

  // Build query based on filters
  const effectiveQuery = useMemo<PromoCodeQuery>(() => {
    const q: PromoCodeQuery = { ...query };
    if (searchInput.trim()) q.code = searchInput.trim();
    if (filterActive === "active") q.is_active = true;
    if (filterActive === "inactive") q.is_active = false;
    if (filterType !== "all") q.discount_type = filterType;
    return q;
  }, [query, searchInput, filterActive, filterType]);

  const { data: promoCodesData, isLoading, isFetching } = usePromoCodesQuery(effectiveQuery);
  const { data: stats } = usePromoCodeStatsQuery();

  const createMutation = useCreatePromoCodeMutation();
  const updateMutation = useUpdatePromoCodeMutation();
  const deleteMutation = useDeletePromoCodeMutation();
  const toggleMutation = useTogglePromoCodeMutation();

  const promoCodes = promoCodesData?.data ?? [];
  const meta = promoCodesData?.meta;

  // La fenêtre enregistre le code, puis son affichage, et se ferme elle-même.
  const handleCreate = useCallback(
    (data: CreatePromoCodeDto) => createMutation.mutateAsync(data),
    [createMutation],
  );

  const handleUpdate = useCallback(
    (data: CreatePromoCodeDto) => {
      if (!editingPromo) return Promise.reject(new Error("Aucun code en modification"));
      return updateMutation.mutateAsync({ id: editingPromo.id, data });
    },
    [editingPromo, updateMutation],
  );

  const handleDelete = useCallback(() => {
    if (!deletingPromo) return;
    deleteMutation.mutate(deletingPromo.id, {
      onSuccess: () => setDeletingPromo(null),
    });
  }, [deletingPromo, deleteMutation]);

  const handleCopyCode = useCallback((code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Code "${code}" copié`);
  }, []);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setQuery((prev) => ({ ...prev, page: newPage }));
    },
    [],
  );

  // ===== Vue détail d'un code promo (KPIs, graphiques, commandes) =====
  if (viewingPromo) {
    return (
      <>
        <PromoCodeDetail
          promo={viewingPromo}
          onBack={() => setViewingPromo(null)}
          onEdit={peutModifier ? (p) => setEditingPromo(p) : undefined}
        />
        {peutModifier && editingPromo && (
          <PromoCodeFormModal
            promo={editingPromo}
            onClose={() => setEditingPromo(null)}
            onSubmit={handleUpdate}
            isLoading={updateMutation.isPending}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex-1 px-4 pt-4 pb-10 space-y-5">
      {/* Header (aligné sur la page Commandes) */}
      <DashboardPageHeader
        mode="list"
        title="Codes promo"
        subtitle="Gérez vos codes promotionnels"
        searchConfig={{
          placeholder: "Rechercher un code...",
          value: searchInput,
          realTimeSearch: true,
          onSearch: (v: string) => {
            setSearchInput(v);
            setQuery((prev) => ({ ...prev, page: 1 }));
          },
        }}
        actions={
          peutCreer
            ? [
                {
                  label: "Nouveau code",
                  onClick: () => setShowCreateModal(true),
                  variant: "primary" as const,
                  icon: Plus,
                },
              ]
            : []
        }
      />

      {/* Stats rapides */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span>{stats?.activeCount ?? 0} actifs</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <Tag size={14} />
          <span>{stats?.totalUsage ?? 0} utilisations</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Active filter */}
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {(["all", "active", "inactive"] as const).map((val) => (
            <button
              key={val}
              onClick={() => {
                setFilterActive(val);
                setQuery((prev) => ({ ...prev, page: 1 }));
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filterActive === val
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {val === "all" ? "Tous" : val === "active" ? "Actifs" : "Inactifs"}
            </button>
          ))}
        </div>

        {/* Type filter */}
        <select
          value={filterType}
          onChange={(e) => {
            setFilterType(e.target.value as DiscountType | "all");
            setQuery((prev) => ({ ...prev, page: 1 }));
          }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F17922] focus:border-transparent"
        >
          <option value="all">Tous les types</option>
          <option value="PERCENTAGE">Pourcentage</option>
          <option value="FIXED_AMOUNT">Montant fixe</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">
                  Description
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Réduction
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                  Min. commande
                </th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Utilisations
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                  Période
                </th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-gray-500">
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Chargement...</span>
                    </div>
                  </td>
                </tr>
              ) : promoCodes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Tag size={32} />
                      <p className="text-sm">Aucun code promo trouvé</p>
                    </div>
                  </td>
                </tr>
              ) : (
                promoCodes.map((promo) => (
                  <tr
                    key={promo.id}
                    onClick={() => setViewingPromo(promo)}
                    title="Voir les statistiques du code"
                    className={`hover:bg-gray-50/50 transition-colors cursor-pointer ${
                      isFetching ? "opacity-60" : ""
                    }`}
                  >
                    {/* Code */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-sm text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                          {promo.code}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCode(promo.code);
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                          title="Copier le code"
                        >
                          <Copy size={14} className="text-gray-400" />
                        </button>
                      </div>
                      {/* Badge ciblage produits, et ce que les clients en voient */}
                      <div className="mt-1 flex flex-wrap gap-1 empty:hidden">
                        {promo.target_type && promo.target_type !== "ALL_PRODUCTS" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-orange-700 bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded">
                            {promo.target_type === "SPECIFIC_PRODUCTS"
                              ? `${promo.promo_code_targeted_dishes?.length ?? 0} plat${(promo.promo_code_targeted_dishes?.length ?? 0) > 1 ? "s" : ""}`
                              : `${promo.promo_code_targeted_categories?.length ?? 0} catégorie${(promo.promo_code_targeted_categories?.length ?? 0) > 1 ? "s" : ""}`}
                          </span>
                        )}
                        {peutLireAffichage && (
                          <PuceAffichage
                            nouveaute={promo.is_public ? affichages.get(promo.id) : null}
                            publieSansAffichage={!!promo.is_public && !!nouveautes}
                          />
                        )}
                      </div>
                    </td>

                    {/* Description */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-sm text-gray-600 line-clamp-1">
                        {promo.description || "-"}
                      </span>
                    </td>

                    {/* Discount */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {promo.discount_type === "PERCENTAGE" ? (
                          <Percent size={14} className="text-blue-500" />
                        ) : (
                          <DollarSign size={14} className="text-green-500" />
                        )}
                        <span className="text-sm font-medium text-gray-900">
                          {promo.discount_type === "PERCENTAGE"
                            ? `${promo.discount_value}%`
                            : formatFCFA(promo.discount_value)}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400">
                        {discountTypeLabels[promo.discount_type]}
                      </span>
                    </td>

                    {/* Min order */}
                    <td className="px-4 py-3 text-sm text-gray-600 hidden lg:table-cell">
                      {promo.min_order_amount ? formatFCFA(promo.min_order_amount) : "-"}
                    </td>

                    {/* Usage */}
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-medium text-gray-900">
                        {promo.usage_count}
                      </span>
                      <span className="text-sm text-gray-400">
                        /{promo.max_usage ?? "\u221E"}
                      </span>
                    </td>

                    {/* Period */}
                    <td className="px-4 py-3 hidden xl:table-cell">
                      <div className="text-xs text-gray-600">
                        <div>{formatDate(promo.start_date)}</div>
                        <div className="text-gray-400">au {formatDate(promo.expiration_date)}</div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 text-center">
                      <StatusBadge promo={promo} />
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingPromo(promo);
                          }}
                          className="p-1.5 hover:bg-orange-50 rounded-lg transition-colors"
                          title="Statistiques d'utilisation"
                        >
                          <BarChart3 size={16} className="text-[#F17922]" />
                        </button>
                        {peutModifier && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMutation.mutate(promo.id);
                            }}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                            title={promo.is_active ? "Désactiver" : "Activer"}
                          >
                            {promo.is_active ? (
                              <ToggleRight size={18} className="text-green-600" />
                            ) : (
                              <ToggleLeft size={18} className="text-gray-400" />
                            )}
                          </button>
                        )}
                        {peutModifier && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingPromo(promo);
                            }}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <Pencil size={16} className="text-gray-500" />
                          </button>
                        )}
                        {peutSupprimer && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingPromo(promo);
                            }}
                            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 size={16} className="text-red-500" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50/50">
            <span className="text-sm text-gray-600">
              {meta.total} résultat{meta.total > 1 ? "s" : ""} - Page {meta.page} sur{" "}
              {meta.totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(meta.page - 1)}
                disabled={meta.page <= 1}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: Math.min(meta.totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (meta.totalPages <= 5) {
                  pageNum = i + 1;
                } else if (meta.page <= 3) {
                  pageNum = i + 1;
                } else if (meta.page >= meta.totalPages - 2) {
                  pageNum = meta.totalPages - 4 + i;
                } else {
                  pageNum = meta.page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      pageNum === meta.page
                        ? "bg-[#F17922] text-blanc"
                        : "hover:bg-gray-200 text-gray-600"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => handlePageChange(meta.page + 1)}
                disabled={meta.page >= meta.totalPages}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {peutCreer && showCreateModal && (
        <PromoCodeFormModal
          promo={null}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          isLoading={createMutation.isPending}
        />
      )}

      {peutModifier && editingPromo && (
        <PromoCodeFormModal
          promo={editingPromo}
          onClose={() => setEditingPromo(null)}
          onSubmit={handleUpdate}
          isLoading={updateMutation.isPending}
        />
      )}

      {peutSupprimer && deletingPromo && (
        <DeleteConfirmModal
          promo={deletingPromo}
          onConfirm={handleDelete}
          onCancel={() => setDeletingPromo(null)}
          isLoading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
