/** 保龄球：十局，含全中 / 补中计分。瞄准加力度的简化物理，可单人或轮流双人。 */

export const PB_W = 420;
export const PB_H = 640;
export const LANE_LEFT = 70;
export const LANE_RIGHT = 350;
export const BALL_R = 12;
export const PIN_R = 9;
export const PIN_Y = 118;
export const START_Y = 560;

export type Pin = { id: number; x: number; y: number; vx: number; vy: number; down: boolean };
export type BowlBall = { x: number; y: number; vx: number; vy: number; active: boolean };
export type ShotState = { ball: BowlBall; pins: Pin[]; settled: boolean };
export type FrameRolls = number[];
export type PlayerSheet = { rolls: number[][]; bonus: number[] };

export function pinLayout(cx = (LANE_LEFT + LANE_RIGHT) / 2, cy = PIN_Y): Pin[] {
  const gap = 22;
  const rows = [1, 2, 3, 4];
  const pins: Pin[] = [];
  let id = 1;
  for (let r = 0; r < rows.length; r++) {
    const n = rows[r];
    const y = cy - r * gap * 0.92;
    const start = cx - ((n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      pins.push({ id: id++, x: start + i * gap, y, vx: 0, vy: 0, down: false });
    }
  }
  return pins;
}

export function createShot(pins?: Pin[]): ShotState {
  return {
    ball: { x: (LANE_LEFT + LANE_RIGHT) / 2, y: START_Y, vx: 0, vy: 0, active: false },
    pins: (pins ?? pinLayout()).map((p) => ({ ...p })),
    settled: true,
  };
}

export function standingPins(pins: Pin[]): Pin[] {
  return pins.filter((p) => !p.down);
}

export function downCount(pins: Pin[]): number {
  return pins.filter((p) => p.down).length;
}

export function launchShot(shot: ShotState, aimX: number, power: number, hook = 0): ShotState {
  if (!shot.settled) return shot;
  const x = Math.max(LANE_LEFT + 8, Math.min(LANE_RIGHT - 8, aimX));
  const pwr = Math.max(180, Math.min(640, power));
  const dx = (x - (LANE_LEFT + LANE_RIGHT) / 2) / 140;
  return {
    ball: { x, y: START_Y, vx: dx * 70 + hook, vy: -pwr, active: true },
    pins: shot.pins.map((p) => ({ ...p })),
    settled: false,
  };
}

function resolvePair(
  ax: number, ay: number, avx: number, avy: number, ar: number, am: number,
  bx: number, by: number, bvx: number, bvy: number, br: number, bm: number,
) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy) || 1;
  const min = ar + br;
  if (dist >= min) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = min - dist;
  const rvx = avx - bvx;
  const rvy = avy - bvy;
  const rel = rvx * nx + rvy * ny;
  const e = 0.72;
  const j = rel > 0 ? 0 : (-(1 + e) * rel) / (1 / am + 1 / bm);
  return {
    ax: ax - nx * overlap * (bm / (am + bm)),
    ay: ay - ny * overlap * (bm / (am + bm)),
    bx: bx + nx * overlap * (am / (am + bm)),
    by: by + ny * overlap * (am / (am + bm)),
    avx: avx + (j / am) * nx,
    avy: avy + (j / am) * ny,
    bvx: bvx - (j / bm) * nx,
    bvy: bvy - (j / bm) * ny,
    impulse: Math.abs(j),
  };
}

