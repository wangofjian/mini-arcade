/** 彩珠轨道：沿轨道前进的彩珠，发射同色三联消除。 */
import { isInt, isObj, readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';

export const OT_SAVE_KEY = 'orb-track-save';
export type OtColor = 0 | 1 | 2 | 3 | 4;
export type OtOrb = { id: number; color: OtColor; dist: number };
export type OtMode = 'ready' | 'play' | 'over' | 'won' | 'paused';
export type OtState = {
  mode: OtMode;
  pathLen: number;
  orbs: OtOrb[];
  nextId: number;
  ammo: OtColor;
  queue: OtColor;
  score: number;
  best: number;
  level: number;
  speed: number;
  seed: number;
  message: string;
};

export const OT_COLOR_HEX = ['#e85d4c', '#3aa0ff', '#3cba6d', '#f0c23a', '#b07cff'] as const;

function rnd(seed: number) {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function parseOtSave(raw: unknown): { best: number } | null {
  if (!isObj(raw) || !isInt(raw.best, 0, 1e9)) return null;
  return { best: raw.best };
}
export function loadOtSave(storage?: StorageLike | null) {
  return readMatchSave(OT_SAVE_KEY, parseOtSave, storage) ?? { best: 0 };
}
export function saveOtBest(best: number, storage?: StorageLike | null) {
  const cur = loadOtSave(storage);
  writeMatchSave(OT_SAVE_KEY, { best: Math.max(cur.best, Math.floor(best)) }, storage);
}

function colorOf(seed: number): { color: OtColor; seed: number } {
  const r = rnd(seed);
  return { color: Math.floor(r.value * 5) as OtColor, seed: r.seed };
}

export function createOtState(best = 0, level = 0, seed = 21): OtState {
  let s = seed;
  const orbs: OtOrb[] = [];
  let id = 1;
  let dist = 40;
  for (let i = 0; i < 18; i++) {
    const c = colorOf(s); s = c.seed;
    // bias runs of 2
    const c2 = i > 0 && rnd(s).value < 0.45 ? orbs[i - 1].color : c.color;
    s = rnd(s).seed;
    orbs.push({ id: id++, color: c2, dist });
    dist += 28;
  }
  const a = colorOf(s); s = a.seed;
  const q = colorOf(s); s = q.seed;
  return {
    mode: 'ready',
    pathLen: 920,
    orbs,
    nextId: id,
    ammo: a.color,
    queue: q.color,
    score: 0,
    best,
    level,
    speed: 28 + level * 4,
    seed: s,
    message: '瞄准轨道上的同色珠，点发射。',
  };
}

/** Approximate path: rounded rectangle spiral-ish polyline */
export function otPointAt(dist: number): { x: number; y: number } {
  const segs = [
    { x1: 40, y1: 80, x2: 320, y2: 80 },
    { x1: 320, y1: 80, x2: 320, y2: 200 },
    { x1: 320, y1: 200, x2: 60, y2: 200 },
    { x1: 60, y1: 200, x2: 60, y2: 320 },
    { x1: 60, y1: 320, x2: 300, y2: 320 },
    { x1: 300, y1: 320, x2: 300, y2: 440 },
    { x1: 300, y1: 440, x2: 100, y2: 440 },
  ];
  let d = dist;
  for (const seg of segs) {
    const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    if (d <= len) {
      const t = d / len;
      return { x: seg.x1 + (seg.x2 - seg.x1) * t, y: seg.y1 + (seg.y2 - seg.y1) * t };
    }
    d -= len;
  }
  return { x: 100, y: 440 };
}

export function startOt(s: OtState): OtState {
  if (s.mode === 'over' || s.mode === 'won') return { ...createOtState(s.best, s.level, s.seed + 9), mode: 'play' };
  if (s.mode === 'ready') return { ...s, mode: 'play' };
  return s;
}

export function toggleOtPause(s: OtState): OtState {
  if (s.mode === 'play') return { ...s, mode: 'paused' };
  if (s.mode === 'paused') return { ...s, mode: 'play' };
  return s;
}

function collapse(orbs: OtOrb[], score: number): { orbs: OtOrb[]; score: number } {
  let arr = [...orbs].sort((a, b) => a.dist - b.dist);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < arr.length; ) {
      let j = i + 1;
      while (j < arr.length && arr[j].color === arr[i].color && arr[j].dist - arr[j - 1].dist < 34) j++;
      if (j - i >= 3) {
        score += (j - i) * 10;
        arr = [...arr.slice(0, i), ...arr.slice(j)];
        changed = true;
      } else i = j;
    }
  }
  // pack distances
  if (arr.length) {
    arr = arr.map((o, idx) => ({ ...o, dist: (idx === 0 ? o.dist : Math.max(o.dist, arr[idx - 1].dist + 28)) }));
    // re-pack from first
    let d0 = arr[0].dist;
    arr = arr.map((o, idx) => ({ ...o, dist: d0 + idx * 28 }));
  }
  return { orbs: arr, score };
}

export function shootOt(s: OtState, targetDist: number): OtState {
  if (s.mode !== 'play') return s;
  const insertAt = targetDist;
  let orbs = [...s.orbs, { id: s.nextId, color: s.ammo, dist: insertAt }];
  const collapsed = collapse(orbs, s.score);
  let seed = s.seed;
  const nextAmmo = s.queue;
  const q = rnd(seed); seed = q.seed;
  const queue = Math.floor(q.value * 5) as OtColor;
  if (!collapsed.orbs.length) {
    return {
      ...s,
      orbs: [],
      score: collapsed.score + 100,
      best: Math.max(s.best, collapsed.score + 100),
      ammo: nextAmmo,
      queue,
      nextId: s.nextId + 1,
      seed,
      mode: 'won',
      message: '轨道清空！',
    };
  }
  return {
    ...s,
    orbs: collapsed.orbs,
    score: collapsed.score,
    ammo: nextAmmo,
    queue,
    nextId: s.nextId + 1,
    seed,
    message: '发射！',
  };
}

export function stepOt(s: OtState, dt: number): OtState {
  if (s.mode !== 'play') return s;
  const orbs = s.orbs.map((o) => ({ ...o, dist: o.dist + s.speed * dt }));
  if (orbs.some((o) => o.dist >= s.pathLen - 10)) {
    return { ...s, orbs, mode: 'over', best: Math.max(s.best, s.score), message: '珠子进洞了…' };
  }
  return { ...s, orbs };
}
