/** 梦游先生：角色自动前进，点机关改变路线安全到家。 */
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const SG_SAVE_KEY = 'sleepwalk-guide-save';
export const SG_LEVEL_COUNT = 6;
export const SG_TW = 16;
export const SG_TH = 10;

export type SgTile = '.' | '#' | 'S' | 'G' | 'T' | 'B' | 'P' | 'H' | 'X';
// . empty walk, # wall, S start, G goal, T turn pad, B bridge off, P bridge on switch, H hold/stop, X hazard
export type SgGadget = { id: number; x: number; y: number; kind: 'turn' | 'bridge' | 'stop'; on: boolean; dir?: number };
export type SgPhase = 'ready' | 'run' | 'won' | 'lost' | 'paused';
export type SgState = {
  level: number;
  phase: SgPhase;
  grid: SgTile[][];
  gadgets: SgGadget[];
  x: number;
  y: number;
  dir: number; // 0R 1D 2L 3U
  steps: number;
  message: string;
};

const DIRS = [[1,0],[0,1],[-1,0],[0,-1]];

const LEVELS: string[] = [
  // 0 tutorial
  [
    '################',
    '#S............G#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
  [
    '################',
    '#S....#.......G#',
    '#.....#........#',
    '#.....T........#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
  [
    '################',
    '#S...X....X...G#',
    '#....X....X....#',
    '#....T.........#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
  [
    '################',
    '#S....#.......G#',
    '#.....#........#',
    '#.....B........#',
    '#.....P........#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
  [
    '################',
    '#S..X.#...X...G#',
    '#.....#........#',
    '#..T..B...T....#',
    '#.....P........#',
    '#.....H........#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
  [
    '################',
    '#S.X..#..X....G#',
    '#..T..B........#',
    '#.....#...T....#',
    '#.....P...X....#',
    '#..H..#........#',
    '#.....#........#',
    '#..............#',
    '#..............#',
    '################',
  ].join('\n'),
];

export function loadSgSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(SG_SAVE_KEY, SG_LEVEL_COUNT, storage);
}
export function saveSgProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(SG_SAVE_KEY, save, storage);
}

function parseLevel(levelIndex0: number): { grid: SgTile[][]; gadgets: SgGadget[]; sx: number; sy: number } {
  const raw = LEVELS[Math.max(0, Math.min(SG_LEVEL_COUNT - 1, levelIndex0))].split('\n');
  const grid: SgTile[][] = raw.map((row) => row.split('') as SgTile[]);
  const gadgets: SgGadget[] = [];
  let sx = 1, sy = 1, id = 1;
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const t = grid[y][x];
      if (t === 'S') { sx = x; sy = y; grid[y][x] = '.'; }
      if (t === 'T') { gadgets.push({ id: id++, x, y, kind: 'turn', on: false, dir: 1 }); grid[y][x] = '.'; }
      if (t === 'B') { gadgets.push({ id: id++, x, y, kind: 'bridge', on: false }); }
      if (t === 'P') { gadgets.push({ id: id++, x, y, kind: 'bridge', on: false }); /* switch shares bridge via nearby */ grid[y][x] = '.'; }
      if (t === 'H') { gadgets.push({ id: id++, x, y, kind: 'stop', on: false }); grid[y][x] = '.'; }
    }
  }
  // link P switches: toggling any bridge gadget toggles all bridges - simplify: P tiles already converted; treat gadgets at B as bridges, clicking P toggles all bridges
  return { grid, gadgets, sx, sy };
}

export function createSgLevel(levelIndex0: number): SgState {
  const { grid, gadgets, sx, sy } = parseLevel(levelIndex0);
  return {
    level: levelIndex0,
    phase: 'ready',
    grid,
    gadgets,
    x: sx,
    y: sy,
    dir: 0,
    steps: 0,
    message: '点机关，再点「出发」。角色会自己往前走。',
  };
}

export function sgToggle(s: SgState, id: number): SgState {
  if (s.phase === 'run' || s.phase === 'won' || s.phase === 'lost') return s;
  const gadgets = s.gadgets.map((g) => {
    if (g.id !== id) {
      // if toggling a stop/turn only that one; if bridge, toggle all bridges
      return g;
    }
    if (g.kind === 'turn') {
      const dir = ((g.dir ?? 1) + 1) % 4;
      return { ...g, on: true, dir };
    }
    return { ...g, on: !g.on };
  });
  // if the toggled one is bridge-related, sync all bridges
  const hit = s.gadgets.find((g) => g.id === id);
  let next = gadgets;
  if (hit && (hit.kind === 'bridge' || s.grid[hit.y][hit.x] === '.')) {
    const anyBridge = hit.kind === 'bridge';
    if (anyBridge) {
      const on = !hit.on;
      next = gadgets.map((g) => (g.kind === 'bridge' ? { ...g, on } : g));
    }
  }
  // Also: clicking stop toggles only itself - already done
  return { ...s, gadgets: next, phase: s.phase === 'ready' ? 'ready' : s.phase, message: '机关已切换' };
}

export function sgToggleAt(s: SgState, x: number, y: number): SgState {
  const g = s.gadgets.find((g) => g.x === x && g.y === y);
  if (!g) return s;
  return sgToggle(s, g.id);
}

export function startSg(s: SgState): SgState {
  if (s.phase === 'won' || s.phase === 'lost') return { ...createSgLevel(s.level), phase: 'ready' };
  if (s.phase === 'ready' || s.phase === 'paused') return { ...s, phase: 'run', message: '梦游中…' };
  return s;
}

export function resetSg(s: SgState): SgState {
  return createSgLevel(s.level);
}

export function stepSg(s: SgState): SgState {
  if (s.phase !== 'run') return s;
  const stop = s.gadgets.find((g) => g.kind === 'stop' && g.on && g.x === s.x && g.y === s.y);
  if (stop) return { ...s, phase: 'paused', message: '停步垫：再点出发继续' };

  let dir = s.dir;
  const turn = s.gadgets.find((g) => g.kind === 'turn' && g.x === s.x && g.y === s.y);
  if (turn && turn.dir != null) dir = turn.dir;

  const [dx, dy] = DIRS[dir];
  const nx = s.x + dx;
  const ny = s.y + dy;
  if (ny < 0 || nx < 0 || ny >= s.grid.length || nx >= s.grid[0].length) {
    return { ...s, phase: 'lost', message: '走出地图了' };
  }
  const tile = s.grid[ny][nx];
  const bridge = s.gadgets.find((g) => g.kind === 'bridge' && g.x === nx && g.y === ny);
  if (tile === '#' || (tile === 'B' && bridge && !bridge.on) || (tile === 'B' && !bridge)) {
    return { ...s, phase: 'lost', message: '撞墙了' };
  }
  if (tile === 'X') return { ...s, x: nx, y: ny, dir, phase: 'lost', message: '踩到危险！' };
  if (tile === 'G') return { ...s, x: nx, y: ny, dir, steps: s.steps + 1, phase: 'won', message: '到家了！' };
  return { ...s, x: nx, y: ny, dir, steps: s.steps + 1 };
}

export function clearSgLevel(save: LevelSave, levelIndex0: number): LevelSave {
  return applyLevelClear(save, levelIndex0, 3, 100, SG_LEVEL_COUNT);
}
