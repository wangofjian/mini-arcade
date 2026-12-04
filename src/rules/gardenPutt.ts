/** 花园推杆：俯视短洞迷你高尔夫，墙体反弹与沙坑减速。 */

export const GP_SAVE_KEY = 'garden-putt-save';
export const GP_LEVEL_COUNT = 3;

export type Vec = { x: number; y: number };
export type Seg = { ax: number; ay: number; bx: number; by: number };
export type Sand = { x: number; y: number; w: number; h: number };
export type PuttHole = { start: Vec; cup: Vec; cupR: number; par: number; walls: Seg[]; sands: Sand[]; w: number; h: number };
export type PuttBall = { x: number; y: number; vx: number; vy: number; holed: boolean };

export const GP_HOLES: PuttHole[] = [
  {
    w: 720, h: 420, start: { x: 80, y: 210 }, cup: { x: 620, y: 210 }, cupR: 14, par: 2,
    walls: [
      { ax: 30, ay: 30, bx: 690, by: 30 },
      { ax: 690, ay: 30, bx: 690, by: 390 },
      { ax: 690, ay: 390, bx: 30, by: 390 },
      { ax: 30, ay: 390, bx: 30, by: 30 },
    ],
    sands: [],
  },
  {
    w: 720, h: 420, start: { x: 70, y: 70 }, cup: { x: 640, y: 340 }, cupR: 14, par: 3,
    walls: [
      { ax: 30, ay: 30, bx: 690, by: 30 },
      { ax: 690, ay: 30, bx: 690, by: 390 },
      { ax: 690, ay: 390, bx: 30, by: 390 },
      { ax: 30, ay: 390, bx: 30, by: 30 },
      { ax: 200, ay: 30, bx: 200, by: 260 },
      { ax: 380, ay: 390, bx: 380, by: 150 },
    ],
    sands: [{ x: 430, y: 160, w: 90, h: 70 }],
  },
  {
    w: 720, h: 420, start: { x: 60, y: 210 }, cup: { x: 650, y: 80 }, cupR: 13, par: 4,
    walls: [
      { ax: 24, ay: 24, bx: 696, by: 24 },
      { ax: 696, ay: 24, bx: 696, by: 396 },
      { ax: 696, ay: 396, bx: 24, by: 396 },
      { ax: 24, ay: 396, bx: 24, by: 24 },
      { ax: 160, ay: 110, bx: 520, by: 110 },
      { ax: 200, ay: 300, bx: 620, by: 300 },
      { ax: 360, ay: 110, bx: 360, by: 250 },
    ],
    sands: [{ x: 540, y: 200, w: 80, h: 80 }],
  },
];

const R = 8;

