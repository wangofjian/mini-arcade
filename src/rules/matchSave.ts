/** 对局本机存档：localStorage 保存整局状态；损坏、版本不符或校验失败时返回 null，由游戏回到新局。 */

import { safeLocalStorage, type StorageLike } from './progressSave';

export const MATCH_SAVE_VERSION = 1;

export function readMatchSave<T>(
  key: string,
  validate: (data: unknown) => T | null,
  storage?: StorageLike | null,
): T | null {
  const store = storage === undefined ? safeLocalStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (raw == null || raw === '') return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const env = parsed as { v?: unknown; data?: unknown };
    if (env.v !== MATCH_SAVE_VERSION) return null;
    return validate(env.data);
  } catch {
    return null;
  }
}

/** 写入失败（禁用、配额）时返回 false，不影响继续游戏。 */
export function writeMatchSave(key: string, data: unknown, storage?: StorageLike | null): boolean {
  const store = storage === undefined ? safeLocalStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify({ v: MATCH_SAVE_VERSION, data }));
    return true;
  } catch {
    return false;
  }
}

export function clearMatchSave(key: string, storage?: StorageLike | null): void {
  const store = storage === undefined ? safeLocalStorage() : storage;
  if (!store) return;
  try {
    (store as StorageLike & { removeItem?: (k: string) => void }).removeItem?.(key);
  } catch {
    /* ignore */
  }
}

// ---------- 通用校验小工具 ----------

export function isObj(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

export function isInt(x: unknown, min = -1e15, max = 1e15): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
}

export function isNum(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

export function isStr(x: unknown, maxLen = 400): x is string {
  return typeof x === 'string' && x.length <= maxLen;
}

export function isBool(x: unknown): x is boolean {
  return typeof x === 'boolean';
}

export function oneOf<T extends string | number>(x: unknown, values: readonly T[]): x is T {
  return (values as readonly unknown[]).includes(x);
}

export function isArr(x: unknown, check: (v: unknown) => boolean, maxLen = 500, minLen = 0): x is unknown[] {
  return Array.isArray(x) && x.length >= minLen && x.length <= maxLen && x.every(check);
}

export function isStrArr(x: unknown, maxLen = 500): x is string[] {
  return isArr(x, (v) => isStr(v, 2000), maxLen);
}

export function intOrNull(x: unknown, min = -1e15, max = 1e15): boolean {
  return x === null || isInt(x, min, max);
}
