/** 青蛙过河：穿越车道与河面浮木，短关且速度可递增。提示只标方向，不代跳。 */

export const LC_SAVE_KEY = 'lily-cross-save';
export const LC_LEVEL_COUNT = 4;
export const LC_COLS = 9;
export const LC_ROWS = 12;
export const LC_TILE = 44;
export const LC_W = LC_COLS * LC_TILE;
export const LC_H = LC_ROWS * LC_TILE;
export const LC_HOMES = [1, 3, 5, 7];
export const START_COL = 4;
export const START_ROW = LC_ROWS - 1;
export const MID_ROW = 6;
export const HOME_ROW = 0;
export const ROAD_ROWS = [7, 8, 9, 10];
export const WATER_ROWS = [1, 2, 3, 4, 5];

export type Dir = 'left' | 'right' | 'up' | 'down';
export type MoverKind = 'car' | 'log';
export type Mover = { id: number; row: number; x: number; w: number; vx: number; kind: MoverKind };
export type LilyFail = 'car' | 'water' | 'time' | 'home' | 'edge' | null;

export type LilyState = {
  frog: { x: number; y: number };
  movers: Mover[];
  homes: boolean[];
  lives: number;
  level: number;
  time: number;
  timeLimit: number;
  hopCd: number;
  alive: boolean;
  won: boolean;
  finishedLevel: boolean;
  fail: LilyFail;
};

export type LaneSpec = { row: number; kind: MoverKind; vx: number; w: number; gap: number; offset: number };

export function cellCenter(col: number, row: number): { x: number; y: number } {
  return { x: (col + 0.5) * LC_TILE, y: (row + 0.5) * LC_TILE };
}

export function speedScale(level: number): number {
  return 1 + Math.max(0, level) * 0.32;
}

export function lanesFor(level: number): LaneSpec[] {
  const s = speedScale(level);
  return [
    { row: 10, kind: 'car', vx: 70 * s, w: 52, gap: 150, offset: 10 },
    { row: 9, kind: 'car', vx: -90 * s, w: 58, gap: 170, offset: 40 },
    { row: 8, kind: 'car', vx: 110 * s, w: 48, gap: 160, offset: 80 },
    { row: 7, kind: 'car', vx: -80 * s, w: 64, gap: 190, offset: 20 },
    { row: 5, kind: 'log', vx: 55 * s, w: 110, gap: 70, offset: 0 },
    { row: 4, kind: 'log', vx: -65 * s, w: 130, gap: 80, offset: 40 },
    { row: 3, kind: 'log', vx: 75 * s, w: 100, gap: 90, offset: 70 },
    { row: 2, kind: 'log', vx: -50 * s, w: 150, gap: 60, offset: 20 },
    { row: 1, kind: 'log', vx: 60 * s, w: 120, gap: 85, offset: 55 },
  ];
}

function spawnLane(spec: LaneSpec, id0: number): Mover[] {
  const items: Mover[] = [];
  const span = LC_W + spec.w + spec.gap;
  const step = spec.w + spec.gap;
  let id = id0;
  for (let x = -spec.w + (spec.offset % step); x < span; x += step) {
    items.push({ id: id++, row: spec.row, x, w: spec.w, vx: spec.vx, kind: spec.kind });
  }
  return items;
}

export function timeLimitFor(level: number): number {
  return Math.max(28, 48 - level * 4);
}

export function createLily(level = 0, lives = 3): LilyState {
  const lanes = lanesFor(level);
  const movers: Mover[] = [];
  let id = 1;
  for (const lane of lanes) {
    const pack = spawnLane(lane, id);
    movers.push(...pack);
    id += pack.length + 1;
  }
  const start = cellCenter(START_COL, START_ROW);
  return {
    frog: { x: start.x, y: start.y },
    movers,
    homes: LC_HOMES.map(() => false),
    lives,
    level,
    time: 0,
    timeLimit: timeLimitFor(level),
    hopCd: 0,
    alive: true,
    won: false,
    finishedLevel: false,
    fail: null,
  };
}

export function rowOf(y: number): number {
  return Math.max(0, Math.min(LC_ROWS - 1, Math.floor(y / LC_TILE)));
}

export function colOf(x: number): number {
  return Math.max(0, Math.min(LC_COLS - 1, Math.floor(x / LC_TILE)));
}

function frogBox(s: LilyState): { x: number; y: number; w: number; h: number } {
  return { x: s.frog.x - 13, y: s.frog.y - 13, w: 26, h: 26 };
}

function overlaps(ax: number, aw: number, bx: number, bw: number): boolean {
  return ax < bx + bw && ax + aw > bx;
}