export function stepShot(shot: ShotState, dt: number): ShotState {
  if (shot.settled) return shot;
  const steps = Math.max(1, Math.ceil(dt / (1 / 180)));
  const h = dt / steps;
  let ball = { ...shot.ball };
  const pins = shot.pins.map((p) => ({ ...p }));
  for (let s = 0; s < steps; s++) {
    if (ball.active) {
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      ball.vx *= 1 - 0.28 * h;
      ball.vy *= 1 - 0.08 * h;
      if (ball.x < LANE_LEFT || ball.x > LANE_RIGHT) {
        ball.active = false;
        ball.vx = 0;
        ball.vy = 0;
      }
      if (ball.y < 36) {
        ball.active = false;
        ball.vx = 0;
        ball.vy = 0;
      }
    }
    for (const pin of pins) {
      if (pin.down && Math.hypot(pin.vx, pin.vy) < 8) {
        pin.vx = 0;
        pin.vy = 0;
        continue;
      }
      pin.x += pin.vx * h;
      pin.y += pin.vy * h;
      pin.vx *= 1 - 1.6 * h;
      pin.vy *= 1 - 1.6 * h;
      if (pin.x < LANE_LEFT + 4 || pin.x > LANE_RIGHT - 4 || pin.y < 20 || pin.y > 280) {
        pin.down = true;
      }
    }
    if (ball.active) {
      for (const pin of pins) {
        const hit = resolvePair(ball.x, ball.y, ball.vx, ball.vy, BALL_R, 3.2, pin.x, pin.y, pin.vx, pin.vy, PIN_R, 1);
        if (!hit) continue;
        ball.x = hit.ax; ball.y = hit.ay; ball.vx = hit.avx; ball.vy = hit.avy;
        pin.x = hit.bx; pin.y = hit.by; pin.vx = hit.bvx; pin.vy = hit.bvy;
        if (hit.impulse > 18 || Math.hypot(pin.vx, pin.vy) > 40) pin.down = true;
      }
    }
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i], b = pins[j];
        const hit = resolvePair(a.x, a.y, a.vx, a.vy, PIN_R, 1, b.x, b.y, b.vx, b.vy, PIN_R, 1);
        if (!hit) continue;
        a.x = hit.ax; a.y = hit.ay; a.vx = hit.avx; a.vy = hit.avy;
        b.x = hit.bx; b.y = hit.by; b.vx = hit.bvx; b.vy = hit.bvy;
        if (hit.impulse > 14) {
          if (Math.hypot(a.vx, a.vy) > 28) a.down = true;
          if (Math.hypot(b.vx, b.vy) > 28) b.down = true;
        }
      }
    }
  }
  const movingBall = ball.active && Math.hypot(ball.vx, ball.vy) > 16 && ball.y > 40;
  const movingPin = pins.some((p) => Math.hypot(p.vx, p.vy) > 12);
  const settled = !movingBall && !movingPin;
  if (settled) {
    ball.active = false;
    ball.vx = 0;
    ball.vy = 0;
    for (const p of pins) { p.vx = 0; p.vy = 0; }
  }
  return { ball, pins, settled };
}

export function simulateShot(aimX: number, power: number, pins?: Pin[], hook = 0): ShotState {
  let shot = launchShot(createShot(pins), aimX, power, hook);
  const dt = 1 / 120;
  for (let i = 0; i < 1200 && !shot.settled; i++) shot = stepShot(shot, dt);
  return shot;
}

export function emptySheet(): PlayerSheet {
  return { rolls: Array.from({ length: 10 }, () => []), bonus: [] };
}

/** 将十局的各次投球展开为计分用序列（含第 10 局奖励球）。 */
export function flattenRolls(sheet: PlayerSheet): number[] {
  const out: number[] = [];
  for (let f = 0; f < 9; f++) out.push(...sheet.rolls[f]);
  out.push(...sheet.rolls[9]);
  return out;
}

export function scoreRolls(rolls: number[]): { frames: number[]; total: number } {
  const frames: number[] = [];
  let i = 0;
  for (let f = 0; f < 10; f++) {
    const a = rolls[i];
    if (a == null) break;
    if (a === 10) {
      const b = rolls[i + 1], c = rolls[i + 2];
      if (b == null || c == null) break;
      frames.push(10 + b + c);
      i += 1;
    } else {
      const b = rolls[i + 1];
      if (b == null) break;
      if (a + b === 10) {
        const c = rolls[i + 2];
        if (c == null) break;
        frames.push(10 + c);
      } else {
        frames.push(a + b);
      }
      i += 2;
    }
  }
  return { frames, total: frames.reduce((s, n) => s + n, 0) };
}

