/** 泡泡爆破：网格放泡泡，延时十字爆炸，人机或同机双人。 */
import { isBool, isInt, isObj, oneOf, readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';

export const BB_SAVE_KEY = 'bubble-blast-save';
export const BB_W = 13;
export const BB_H = 11;
export const BB_TILE = 28;

export type BbCell = 0 | 1 | 2; // 0 empty, 1 soft, 2 solid
export type BbMode = 'ai' | 'local';
export type BbPhase = 'play' | 'over' | 'paused';
export type BbPlayer = { x: number; y: number; alive: boolean; bombs: number; range: number; maxBombs: number };
export type BbBomb = { x: number; y: number; owner: 0 | 1; t: number; range: number };
export type BbFlame = { x: number; y: number; t: number };
export type BbState = {
  mode: BbMode;
  phase: BbPhase;
  grid: BbCell[];
  players: [BbPlayer, BbPlayer];
  bombs: BbBomb[];
  flames: BbFlame[];
  winner: 0 | 1 | null;
  seed: number;
  t: number;
  message: string;
};

function idx(x: number, y: number) { return y * BB_W + x; }

function rnd(seed: number) {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function createBbState(mode: BbMode = 'ai', seed = 42): BbState {
  const grid: BbCell[] = Array.from({ length: BB_W * BB_H }, () => 0);
  let s = seed;
  for (let y = 0; y < BB_H; y++) {
    for (let x = 0; x < BB_W; x++) {
      if (x === 0 || y === 0 || x === BB_W - 1 || y === BB_H - 1) grid[idx(x, y)] = 2;
      else if (x % 2 === 0 && y % 2 === 0) grid[idx(x, y)] = 2;
      else {
        const r = rnd(s); s = r.seed;
        if (r.value < 0.55) grid[idx(x, y)] = 1;
      }
    }
  }
  // clear corners for spawns
  for (const [x, y] of [[1,1],[2,1],[1,2],[BB_W-2,BB_H-2],[BB_W-3,BB_H-2],[BB_W-2,BB_H-3]]) {
    grid[idx(x, y)] = 0;
  }
  return {
    mode,
    phase: 'play',
    grid,
    players: [
      { x: 1, y: 1, alive: true, bombs: 1, range: 1, maxBombs: 1 },
      { x: BB_W - 2, y: BB_H - 2, alive: true, bombs: 1, range: 1, maxBombs: 1 },
    ],
    bombs: [],
    flames: [],
    winner: null,
    seed: s,
    t: 0,
    message: mode === 'ai' ? '方向移动，空格/按钮放泡泡。' : '玩家1 WASD+空格，玩家2 方向键+回车。',
  };
}

export function parseBbSave(raw: unknown): { mode: BbMode } | null {
  if (!isObj(raw) || !oneOf(raw.mode, ['ai', 'local'] as const)) return null;
  return { mode: raw.mode };
}
export function loadBbSave(storage?: StorageLike | null) {
  return readMatchSave(BB_SAVE_KEY, parseBbSave, storage) ?? { mode: 'ai' as BbMode };
}
export function saveBbSave(mode: BbMode, storage?: StorageLike | null) {
  writeMatchSave(BB_SAVE_KEY, { mode }, storage);
}

export function bbMove(s: BbState, who: 0 | 1, dx: number, dy: number): BbState {
  if (s.phase !== 'play') return s;
  const p = s.players[who];
  if (!p.alive) return s;
  const nx = p.x + dx;
  const ny = p.y + dy;
  if (nx < 0 || ny < 0 || nx >= BB_W || ny >= BB_H) return s;
  if (s.grid[idx(nx, ny)] !== 0) return s;
  if (s.bombs.some((b) => b.x === nx && b.y === ny)) return s;
  const players = s.players.map((pl, i) => (i === who ? { ...pl, x: nx, y: ny } : pl)) as [BbPlayer, BbPlayer];
  return { ...s, players };
}

export function bbBomb(s: BbState, who: 0 | 1): BbState {
  if (s.phase !== 'play') return s;
  const p = s.players[who];
  if (!p.alive) return s;
  const owned = s.bombs.filter((b) => b.owner === who).length;
  if (owned >= p.maxBombs) return s;
  if (s.bombs.some((b) => b.x === p.x && b.y === p.y)) return s;
  return {
    ...s,
    bombs: [...s.bombs, { x: p.x, y: p.y, owner: who, t: 2.2, range: p.range }],
  };
}

function blastCells(grid: BbCell[], x: number, y: number, range: number): { cells: { x: number; y: number }[]; grid: BbCell[] } {
  const cells = [{ x, y }];
  let g = [...grid];
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  for (const [dx, dy] of dirs) {
    for (let i = 1; i <= range; i++) {
      const cx = x + dx * i;
      const cy = y + dy * i;
      if (cx < 0 || cy < 0 || cx >= BB_W || cy >= BB_H) break;
      const c = g[idx(cx, cy)];
      if (c === 2) break;
      cells.push({ x: cx, y: cy });
      if (c === 1) {
        g[idx(cx, cy)] = 0;
        break;
      }
    }
  }
  return { cells, grid: g };
}

export function stepBb(s: BbState, dt: number): BbState {
  if (s.phase !== 'play') return { ...s, t: s.t + dt };
  let bombs = s.bombs.map((b) => ({ ...b, t: b.t - dt }));
  let flames = s.flames.map((f) => ({ ...f, t: f.t - dt })).filter((f) => f.t > 0);
  let grid = s.grid;
  const exploded: BbBomb[] = [];
  const remain: BbBomb[] = [];
  for (const b of bombs) {
    if (b.t <= 0) exploded.push(b);
    else remain.push(b);
  }
  bombs = remain;
  for (const b of exploded) {
    const hit = blastCells(grid, b.x, b.y, b.range);
    grid = hit.grid;
    for (const c of hit.cells) flames.push({ x: c.x, y: c.y, t: 0.35 });
  }
  let players = s.players.map((p) => ({ ...p })) as [BbPlayer, BbPlayer];
  for (const f of flames) {
    for (let i = 0; i < 2; i++) {
      if (players[i].alive && players[i].x === f.x && players[i].y === f.y) players[i].alive = false;
    }
  }
  // soft block chance powerup: +range or +bomb when destroyed near player - skip for lite
  let winner: 0 | 1 | null = null;
  let phase: BbPhase = 'play';
  let message = s.message;
  if (!players[0].alive && !players[1].alive) {
    phase = 'over'; winner = null; message = '同归于尽';
  } else if (!players[0].alive) {
    phase = 'over'; winner = 1; message = s.mode === 'ai' ? '电脑获胜' : '玩家2 获胜';
  } else if (!players[1].alive) {
    phase = 'over'; winner = 0; message = s.mode === 'ai' ? '你赢了！' : '玩家1 获胜';
  }
  return { ...s, bombs, flames, grid, players, winner, phase, message, t: s.t + dt };
}

/** 简单人机：靠近玩家时放泡，否则朝玩家走。 */
export function bbAi(s: BbState): BbState {
  if (s.mode !== 'ai' || s.phase !== 'play' || !s.players[1].alive) return s;
  const me = s.players[1];
  const you = s.players[0];
  const dx = Math.sign(you.x - me.x);
  const dy = Math.sign(you.y - me.y);
  let next = s;
  if (Math.abs(you.x - me.x) + Math.abs(you.y - me.y) <= 3 && rnd(s.seed).value > 0.4) {
    next = bbBomb(next, 1);
  }
  const r = rnd(s.seed + Math.floor(s.t * 10));
  if (r.value < 0.5 && dx) next = bbMove(next, 1, dx, 0);
  else if (dy) next = bbMove(next, 1, 0, dy);
  else if (dx) next = bbMove(next, 1, dx, 0);
  return { ...next, seed: r.seed };
}

export function toggleBbPause(s: BbState): BbState {
  if (s.phase === 'play') return { ...s, phase: 'paused' };
  if (s.phase === 'paused') return { ...s, phase: 'play' };
  return s;
}
