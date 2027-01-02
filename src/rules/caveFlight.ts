/** 直升机穿洞：按住上升、松开下降，穿过起伏洞壁，比飞行距离。 */
import { isInt, isObj, readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';

export const CF_SAVE_KEY = 'cave-flight-save';
export const CF_W = 360;
export const CF_H = 540;

export type CfMode = 'ready' | 'play' | 'over' | 'paused';
export type CfSave = { best: number };
export type CfWall = { x: number; top: number; gap: number };
export type CfState = {
  mode: CfMode;
  y: number;
  vy: number;
  dist: number;
  best: number;
  t: number;
  walls: CfWall[];
  holding: boolean;
  seed: number;
};

function rnd(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function parseCfSave(raw: unknown): CfSave | null {
  if (!isObj(raw) || !isInt(raw.best, 0, 1e9)) return null;
  return { best: raw.best };
}

export function loadCfSave(storage?: StorageLike | null): CfSave {
  return readMatchSave(CF_SAVE_KEY, parseCfSave, storage) ?? { best: 0 };
}

export function saveCfBest(best: number, storage?: StorageLike | null): void {
  const cur = loadCfSave(storage);
  writeMatchSave(CF_SAVE_KEY, { best: Math.max(cur.best, Math.floor(best)) }, storage);
}

function seedWalls(seed: number): { walls: CfWall[]; seed: number } {
  const walls: CfWall[] = [];
  let x = 280;
  let top = 120;
  let s = seed;
  for (let i = 0; i < 8; i++) {
    const r = rnd(s);
    s = r.seed;
    top = Math.max(40, Math.min(260, top + (r.value - 0.5) * 90));
    walls.push({ x, top, gap: 170 - Math.min(i, 10) * 3 });
    x += 140;
  }
  return { walls, seed: s };
}

export function createCfState(best = 0, seed = 1): CfState {
  const { walls, seed: s } = seedWalls(seed);
  return { mode: 'ready', y: CF_H / 2, vy: 0, dist: 0, best, t: 0, walls, holding: false, seed: s };
}

export function setCfHolding(s: CfState, holding: boolean): CfState {
  return { ...s, holding };
}

export function startCf(s: CfState): CfState {
  if (s.mode === 'over') return { ...createCfState(s.best, s.seed + 17), mode: 'play', holding: s.holding };
  if (s.mode === 'ready') return { ...s, mode: 'play' };
  return s;
}

export function toggleCfPause(s: CfState): CfState {
  if (s.mode === 'play') return { ...s, mode: 'paused' };
  if (s.mode === 'paused') return { ...s, mode: 'play' };
  return s;
}

export function stepCf(s: CfState, dt: number): CfState {
  if (s.mode !== 'play') return { ...s, t: s.t + dt };
  const accel = s.holding ? -780 : 920;
  const vy = Math.max(-520, Math.min(640, s.vy + accel * dt));
  const y = s.y + vy * dt;
  const speed = 160 + Math.min(s.dist / 80, 120);
  const dist = s.dist + speed * dt;
  let walls = s.walls.map((w) => ({ ...w, x: w.x - speed * dt }));
  let seed = s.seed;
  while (walls.length && walls[0].x < -80) walls = walls.slice(1);
  while (walls.length < 8) {
    const last = walls[walls.length - 1] ?? { x: 200, top: 120, gap: 160 };
    const r = rnd(seed);
    seed = r.seed;
    const top = Math.max(36, Math.min(280, last.top + (r.value - 0.5) * 100));
    const gap = Math.max(118, 170 - Math.min(dist / 200, 40));
    walls = [...walls, { x: last.x + 140, top, gap }];
  }
  const die = (): CfState => ({
    ...s,
    y,
    vy,
    dist,
    walls,
    seed,
    best: Math.max(s.best, Math.floor(dist)),
    mode: 'over',
    t: s.t + dt,
  });
  if (y < 18 || y > CF_H - 18) return die();
  for (const w of walls) {
    if (w.x > 40 && w.x < 90 && (y < w.top + 14 || y > w.top + w.gap - 14)) return die();
  }
  return { ...s, y, vy, dist, walls, seed, t: s.t + dt };
}
