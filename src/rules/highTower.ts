/** 是男人就上100层：左右移动加跳跃，一层层往上爬。 */
import { isInt, isObj, readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';

export const HT_SAVE_KEY = 'high-tower-save';
export const HT_W = 320;
export const HT_H = 520;
export const HT_PW = 26;
export const HT_PH = 32;

export type HtPlatKind = 'normal' | 'ice' | 'spike' | 'beltL' | 'beltR' | 'moving';
export type HtPlat = { id: number; x: number; y: number; w: number; kind: HtPlatKind; vx?: number };
export type HtMode = 'ready' | 'play' | 'over' | 'paused';
export type HtState = {
  mode: HtMode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  best: number;
  plats: HtPlat[];
  nextId: number;
  seed: number;
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpBuffered: boolean;
  onGround: boolean;
  camY: number;
  t: number;
};

function rnd(seed: number) {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

const KINDS: HtPlatKind[] = ['normal', 'normal', 'ice', 'beltL', 'beltR', 'spike', 'moving', 'normal'];

export function parseHtSave(raw: unknown): { best: number } | null {
  if (!isObj(raw) || !isInt(raw.best, 0, 1e9)) return null;
  return { best: raw.best };
}
export function loadHtSave(storage?: StorageLike | null) {
  return readMatchSave(HT_SAVE_KEY, parseHtSave, storage) ?? { best: 0 };
}
export function saveHtBest(best: number, storage?: StorageLike | null) {
  const cur = loadHtSave(storage);
  writeMatchSave(HT_SAVE_KEY, { best: Math.max(cur.best, Math.floor(best)) }, storage);
}

function makePlat(id: number, y: number, seed: number, floor: number): { plat: HtPlat; seed: number } {
  let s = seed;
  let r = rnd(s); s = r.seed;
  const kind = floor < 2 ? 'normal' : KINDS[Math.floor(r.value * KINDS.length)];
  const w = kind === 'spike' ? 70 : 72;
  r = rnd(s); s = r.seed;
  const x = 8 + r.value * (HT_W - w - 16);
  const plat: HtPlat = { id, x, y, w, kind };
  if (kind === 'moving') {
    r = rnd(s); s = r.seed;
    plat.vx = r.value > 0.5 ? 70 : -70;
  }
  return { plat, seed: s };
}

export function createHtState(best = 0, seed = 11): HtState {
  const plats: HtPlat[] = [];
  let s = seed;
  let id = 1;
  for (let i = 0; i < 10; i++) {
    const m = makePlat(id++, HT_H - 80 - i * 68, s, i);
    s = m.seed;
    plats.push(m.plat);
  }
  const start = plats[0];
  return {
    mode: 'ready',
    x: start.x + start.w / 2 - HT_PW / 2,
    y: start.y - HT_PH,
    vx: 0,
    vy: 0,
    floor: 0,
    best,
    plats,
    nextId: id,
    seed: s,
    left: false,
    right: false,
    jump: false,
    jumpBuffered: false,
    onGround: true,
    camY: 0,
    t: 0,
  };
}

export function setHtInput(s: HtState, left: boolean, right: boolean, jump: boolean): HtState {
  return { ...s, left, right, jump, jumpBuffered: jump || s.jumpBuffered };
}

export function startHt(s: HtState): HtState {
  if (s.mode === 'over') return { ...createHtState(s.best, s.seed + 5), mode: 'play' };
  if (s.mode === 'ready') return { ...s, mode: 'play' };
  return s;
}

export function toggleHtPause(s: HtState): HtState {
  if (s.mode === 'play') return { ...s, mode: 'paused' };
  if (s.mode === 'paused') return { ...s, mode: 'play' };
  return s;
}

export function stepHt(s: HtState, dt: number): HtState {
  if (s.mode !== 'play') return { ...s, t: s.t + dt };
  let plats = s.plats.map((p) => {
    if (p.kind !== 'moving' || !p.vx) return { ...p };
    let x = p.x + p.vx * dt;
    let vx = p.vx;
    if (x < 8) { x = 8; vx = Math.abs(vx); }
    if (x + p.w > HT_W - 8) { x = HT_W - 8 - p.w; vx = -Math.abs(vx); }
    return { ...p, x, vx };
  });
  let ax = 0;
  if (s.left) ax -= 1;
  if (s.right) ax += 1;
  let vx = s.vx + ax * 1400 * dt;
  if (ax === 0) vx *= Math.max(0, 1 - 8 * dt);
  vx = Math.max(-200, Math.min(200, vx));
  let x = s.x + vx * dt;
  x = Math.max(0, Math.min(HT_W - HT_PW, x));
  let vy = s.vy + 1500 * dt;
  let y = s.y + vy * dt;
  let onGround = false;
  let jumpBuffered = s.jumpBuffered;
  let floor = s.floor;
  for (const p of plats) {
    const withinX = x + HT_PW > p.x + 2 && x < p.x + p.w - 2;
    const feet = y + HT_PH;
    if (withinX && vy >= 0 && feet >= p.y && feet <= p.y + 16 && s.y + HT_PH <= p.y + 8) {
      if (p.kind === 'spike') {
        return { ...s, x, y: p.y - HT_PH, vx, vy: 0, plats, mode: 'over', best: Math.max(s.best, floor), t: s.t + dt };
      }
      y = p.y - HT_PH;
      vy = 0;
      onGround = true;
      if (p.kind === 'ice') vx *= 1.02;
      if (p.kind === 'beltL') x -= 90 * dt;
      if (p.kind === 'beltR') x += 90 * dt;
      if (p.kind === 'moving' && p.vx) x += p.vx * dt;
      const layer = Math.max(0, Math.round((HT_H - 80 - p.y) / 68));
      floor = Math.max(floor, layer);
    }
  }
  if (onGround && jumpBuffered) {
    vy = -620;
    onGround = false;
    jumpBuffered = false;
  }
  // camera follows upward
  let camY = s.camY;
  const targetCam = Math.max(0, HT_H * 0.45 - y);
  if (targetCam > camY) camY = targetCam;
  // spawn above
  let seed = s.seed;
  let nextId = s.nextId;
  const highest = plats.reduce((a, b) => (a.y < b.y ? a : b), plats[0]);
  while (highest && highest.y > -camY - 40 && plats.length < 14) {
    // ensure platforms above
    break;
  }
  while (plats.filter((p) => p.y < s.y).length < 6) {
    const top = plats.reduce((a, b) => (a.y < b.y ? a : b), plats[0]);
    const m = makePlat(nextId++, top.y - 68, seed, floor + 1);
    seed = m.seed;
    plats = [...plats, m.plat];
  }
  plats = plats.filter((p) => p.y < y + HT_H + 80);
  // fall below camera
  if (y - (-camY) > HT_H + 40) {
    return { ...s, x, y, vx, vy, plats, floor, camY, seed, nextId, onGround, jumpBuffered, mode: 'over', best: Math.max(s.best, floor), t: s.t + dt };
  }
  return { ...s, x, y, vx, vy, plats, floor, camY, seed, nextId, onGround, jumpBuffered: s.jump ? jumpBuffered : false, t: s.t + dt };
}