function inSand(hole: PuttHole, x: number, y: number): boolean {
  return hole.sands.some((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
}

function reflect(vx: number, vy: number, ax: number, ay: number, bx: number, by: number): Vec {
  const lx = bx - ax;
  const ly = by - ay;
  const len = Math.hypot(lx, ly) || 1;
  const nx = -ly / len;
  const ny = lx / len;
  const dot = vx * nx + vy * ny;
  return { x: vx - 2 * dot * nx, y: vy - 2 * dot * ny };
}

function hitSeg(x: number, y: number, vx: number, vy: number, dt: number, seg: Seg): number {
  // 点到线段距离小于半径且在靠近
  const px = x + vx * dt;
  const py = y + vy * dt;
  const lx = seg.bx - seg.ax;
  const ly = seg.by - seg.ay;
  const len2 = lx * lx + ly * ly || 1;
  const t = Math.max(0, Math.min(1, ((px - seg.ax) * lx + (py - seg.ay) * ly) / len2));
  const cx = seg.ax + lx * t;
  const cy = seg.ay + ly * t;
  const d = Math.hypot(px - cx, py - cy);
  return d <= R + 0.2 ? d : Infinity;
}

export function createPuttBall(hole: PuttHole): PuttBall {
  return { x: hole.start.x, y: hole.start.y, vx: 0, vy: 0, holed: false };
}

export function isStopped(ball: PuttBall): boolean {
  return ball.holed || Math.hypot(ball.vx, ball.vy) < 6;
}

export function stroke(ball: PuttBall, angleDeg: number, power: number): PuttBall {
  if (ball.holed || !isStopped(ball)) return ball;
  const ang = (angleDeg * Math.PI) / 180;
  const spd = Math.max(20, Math.min(520, power));
  return { ...ball, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd };
}

export function stepPutt(ball: PuttBall, hole: PuttHole, dt: number): PuttBall {
  if (ball.holed) return ball;
  const next = { ...ball };
  const steps = Math.max(1, Math.ceil((Math.hypot(next.vx, next.vy) * dt) / 5));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    next.x += next.vx * h;
    next.y += next.vy * h;
    for (const seg of hole.walls) {
      if (hitSeg(next.x, next.y, next.vx, next.vy, 0, seg) <= R + 0.2) {
        const ref = reflect(next.vx, next.vy, seg.ax, seg.ay, seg.bx, seg.by);
        next.vx = ref.x * 0.82;
        next.vy = ref.y * 0.82;
        // 推离墙面
        const lx = seg.bx - seg.ax;
        const ly = seg.by - seg.ay;
        const len = Math.hypot(lx, ly) || 1;
        const nx = -ly / len;
        const ny = lx / len;
        const t = Math.max(0, Math.min(1, ((next.x - seg.ax) * lx + (next.y - seg.ay) * ly) / (len * len)));
        const cx = seg.ax + lx * t;
        const cy = seg.ay + ly * t;
        const dx = next.x - cx;
        const dy = next.y - cy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          next.x = cx + (dx / d) * (R + 0.4);
          next.y = cy + (dy / d) * (R + 0.4);
        } else {
          next.x += nx * 0.4;
          next.y += ny * 0.4;
        }
      }
    }
    const friction = inSand(hole, next.x, next.y) ? 4.8 : 1.35;
    const spd = Math.hypot(next.vx, next.vy);
    if (spd > 0) {
      const drop = Math.min(spd, friction * 60 * h);
      next.vx *= (spd - drop) / spd;
      next.vy *= (spd - drop) / spd;
    }
    if (Math.hypot(next.x - hole.cup.x, next.y - hole.cup.y) < hole.cupR && Math.hypot(next.vx, next.vy) < 140) {
      next.x = hole.cup.x;
      next.y = hole.cup.y;
      next.vx = 0;
      next.vy = 0;
      next.holed = true;
      break;
    }
  }
  if (Math.hypot(next.vx, next.vy) < 6) {
    next.vx = 0;
    next.vy = 0;
  }
  return next;
}

export function simulatePutt(hole: PuttHole, angleDeg: number, power: number, from?: Vec): PuttBall {
  let ball: PuttBall = { x: from?.x ?? hole.start.x, y: from?.y ?? hole.start.y, vx: 0, vy: 0, holed: false };
  ball = stroke(ball, angleDeg, power);
  for (let i = 0; i < 300; i++) {
    ball = stepPutt(ball, hole, 1 / 60);
    if (ball.holed || isStopped(ball)) break;
  }
  return ball;
}

export type PuttHint = { angle: number; power: number; reason: string };

export function hintPutt(hole: PuttHole, ball: Vec): PuttHint {
  const dx = hole.cup.x - ball.x;
  const dy = hole.cup.y - ball.y;
  const dist = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const power = Math.max(60, Math.min(420, dist * 0.85 + 40));
  const trial = simulatePutt(hole, angle, power, ball);
  if (trial.holed) return { angle, power, reason: '朝球洞的参考力度，不是唯一或必进路线。' };
  // 微调角度
  for (const off of [-18, -10, -6, 6, 10, 18, -28, 28]) {
    for (const p of [power * 0.8, power, power * 1.15]) {
      if (simulatePutt(hole, angle + off, p, ball).holed) {
        return { angle: angle + off, power: p, reason: '绕过墙或沙的参考方向，不会代推，也不保证最少杆。' };
      }
    }
  }
  return { angle, power, reason: '先朝球洞方向推，仅作入门参考。' };
}

export function starsForStrokes(strokes: number, par: number): number {
  if (strokes <= par) return 3;
  if (strokes <= par + 1) return 2;
  if (strokes <= par + 3) return 1;
  return 0;
}
