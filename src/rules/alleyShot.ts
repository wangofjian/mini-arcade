/** 巷口投篮：二维抛体，篮筐计分。提示只给参考弧线，不代投。 */

export const AS_SAVE_KEY = 'alley-shot-save';
export const AS_LEVEL_COUNT = 3;

export type AlleyWorld = {
  gravity: number;
  hoopX: number;
  hoopY: number;
  hoopW: number;
  boardX: number;
  boardTop: number;
  boardBot: number;
  floor: number;
  shootX: number;
  shootY: number;
  moving: number; // 篮筐左右振幅，0 为静止
};

export type AlleyBall = { x: number; y: number; vx: number; vy: number; scored: boolean; missed: boolean };

export const AS_LEVELS: AlleyWorld[] = [
  { gravity: 720, hoopX: 420, hoopY: 200, hoopW: 58, boardX: 454, boardTop: 110, boardBot: 250, floor: 20, shootX: 70, shootY: 48, moving: 0 },
  { gravity: 720, hoopX: 500, hoopY: 210, hoopW: 54, boardX: 532, boardTop: 120, boardBot: 260, floor: 20, shootX: 70, shootY: 48, moving: 0 },
  { gravity: 720, hoopX: 520, hoopY: 220, hoopW: 52, boardX: 550, boardTop: 130, boardBot: 270, floor: 20, shootX: 70, shootY: 48, moving: 40 },
];

export function hoopXAt(world: AlleyWorld, time: number): number {
  if (!world.moving) return world.hoopX;
  return world.hoopX + Math.sin(time * 1.4) * world.moving;
}

export function boardXAt(world: AlleyWorld, time: number): number {
  return hoopXAt(world, time) + (world.boardX - world.hoopX);
}

export function createBall(world: AlleyWorld, angleDeg: number, power: number): AlleyBall {
  const ang = (Math.max(5, Math.min(85, angleDeg)) * Math.PI) / 180;
  const spd = Math.max(80, Math.min(720, power));
  return {
    x: world.shootX,
    y: world.shootY,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    scored: false,
    missed: false,
  };
}

export function stepBall(ball: AlleyBall, world: AlleyWorld, dt: number, time: number): AlleyBall {
  if (ball.scored || ball.missed) return ball;
  const next: AlleyBall = { ...ball };
  const steps = Math.max(1, Math.ceil((Math.hypot(ball.vx, ball.vy) * dt) / 8));
  const h = dt / steps;
  const hx = hoopXAt(world, time);
  const bx = boardXAt(world, time);
  for (let i = 0; i < steps; i++) {
    const ox = next.x;
    const oy = next.y;
    next.vy -= world.gravity * h;
    next.x += next.vx * h;
    next.y += next.vy * h;
    // 篮板
    if (next.vx > 0 && ox <= bx && next.x >= bx && next.y >= world.boardTop && next.y <= world.boardBot) {
      next.x = bx;
      next.vx = -Math.abs(next.vx) * 0.55;
    }
    // 从上往下穿过篮圈
    const left = hx - world.hoopW / 2;
    const right = hx + world.hoopW / 2;
    if (!next.scored && oy >= world.hoopY && next.y <= world.hoopY && next.vy < 0 && next.x >= left && next.x <= right) {
      next.scored = true;
      next.x = Math.max(left + 2, Math.min(right - 2, next.x));
      next.vx *= 0.2;
      next.vy *= 0.15;
      break;
    }
    if (next.y <= world.floor) {
      next.y = world.floor;
      next.missed = !next.scored;
      next.vx = 0;
      next.vy = 0;
      break;
    }
    if (next.x > 700 || next.x < 0 || next.y > 520) {
      next.missed = !next.scored;
      break;
    }
  }
  return next;
}

export function simulateShot(world: AlleyWorld, angleDeg: number, power: number, t0 = 0): AlleyBall {
  let ball = createBall(world, angleDeg, power);
  let t = t0;
  for (let i = 0; i < 240; i++) {
    t += 1 / 60;
    ball = stepBall(ball, world, 1 / 60, t);
    if (ball.scored || ball.missed) break;
  }
  return ball;
}

export type ShotHint = { angle: number; power: number; reason: string };

/** 在静止或当前瞬间篮筐位置上搜一条能进的参考弧，不保证移动筐仍进。 */
export function hintShot(world: AlleyWorld, time = 0): ShotHint {
  const frozen: AlleyWorld = { ...world, hoopX: hoopXAt(world, time), moving: 0 };
  let best: ShotHint = { angle: 50, power: 520, reason: '参考出手角度，不是必进弧线。' };
  for (let angle = 25; angle <= 75; angle += 1) {
    for (let power = 280; power <= 820; power += 10) {
      if (simulateShot(frozen, angle, power).scored) {
        return { angle, power, reason: world.moving ? '按当前篮筐位置给出参考弧，移动后不一定进，不会代投。' : '一条能进筐的参考弧线，不是唯一或必进角度。' };
      }
    }
  }
  return best;
}

export function starsForMakes(makes: number, shots: number): number {
  if (makes >= 5 && shots <= 7) return 3;
  if (makes >= 4) return 2;
  if (makes >= 2) return 1;
  return 0;
}