export function logUnder(s: LilyState): Mover | null {
  const row = rowOf(s.frog.y);
  if (!WATER_ROWS.includes(row)) return null;
  const box = frogBox(s);
  for (const m of s.movers) {
    if (m.kind !== 'log' || m.row !== row) continue;
    if (overlaps(box.x, box.w, m.x, m.w)) return m;
  }
  return null;
}

function hitCar(s: LilyState): boolean {
  const row = rowOf(s.frog.y);
  if (!ROAD_ROWS.includes(row)) return false;
  const box = frogBox(s);
  for (const m of s.movers) {
    if (m.kind !== 'car' || m.row !== row) continue;
    if (overlaps(box.x, box.w, m.x, m.w)) return true;
  }
  return false;
}

function clone(s: LilyState): LilyState {
  return {
    ...s,
    frog: { ...s.frog },
    movers: s.movers.map((m) => ({ ...m })),
    homes: s.homes.slice(),
  };
}

function respawn(s: LilyState, fail: Exclude<LilyFail, null>): LilyState {
  const lives = s.lives - 1;
  const start = cellCenter(START_COL, START_ROW);
  s.frog = { x: start.x, y: start.y };
  s.fail = fail;
  s.hopCd = 0.2;
  s.lives = lives;
  if (lives <= 0) {
    s.alive = false;
  }
  return s;
}

export function hopLily(s: LilyState, dir: Dir): LilyState {
  const next = clone(s);
  if (!next.alive || next.finishedLevel || next.won || next.hopCd > 0) return next;
  const col = colOf(next.frog.x);
  const row = rowOf(next.frog.y);
  let nc = col;
  let nr = row;
  if (dir === 'left') nc--;
  if (dir === 'right') nc++;
  if (dir === 'up') nr--;
  if (dir === 'down') nr++;
  if (nc < 0 || nc >= LC_COLS || nr < 0 || nr >= LC_ROWS) {
    if (WATER_ROWS.includes(row)) return respawn(next, 'edge');
    return next;
  }
  const dest = cellCenter(nc, nr);
  next.frog = { x: dest.x, y: dest.y };
  next.hopCd = 0.16;
  if (nr === HOME_ROW) {
    const idx = LC_HOMES.indexOf(nc);
    if (idx < 0) return respawn(next, 'home');
    if (next.homes[idx]) return respawn(next, 'home');
    next.homes[idx] = true;
    const start = cellCenter(START_COL, START_ROW);
    next.frog = { x: start.x, y: start.y };
    next.hopCd = 0.25;
    if (next.homes.every(Boolean)) {
      next.finishedLevel = true;
      if (next.level >= LC_LEVEL_COUNT - 1) next.won = true;
    }
  }
  return next;
}

export function stepLily(s: LilyState, dt: number): LilyState {
  if (!s.alive || s.finishedLevel || s.won) return s;
  const next = clone(s);
  next.time += dt;
  next.hopCd = Math.max(0, next.hopCd - dt);
  if (next.time > next.timeLimit) return respawn(next, 'time');
  for (const m of next.movers) {
    m.x += m.vx * dt;
    const span = LC_W + m.w + 80;
    if (m.vx > 0 && m.x > LC_W + 40) m.x -= span;
    if (m.vx < 0 && m.x + m.w < -40) m.x += span;
  }
  const row = rowOf(next.frog.y);
  if (WATER_ROWS.includes(row)) {
    const log = logUnder(next);
    if (!log) return respawn(next, 'water');
    next.frog.x += log.vx * dt;
    if (next.frog.x < 10 || next.frog.x > LC_W - 10) return respawn(next, 'edge');
  }
  if (hitCar(next)) return respawn(next, 'car');
  return next;
}

export function hintLily(s: LilyState): { dir: Dir | null; reason: string } {
  if (!s.alive) return { dir: null, reason: '本局已结束，可重开再试。' };
  if (s.finishedLevel) return { dir: null, reason: '本关莲叶都站满了，可进下一关。' };
  const row = rowOf(s.frog.y);
  if (row === START_ROW || row === MID_ROW) {
    return { dir: 'up', reason: '可向前跳入下一带；提示不会代跳，也不保证此刻最安全。' };
  }
  if (ROAD_ROWS.includes(row)) {
    return { dir: 'up', reason: '车道上来车会移动，看空隙再跳；提示不代跳。' };
  }
  if (WATER_ROWS.includes(row)) {
    return { dir: 'up', reason: '站稳浮木再向前或向侧面调整；落水会丢一条命。' };
  }
  return { dir: 'up', reason: '跳上空着的莲叶即可过关。' };
}

export function starsForLily(s: LilyState): number {
  if (!s.finishedLevel) return 0;
  if (s.lives >= 3 && s.timeLimit - s.time >= 12) return 3;
  if (s.lives >= 2) return 2;
  return 1;
}
