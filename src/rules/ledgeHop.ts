/** 短平台跳跃：几个短关，左右移动与跳跃，简单障碍。不是大型横版冒险。 */

export const LH_SAVE_KEY = 'ledge-hop-save';
export const LH_LEVEL_COUNT = 4;
export const LH_W = 840;
export const LH_H = 360;
export const GRAVITY = 1600;
export const MOVE_SPEED = 170;
export const JUMP_V = 640;
export const PLAYER_W = 22;
export const PLAYER_H = 34;

export type Box = { x: number; y: number; w: number; h: number };
export type MovingPlat = Box & { vx: number; minX: number; maxX: number };
export type LedgeLevel = {
  width: number;
  platforms: Box[];
  movers: MovingPlat[];
  spikes: Box[];
  start: { x: number; y: number };
  goal: Box;
  parTime: number;
};
export type LedgeInput = { left: boolean; right: boolean; jump: boolean };
export type LedgePlayer = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  alive: boolean;
  won: boolean;
  time: number;
  fail: 'spike' | 'fall' | null;
  jumpHeld: boolean;
};

export const LH_LEVELS: LedgeLevel[] = [
  {
    width: 900,
    parTime: 8,
    start: { x: 40, y: 250 },
    goal: { x: 780, y: 236, w: 36, h: 48 },
    platforms: [
      { x: 0, y: 300, w: 280, h: 60 },
      { x: 360, y: 300, w: 540, h: 60 },
    ],
    movers: [],
    spikes: [],
  },
  {
    width: 960,
    parTime: 10,
    start: { x: 36, y: 250 },
    goal: { x: 860, y: 236, w: 36, h: 48 },
    platforms: [
      { x: 0, y: 300, w: 520, h: 60 },
      { x: 600, y: 260, w: 150, h: 20 },
      { x: 800, y: 300, w: 160, h: 60 },
    ],
    movers: [],
    spikes: [{ x: 220, y: 284, w: 180, h: 16 }],
  },
  {
    width: 1000,
    parTime: 12,
    start: { x: 40, y: 250 },
    goal: { x: 900, y: 196, w: 36, h: 48 },
    platforms: [
      { x: 0, y: 300, w: 200, h: 60 },
      { x: 780, y: 260, w: 220, h: 20 },
    ],
    movers: [{ x: 280, y: 250, w: 110, h: 16, vx: 80, minX: 250, maxX: 640 }],
    spikes: [{ x: 200, y: 344, w: 580, h: 16 }],
  },
  {
    width: 1100,
    parTime: 14,
    start: { x: 36, y: 210 },
    goal: { x: 1000, y: 156, w: 36, h: 48 },
    platforms: [
      { x: 0, y: 260, w: 180, h: 20 },
      { x: 260, y: 300, w: 120, h: 20 },
      { x: 480, y: 240, w: 120, h: 20 },
      { x: 700, y: 300, w: 120, h: 20 },
      { x: 900, y: 220, w: 200, h: 20 },
    ],
    movers: [],
    spikes: [
      { x: 180, y: 344, w: 80, h: 16 },
      { x: 380, y: 344, w: 100, h: 16 },
      { x: 600, y: 344, w: 100, h: 16 },
      { x: 820, y: 344, w: 80, h: 16 },
    ],
  },
];

export function createLedge(level = 0): { player: LedgePlayer; movers: MovingPlat[] } {
  const lv = LH_LEVELS[level];
  return {
    player: {
      x: lv.start.x,
      y: lv.start.y,
      vx: 0,
      vy: 0,
      onGround: true,
      alive: true,
      won: false,
      time: 0,
      fail: null,
      jumpHeld: false,
    },
    movers: lv.movers.map((m) => ({ ...m })),
  };
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function solids(level: LedgeLevel, movers: MovingPlat[]): Box[] {
  return [...level.platforms, ...movers];
}

export function stepLedge(
  player: LedgePlayer,
  level: LedgeLevel,
  movers: MovingPlat[],
  input: LedgeInput,
  dt: number,
): { player: LedgePlayer; movers: MovingPlat[] } {
  if (!player.alive || player.won) return { player, movers };
  const nextM = movers.map((m) => ({ ...m }));
  for (const m of nextM) {
    m.x += m.vx * dt;
    if (m.x < m.minX) { m.x = m.minX; m.vx = Math.abs(m.vx); }
    if (m.x + m.w > m.maxX) { m.x = m.maxX - m.w; m.vx = -Math.abs(m.vx); }
  }
  const p: LedgePlayer = { ...player, time: player.time + dt };
  const wish = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  p.vx = wish * MOVE_SPEED;
  const jumped = input.jump && !p.jumpHeld && p.onGround;
  p.jumpHeld = input.jump;
  if (jumped) {
    p.vy = -JUMP_V;
    p.onGround = false;
  }
  p.vy += GRAVITY * dt;
  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(level.width - PLAYER_W, p.x));
  let carried = 0;
  const bodyX: Box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  for (const s of solids(level, nextM)) {
    if (!overlap(bodyX, s)) continue;
    if (p.vx > 0) p.x = s.x - PLAYER_W;
    else if (p.vx < 0) p.x = s.x + s.w;
  }
  p.y += p.vy * dt;
  p.onGround = false;
  const body: Box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  for (const s of solids(level, nextM)) {
    if (!overlap(body, s)) continue;
    if (p.vy >= 0 && player.y + PLAYER_H <= s.y + 6) {
      p.y = s.y - PLAYER_H;
      p.vy = 0;
      p.onGround = true;
      const mover = nextM.find((m) => m === s || (m.x === s.x && m.y === s.y && m.w === s.w));
      if (mover) carried = mover.vx;
    } else if (p.vy < 0 && player.y >= s.y + s.h - 6) {
      p.y = s.y + s.h;
      p.vy = 0;
    }
  }
  p.x += carried * dt;
  if (p.y > LH_H + 20) {
    p.alive = false;
    p.fail = 'fall';
    return { player: p, movers: nextM };
  }
  const feet: Box = { x: p.x + 3, y: p.y + 8, w: PLAYER_W - 6, h: PLAYER_H - 8 };
  for (const sp of level.spikes) {
    if (overlap(feet, sp)) {
      p.alive = false;
      p.fail = 'spike';
      return { player: p, movers: nextM };
    }
  }
  if (overlap({ x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H }, level.goal)) p.won = true;
  return { player: p, movers: nextM };
}

export function hintLedge(level: LedgeLevel, player: LedgePlayer): { action: 'left' | 'right' | 'jump' | 'wait'; reason: string } {
  if (player.won) return { action: 'wait', reason: '已经到达终点旗。' };
  if (!player.alive) return { action: 'wait', reason: '掉下或碰到尖刺了，可重开本关。' };
  const ahead = { x: player.x + PLAYER_W + 8, y: player.y + PLAYER_H + 2, w: 40, h: 8 };
  const hasFloor = [...level.platforms, ...level.movers].some((s) =>
    ahead.x < s.x + s.w && ahead.x + ahead.w > s.x && Math.abs(s.y - (player.y + PLAYER_H)) < 10,
  );
  if (player.onGround && !hasFloor) return { action: 'jump', reason: '前方可能是缺口，可起跳；提示不会代跳。' };
  return { action: 'right', reason: '可向终点方向跑，遇到缺口或尖刺再跳；不是唯一路线。' };
}

export function starsForLedge(level: LedgeLevel, player: LedgePlayer): number {
  if (!player.won || !player.alive) return 0;
  if (player.time <= level.parTime * 0.7) return 3;
  if (player.time <= level.parTime) return 2;
  return 1;
}
