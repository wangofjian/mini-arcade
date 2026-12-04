/** 对桌冰球：同机双人空气冰球，圆盘碰撞与球门判定。 */

export const TH_SAVE_KEY = 'table-hockey-save';
export const TH_LEVEL_COUNT = 3;
export const TH_W = 840;
export const TH_H = 480;
export const PUCK_R = 14;
export const MALLET_R = 28;
export const GOAL_W = 120;
export const GOAL_TO = 5;

export type Mallet = { x: number; y: number; vx: number; vy: number };
export type HockeyState = {
  puck: { x: number; y: number; vx: number; vy: number };
  mallets: [Mallet, Mallet];
  score: [number, number];
  wait: number;
  ended: 0 | 1 | null;
};

export type HockeyLevel = { aiSpeed: number; goal: number };

export const TH_LEVELS: HockeyLevel[] = [
  { aiSpeed: 210, goal: 3 },
  { aiSpeed: 300, goal: 4 },
  { aiSpeed: 390, goal: 5 },
];

export function createHockey(): HockeyState {
  return {
    puck: { x: TH_W / 2, y: TH_H / 2, vx: 0, vy: 0 },
    mallets: [
      { x: 130, y: TH_H / 2, vx: 0, vy: 0 },
      { x: TH_W - 130, y: TH_H / 2, vx: 0, vy: 0 },
    ],
    score: [0, 0],
    wait: 0.7,
    ended: null,
  };
}

function clampMallet(m: Mallet, side: 0 | 1): Mallet {
  const minX = side === 0 ? 40 : TH_W / 2 + 20;
  const maxX = side === 0 ? TH_W / 2 - 20 : TH_W - 40;
  return {
    x: Math.max(minX, Math.min(maxX, m.x)),
    y: Math.max(36, Math.min(TH_H - 36, m.y)),
    vx: m.vx,
    vy: m.vy,
  };
}

export function moveMallet(m: Mallet, side: 0 | 1, x: number, y: number, dt: number): Mallet {
  const nx = x;
  const ny = y;
  const vx = dt > 0 ? (nx - m.x) / dt : 0;
  const vy = dt > 0 ? (ny - m.y) / dt : 0;
  return clampMallet({ x: nx, y: ny, vx, vy }, side);
}

function collideCircle(
  ax: number, ay: number, avx: number, avy: number, ar: number,
  bx: number, by: number, bvx: number, bvy: number, br: number,
): { x: number; y: number; vx: number; vy: number } | null {
  const dx = ax - bx;
  const dy = ay - by;
  const dist = Math.hypot(dx, dy) || 0.0001;
  if (dist >= ar + br) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  const rvx = avx - bvx;
  const rvy = avy - bvy;
  const rel = rvx * nx + rvy * ny;
  let vx = avx;
  let vy = avy;
  if (rel < 0) {
    vx = avx - 1.7 * rel * nx;
    vy = avy - 1.7 * rel * ny;
  }
  const overlap = ar + br - dist;
  return { x: ax + nx * (overlap + 0.2), y: ay + ny * (overlap + 0.2), vx, vy };
}

export function serve(s: HockeyState, toward: 0 | 1): HockeyState {
  return {
    ...s,
    puck: { x: TH_W / 2, y: TH_H / 2, vx: toward === 0 ? -220 : 220, vy: 0 },
    wait: 0.55,
  };
}

