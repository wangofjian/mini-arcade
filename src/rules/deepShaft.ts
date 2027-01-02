/** 是男人就下100层：平台上升，左右走位往下踩，顶部有刺，掉出结束。 */
import { isInt, isObj, readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';

export const DS_SAVE_KEY = 'deep-shaft-save';
export const DS_W = 320;
export const DS_H = 520;
export const DS_PLAYER_W = 28;
export const DS_PLAYER_H = 32;

export type DsPlatKind = 'normal' | 'beltL' | 'beltR' | 'spring' | 'spike' | 'narrow';
export type DsPlat = { id: number; x: number; y: number; w: number; kind: DsPlatKind };
export type DsMode = 'ready' | 'play' | 'over' | 'paused';
export type DsState = {
  mode: DsMode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  best: number;
  plats: DsPlat[];
  nextId: number;
  seed: number;
  left: boolean;
  right: boolean;
  t: number;
  scroll: number;
};

function rnd(seed: number) {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

const KINDS: DsPlatKind[] = ['normal', 'normal', 'beltL', 'beltR', 'spring', 'spike', 'narrow', 'normal'];

export function parseDsSave(raw: unknown): { best: number } | null {
  if (!isObj(raw) || !isInt(raw.best, 0, 1e9)) return null;
  return { best: raw.best };
}
export function loadDsSave(storage?: StorageLike | null) {
  return readMatchSave(DS_SAVE_KEY, parseDsSave, storage) ?? { best: 0 };
}
export function saveDsBest(best: number, storage?: StorageLike | null) {
  const cur = loadDsSave(storage);
  writeMatchSave(DS_SAVE_KEY, { best: Math.max(cur.best, Math.floor(best)) }, storage);
}

function makePlat(id: number, y: number, seed: number, floor: number): { plat: DsPlat; seed: number } {
  let s = seed;
  let r = rnd(s); s = r.seed;
  const kind = floor < 3 ? 'normal' : KINDS[Math.floor(r.value * KINDS.length)];
  const w = kind === 'narrow' ? 48 : kind === 'spring' ? 56 : 78;
  r = rnd(s); s = r.seed;
  const x = 10 + r.value * (DS_W - w - 20);
  return { plat: { id, x, y, w, kind }, seed: s };
}

export function createDsState(best = 0, seed = 7): DsState {
  const plats: DsPlat[] = [];
  let s = seed;
  let id = 1;
  for (let i = 0; i < 8; i++) {
    const m = makePlat(id++, 120 + i * 70, s, i);
    s = m.seed;
    plats.push(m.plat);
  }
  const start = plats[0];
  return {
    mode: 'ready',
    x: start.x + start.w / 2 - DS_PLAYER_W / 2,
    y: start.y - DS_PLAYER_H,
    vx: 0,
    vy: 0,
    floor: 0,
    best,
    plats,
    nextId: id,
    seed: s,
    left: false,
    right: false,
    t: 0,
    scroll: 0,
  };
}

export function setDsInput(s: DsState, left: boolean, right: boolean): DsState {
  return { ...s, left, right };
}

export function startDs(s: DsState): DsState {
  if (s.mode === 'over') return { ...createDsState(s.best, s.seed + 3), mode: 'play' };
  if (s.mode === 'ready') return { ...s, mode: 'play' };
  return s;
}

export function toggleDsPause(s: DsState): DsState {
  if (s.mode === 'play') return { ...s, mode: 'paused' };
  if (s.mode === 'paused') return { ...s, mode: 'play' };
  return s;
}

export function stepDs(s: DsState, dt: number): DsState {
  if (s.mode !== 'play') return { ...s, t: s.t + dt };
  const rise = 55 + Math.min(s.floor, 40) * 1.2;
  let plats = s.plats.map((p) => ({ ...p, y: p.y - rise * dt }));
  let x = s.x;
  let y = s.y - rise * dt;
  let vx = 0;
  if (s.left) vx -= 190;
  if (s.right) vx += 190;
  x += vx * dt;
  x = Math.max(0, Math.min(DS_W - DS_PLAYER_W, x));
  let vy = s.vy + 980 * dt;
  y += vy * dt;
  let floor = s.floor;
  let seed = s.seed;
  let nextId = s.nextId;
  let on = false;
  for (const p of plats) {
    const withinX = x + DS_PLAYER_W > p.x + 2 && x < p.x + p.w - 2;
    const feet = y + DS_PLAYER_H;
    if (withinX && vy >= 0 && feet >= p.y && feet <= p.y + 14 && y < p.y) {
      if (p.kind === 'spike') {
        return {
          ...s,
          x,
          y: p.y - DS_PLAYER_H,
          vx,
          vy: 0,
          plats,
          mode: 'over',
          best: Math.max(s.best, floor),
          t: s.t + dt,
        };
      }
      y = p.y - DS_PLAYER_H;
      vy = p.kind === 'spring' ? -420 : 0;
      on = true;
      if (p.kind === 'beltL') x -= 70 * dt;
      if (p.kind === 'beltR') x += 70 * dt;
      const idx = plats.indexOf(p);
      if (idx + 1 > floor) floor = Math.max(floor, Math.floor((s.scroll + (DS_H - p.y)) / 70));
    }
  }
  // recount floor by deepest visited
  floor = Math.max(floor, s.floor);
  // spawn below
  while (plats.length < 10) {
    const lowest = plats.reduce((a, b) => (a.y > b.y ? a : b), plats[0]);
    const m = makePlat(nextId++, lowest.y + 70, seed, floor + plats.length);
    seed = m.seed;
    plats = [...plats, m.plat];
  }
  plats = plats.filter((p) => p.y > -40);
  // top spikes
  if (y < 28) {
    return { ...s, x, y, vx, vy, plats, floor, seed, nextId, mode: 'over', best: Math.max(s.best, floor), t: s.t + dt };
  }
  if (y > DS_H + 20) {
    return { ...s, x, y, vx, vy, plats, floor, seed, nextId, mode: 'over', best: Math.max(s.best, floor), t: s.t + dt };
  }
  // update floor when landing on lower platforms
  for (const p of plats) {
    if (Math.abs(y + DS_PLAYER_H - p.y) < 2 && x + DS_PLAYER_W > p.x && x < p.x + p.w) {
      const layer = Math.max(0, Math.round((p.id - 1)));
      floor = Math.max(floor, layer);
    }
  }
  // simpler floor: count how many platforms risen past top
  const scroll = s.scroll + rise * dt;
  floor = Math.max(s.floor, Math.floor(scroll / 70));
  void on;
  return { ...s, x, y, vx, vy, plats, floor, seed, nextId, scroll, t: s.t + dt };
}
