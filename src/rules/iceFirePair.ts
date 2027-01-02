/** 森林冰火人：同屏合作，火怕水、冰怕熔岩，机关与出口。 */
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const IF_SAVE_KEY = 'ice-fire-pair-save';
export const IF_LEVEL_COUNT = 5;
export const IF_TW = 20;
export const IF_TH = 12;
export const IF_TILE = 24;

export type IfTile = '.' | '#' | 'W' | 'L' | 'A' | 'B' | 'a' | 'b' | 'S' | 'F' | 'X' | 'Y';
// W water kills fire, L lava kills ice, A/B buttons, a/b doors, S ice start, F fire start, X ice exit, Y fire exit
export type IfChar = { x: number; y: number; alive: boolean };
export type IfPhase = 'ready' | 'play' | 'won' | 'lost' | 'paused';
export type IfState = {
  level: number;
  phase: IfPhase;
  grid: IfTile[][];
  ice: IfChar;
  fire: IfChar;
  buttons: Record<string, boolean>;
  message: string;
};

const LEVELS: string[][] = [
  [
    '####################',
    '#S................X#',
    '#..................#',
    '#..................#',
    '#F................Y#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  [
    '####################',
    '#S....#...........X#',
    '#.....#............#',
    '#.....A............#',
    '#F....#...........Y#',
    '#.....#............#',
    '#.....a............#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  [
    '####################',
    '#S..WWW...........X#',
    '#....WWW...........#',
    '#..................#',
    '#F..LLL...........Y#',
    '#....LLL...........#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  [
    '####################',
    '#S..#....A........X#',
    '#...#..............#',
    '#...a..............#',
    '#F..#....B........Y#',
    '#...#..............#',
    '#...b...WWW........#',
    '#.......LLL........#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  [
    '####################',
    '#S.W.#.A.....W....X#',
    '#....#.............#',
    '#....a.............#',
    '#F.L.#.B.....L....Y#',
    '#....#.............#',
    '#....b.............#',
    '#..W....L..........#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################',
  ],
];

export function loadIfSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(IF_SAVE_KEY, IF_LEVEL_COUNT, storage);
}
export function saveIfProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(IF_SAVE_KEY, save, storage);
}

function parse(level: number): { grid: IfTile[][]; ice: IfChar; fire: IfChar } {
  const rows = LEVELS[Math.max(0, Math.min(IF_LEVEL_COUNT - 1, level))];
  const grid = rows.map((r) => r.split('') as IfTile[]);
  let ice = { x: 1, y: 1, alive: true };
  let fire = { x: 1, y: 4, alive: true };
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === 'S') { ice = { x, y, alive: true }; grid[y][x] = '.'; }
      if (grid[y][x] === 'F') { fire = { x, y, alive: true }; grid[y][x] = '.'; }
    }
  }
  return { grid, ice, fire };
}

export function createIfLevel(levelIndex0: number): IfState {
  const { grid, ice, fire } = parse(levelIndex0);
  return {
    level: levelIndex0,
    phase: 'ready',
    grid,
    ice,
    fire,
    buttons: { A: false, B: false },
    message: '冰（WASD）怕熔岩，火（方向键）怕水。一起到出口。',
  };
}

export function startIf(s: IfState): IfState {
  if (s.phase === 'won' || s.phase === 'lost') return { ...createIfLevel(s.level), phase: 'play' };
  if (s.phase === 'ready') return { ...s, phase: 'play' };
  return s;
}

export function toggleIfPause(s: IfState): IfState {
  if (s.phase === 'play') return { ...s, phase: 'paused' };
  if (s.phase === 'paused') return { ...s, phase: 'play' };
  return s;
}

function passable(s: IfState, x: number, y: number): boolean {
  if (y < 0 || x < 0 || y >= s.grid.length || x >= s.grid[0].length) return false;
  const t = s.grid[y][x];
  if (t === '#') return false;
  if (t === 'a' && !s.buttons.A) return false;
  if (t === 'b' && !s.buttons.B) return false;
  return true;
}

export function ifMove(s: IfState, who: 'ice' | 'fire', dx: number, dy: number): IfState {
  if (s.phase !== 'play') return s;
  const ch = who === 'ice' ? s.ice : s.fire;
  if (!ch.alive) return s;
  const nx = ch.x + dx;
  const ny = ch.y + dy;
  if (!passable(s, nx, ny)) return s;
  const tile = s.grid[ny][nx];
  let ice = { ...s.ice };
  let fire = { ...s.fire };
  if (who === 'ice') ice = { ...ice, x: nx, y: ny };
  else fire = { ...fire, x: nx, y: ny };

  // buttons
  const buttons = { ...s.buttons };
  for (const c of [ice, fire]) {
    const t = s.grid[c.y][c.x];
    if (t === 'A') buttons.A = true;
    if (t === 'B') buttons.B = true;
  }
  // if nobody on button, release
  const onA = [ice, fire].some((c) => s.grid[c.y][c.x] === 'A');
  const onB = [ice, fire].some((c) => s.grid[c.y][c.x] === 'B');
  buttons.A = onA;
  buttons.B = onB;

  let phase: IfPhase = s.phase;
  let message = s.message;
  const iceTile = s.grid[ice.y][ice.x];
  const fireTile = s.grid[fire.y][fire.x];
  if (iceTile === 'L') { ice.alive = false; phase = 'lost'; message = '冰角色掉进熔岩了'; }
  if (fireTile === 'W') { fire.alive = false; phase = 'lost'; message = '火角色掉进水里了'; }

  if (phase === 'play' && iceTile === 'X' && fireTile === 'Y') {
    phase = 'won';
    message = '双人到达出口！';
  }
  return { ...s, ice, fire, buttons, phase, message };
}

export function clearIfLevel(save: LevelSave, levelIndex0: number): LevelSave {
  return applyLevelClear(save, levelIndex0, 3, 100, IF_LEVEL_COUNT);
}
