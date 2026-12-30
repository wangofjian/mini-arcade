/** 大厅收藏与最近玩过：只存本机 localStorage，损坏时回退为空。 */

import { safeLocalStorage, type StorageLike } from './progressSave';

export const FAVORITES_KEY = 'mini-arcade-favorites';
export const RECENT_KEY = 'mini-arcade-recent';
export const RECENT_LIMIT = 8;

export type HallPrefs = { favorites: string[]; recent: string[] };

function cleanSlugs(raw: unknown, known: ReadonlySet<string> | null, limit: number): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string') continue;
    if (known && !known.has(v)) continue;
    if (out.includes(v)) continue;
    out.push(v);
    if (out.length >= limit) break;
  }
  return out;
}

export function parseSlugList(raw: string | null, known: ReadonlySet<string> | null, limit: number): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    const list = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { slugs?: unknown }).slugs
      : parsed;
    return cleanSlugs(list, known, limit);
  } catch {
    return [];
  }
}

export function loadHallPrefs(known: ReadonlySet<string> | null, storage?: StorageLike | null): HallPrefs {
  const store = storage === undefined ? safeLocalStorage() : storage;
  if (!store) return { favorites: [], recent: [] };
  try {
    return {
      favorites: parseSlugList(store.getItem(FAVORITES_KEY), known, 500),
      recent: parseSlugList(store.getItem(RECENT_KEY), known, RECENT_LIMIT),
    };
  } catch {
    return { favorites: [], recent: [] };
  }
}

function writeList(key: string, slugs: string[], storage?: StorageLike | null): void {
  const store = storage === undefined ? safeLocalStorage() : storage;
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify({ v: 1, slugs }));
  } catch {
    /* 写入失败时仅本次会话内有效 */
  }
}

export function saveFavorites(slugs: string[], storage?: StorageLike | null): void {
  writeList(FAVORITES_KEY, slugs, storage);
}

export function saveRecent(slugs: string[], storage?: StorageLike | null): void {
  writeList(RECENT_KEY, slugs, storage);
}

export function toggleFavorite(favorites: string[], slug: string): string[] {
  return favorites.includes(slug) ? favorites.filter((s) => s !== slug) : [slug, ...favorites];
}

export function pushRecent(recent: string[], slug: string, limit = RECENT_LIMIT): string[] {
  return [slug, ...recent.filter((s) => s !== slug)].slice(0, limit);
}

/** 搜索：按名称、简介、提示与 slug 匹配；忽略大小写与空白，多个词需全部命中。 */
export function matchesQuery(
  game: { slug: string; title: string; site?: string; tip?: string },
  query: string,
): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const hay = (game.title + ' ' + (game.site ?? '') + ' ' + (game.tip ?? '') + ' ' + game.slug)
    .toLowerCase()
    .replace(/\s+/g, '');
  return terms.every((t) => hay.includes(t.replace(/\s+/g, '')));
}