export function sheetTotal(sheet: PlayerSheet): number {
  return scoreRolls(flattenRolls(sheet)).total;
}

export function frameComplete(sheet: PlayerSheet, frame: number): boolean {
  const rolls = sheet.rolls[frame] ?? [];
  if (frame < 9) {
    if (rolls[0] === 10) return rolls.length >= 1;
    return rolls.length >= 2;
  }
  if (rolls[0] === 10) return rolls.length >= 3;
  if ((rolls[0] ?? 0) + (rolls[1] ?? 0) === 10) return rolls.length >= 3;
  return rolls.length >= 2;
}

export function gameComplete(sheet: PlayerSheet): boolean {
  return frameComplete(sheet, 9);
}

export function currentFrame(sheet: PlayerSheet): number {
  for (let f = 0; f < 10; f++) if (!frameComplete(sheet, f)) return f;
  return 9;
}

export function applyRoll(sheet: PlayerSheet, pinsDown: number): PlayerSheet {
  const next: PlayerSheet = {
    rolls: sheet.rolls.map((r) => r.slice()),
    bonus: sheet.bonus.slice(),
  };
  if (gameComplete(next)) return next;
  const f = currentFrame(next);
  const knocked = Math.max(0, Math.min(10, Math.floor(pinsDown)));
  const rolls = next.rolls[f];
  if (f < 9) {
    if (rolls.length === 0) rolls.push(Math.min(10, knocked));
    else rolls.push(Math.min(10 - rolls[0], knocked));
  } else {
    if (rolls.length === 0) rolls.push(Math.min(10, knocked));
    else if (rolls.length === 1) {
      if (rolls[0] === 10) rolls.push(Math.min(10, knocked));
      else rolls.push(Math.min(10 - rolls[0], knocked));
    } else {
      const reset = rolls[0] === 10 || rolls[0] + rolls[1] === 10;
      if (rolls[0] === 10 && rolls[1] === 10) rolls.push(Math.min(10, knocked));
      else if (reset && rolls[1] === 10) rolls.push(Math.min(10, knocked));
      else if (rolls[0] === 10) rolls.push(Math.min(10 - rolls[1], knocked));
      else rolls.push(Math.min(10, knocked));
    }
  }
  return next;
}

export function pinsForNextBall(sheet: PlayerSheet): Pin[] {
  const f = currentFrame(sheet);
  const rolls = sheet.rolls[f];
  if (f < 9) {
    if (rolls.length === 1 && rolls[0] < 10) return pinLayout().filter((p) => p.id > rolls[0]);
    return pinLayout();
  }
  if (rolls.length === 0) return pinLayout();
  if (rolls.length === 1 && rolls[0] < 10) return pinLayout().filter((p) => p.id > rolls[0]);
  if (rolls.length === 1) return pinLayout();
  if (rolls[0] === 10 || rolls[0] + rolls[1] === 10) return pinLayout();
  return pinLayout().filter((p) => p.id > rolls[0] + rolls[1]);
}

/** 补中残瓶的简化：按仍站立的数量从头部保留。 */
export function remainPins(countStanding: number): Pin[] {
  return pinLayout().slice(0, Math.max(0, Math.min(10, countStanding)));
}

export function hintBowl(shot: ShotState): { aimX: number; power: number; reason: string } {
  const mid = (LANE_LEFT + LANE_RIGHT) / 2;
  const standing = standingPins(shot.pins);
  const cx = standing.length ? standing.reduce((s, p) => s + p.x, 0) / standing.length : mid;
  return {
    aimX: cx * 0.85 + mid * 0.15,
    power: standing.length >= 8 ? 520 : 460,
    reason: '可瞄准剩余瓶阵中心并给足力度；提示不会代投，也不保证全中。',
  };
}