export function stepHockey(s: HockeyState, dt: number, goal = 5): HockeyState {
  if (s.ended !== null) return s;
  const next: HockeyState = {
    puck: { ...s.puck },
    mallets: [
      { ...s.mallets[0] },
      { ...s.mallets[1] },
    ],
    score: [s.score[0], s.score[1]],
    wait: Math.max(0, s.wait - dt),
    ended: null,
  };
  next.mallets[0] = clampMallet(next.mallets[0], 0);
  next.mallets[1] = clampMallet(next.mallets[1], 1);
  if (next.wait > 0) return next;
  const steps = Math.max(1, Math.ceil((Math.hypot(next.puck.vx, next.puck.vy) * dt) / 8));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    next.puck.x += next.puck.vx * h;
    next.puck.y += next.puck.vy * h;
    if (next.puck.y < PUCK_R) {
      next.puck.y = PUCK_R;
      next.puck.vy = Math.abs(next.puck.vy);
    }
    if (next.puck.y > TH_H - PUCK_R) {
      next.puck.y = TH_H - PUCK_R;
      next.puck.vy = -Math.abs(next.puck.vy);
    }
    const inGoalY = next.puck.y > TH_H / 2 - GOAL_W / 2 && next.puck.y < TH_H / 2 + GOAL_W / 2;
    if (next.puck.x < PUCK_R) {
      if (inGoalY) {
        next.score[1] += 1;
        if (next.score[1] >= goal) next.ended = 1;
        return next.ended !== null ? next : serve(next, 0);
      }
      next.puck.x = PUCK_R;
      next.puck.vx = Math.abs(next.puck.vx);
    }
    if (next.puck.x > TH_W - PUCK_R) {
      if (inGoalY) {
        next.score[0] += 1;
        if (next.score[0] >= goal) next.ended = 0;
        return next.ended !== null ? next : serve(next, 1);
      }
      next.puck.x = TH_W - PUCK_R;
      next.puck.vx = -Math.abs(next.puck.vx);
    }
    for (const m of next.mallets) {
      const hit = collideCircle(next.puck.x, next.puck.y, next.puck.vx, next.puck.vy, PUCK_R, m.x, m.y, m.vx, m.vy, MALLET_R);
      if (hit) {
        next.puck.x = hit.x;
        next.puck.y = hit.y;
        const spd = Math.min(760, Math.max(180, Math.hypot(hit.vx, hit.vy)));
        const ang = Math.atan2(hit.vy, hit.vx);
        next.puck.vx = Math.cos(ang) * spd;
        next.puck.vy = Math.sin(ang) * spd;
      }
    }
  }
  next.puck.vx *= 0.999;
  next.puck.vy *= 0.999;
  return next;
}

export function aiMalletTarget(s: HockeyState, level: HockeyLevel): VecLike {
  const puck = s.puck;
  const homeX = TH_W - 130;
  let y = puck.y;
  if (puck.vx > 0 && puck.x > TH_W * 0.35) {
    const t = (TH_W - 130 - puck.x) / Math.max(40, puck.vx);
    y = puck.y + puck.vy * t;
    const period = 2 * (TH_H - 40);
    y = ((y - 20) % period + period) % period;
    if (y > TH_H - 20) y = period - y;
    y += 20;
  } else {
    y = TH_H / 2 + (puck.y - TH_H / 2) * 0.25;
  }
  const x = puck.vx > 20 && puck.x > TH_W / 2 ? Math.min(TH_W - 50, puck.x - 36) : homeX;
  return { x, y };
}

type VecLike = { x: number; y: number };

export function stepAiMallet(s: HockeyState, level: HockeyLevel, dt: number): Mallet {
  const t = aiMalletTarget(s, level);
  const m = s.mallets[1];
  const dx = t.x - m.x;
  const dy = t.y - m.y;
  const dist = Math.hypot(dx, dy);
  const step = level.aiSpeed * dt;
  if (dist <= step) return moveMallet(m, 1, t.x, t.y, dt);
  return moveMallet(m, 1, m.x + (dx / dist) * step, m.y + (dy / dist) * step, dt);
}

export type HockeyHint = { x: number; y: number; reason: string };

export function hintStand(s: HockeyState, side: 0 | 1): HockeyHint {
  const puck = s.puck;
  const defendX = side === 0 ? 110 : TH_W - 110;
  let y = TH_H / 2;
  if ((side === 0 && puck.vx < 0) || (side === 1 && puck.vx > 0)) {
    const wall = side === 0 ? 80 : TH_W - 80;
    const t = (wall - puck.x) / (puck.vx || 1);
    if (t > 0) y = puck.y + puck.vy * t;
  }
  y = Math.max(50, Math.min(TH_H - 50, y));
  return { x: defendX, y, reason: '建议挡在来球一侧，仅为站位参考，不会自动移动球拍。' };
}

export function starsForMatch(score: [number, number], goal: number, won: boolean): number {
  if (!won) return 0;
  const diff = Math.abs(score[0] - score[1]);
  if (score[0] >= goal && diff >= 2) return 3;
  if (score[0] >= goal) return 2;
  return 1;
}
