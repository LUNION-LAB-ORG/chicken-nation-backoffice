import { api } from "@/services/api";
import type {
  News,
  NewsListResponse,
  NewsStats,
  NewsQueryParams,
  OffresAnnoncables,
} from "../types/news.types";

const BASE = "/marketing/admin/news";

function qs(params: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.length ? `?${parts.join("&")}` : "";
}

export async function listNews(
  query: NewsQueryParams = {}
): Promise<NewsListResponse> {
  return api.get(`${BASE}${qs(query)}`);
}

/** Au-delà, on s'arrête : dix pages de cent couvrent des années d'annonces. */
const PAGES_MAX = 10;

/**
 * TOUTES les nouveautés, page après page (30/11) : les fiches des codes promo
 * et des offres de livraison y cherchent leur affichage, sans route de plus.
 */
export async function listAllNews(): Promise<News[]> {
  const premiere = await listNews({ page: 1, limit: 100 });
  const toutes = [...premiere.data];
  const pages = Math.min(premiere.meta?.totalPages ?? 1, PAGES_MAX);
  for (let page = 2; page <= pages; page += 1) {
    toutes.push(...(await listNews({ page, limit: 100 })).data);
  }
  return toutes;
}

export async function getNews(id: string): Promise<News> {
  return api.get<News>(`${BASE}/${id}`);
}

export async function getNewsStats(): Promise<NewsStats> {
  return api.get<NewsStats>(`${BASE}/stats`);
}

export async function createNews(formData: FormData): Promise<{ success: boolean; data: News }> {
  return api.post(`${BASE}`, formData);
}

export async function updateNews(
  id: string,
  formData: FormData
): Promise<{ success: boolean; data: News }> {
  return api.patch(`${BASE}/${id}`, formData);
}

export async function toggleNewsActive(
  id: string
): Promise<{ success: boolean; data: News }> {
  return api.patch(`${BASE}/${id}/toggle-active`, {});
}

export async function deleteNews(
  id: string
): Promise<{ success: boolean }> {
  return api.delete(`${BASE}/${id}`);
}

/** Offres qu'une nouveauté peut annoncer : codes promo publics, offres de livraison, jeu, plats en promotion. */
export async function getOffresAnnoncables(): Promise<OffresAnnoncables> {
  return api.get<OffresAnnoncables>(`${BASE}/offres`);
}
