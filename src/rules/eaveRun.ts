/** 屋檐疾走：短程自动跑酷，跳跃或滑铲躲障碍。提示只标出前方危险，不代跳。 */

export const ER_SAVE_KEY = 'eave-run-save';
export const ER_LEVEL_COUNT = 4;

export type HazardKind = 'gap' | 'beam' | 'lantern';
export type Hazard = { kind: HazardKind; x: number; w: number };
export type EaveLevel = { length: number; hazards: Hazard[]; timeLimit: number };
export type RunnerInput = { jump: boolean; slide: boolean };
export type RunnerState = {
  x: number;
  y: number;
  vy: number;
  slide: number;
  alive: boolean;
  finished: boolean;
  time: number;
  fail: HazardKind | 'time' | null;
};

export const ER_LEVELS: EaveLevel[] = [
  { length: 1800, timeLimit: 16, hazards: [{ kind: 'gap', x: 520, w: 90 }, { kind: 'lantern', x: 900, w: 40 }, { kind: 'gap', x: 1300, w: 100 }] },
  { length: 2100, timeLimit: 17, hazards: [{ kind: 'gap', x: 480, w: 100 }, { kind: 'beam', x: 820, w: 70 }, { kind: 'gap', x: 1200, w: 110 }, { kind: 'lantern', x: 1600, w: 44 }] },
  { length: 2300, timeLimit: 18, hazards: [{ kind: 'beam', x: 420, w: 60 }, { kind: 'gap', x: 700, w: 110 }, { kind: 'lantern', x: 1040, w: 40 }, { kind: 'gap', x: 1400, w: 120 }, { kind: 'beam', x: 1800, w: 80 }] },
  { length: 2500, timeLimit: 19, hazards: [{ kind: 'gap', x: 400, w: 90 }, { kind: 'lantern', x: 700, w: 40 }, { kind: 'beam', x: 980, w: 70 }, { kind: 'gap', x: 1280, w: 130 }, { kind: 'lantern', x: 1680, w: 44 }, { kind: 'gap', x: 2000, w: 120 }] },
];

export const RUN_SPEED = 220;
export const GRAVITY = 1500;
export const JUMP_V = 720;
export const GROUND = 0;
export const SLIDE_TIME = 0.42;

export function createRunner(): RunnerState {
  return { x: 40, y: GROUND, vy: 0, slide: 0, alive: true, finished: false, time: 0, fail: null };
}

export function onGround(s: RunnerState): boolean {
  return s.y <= GROUND + 0.01;
}

export function stepRunner(s: RunnerState, level: EaveLevel, input: RunnerInput, dt: number): RunnerState {
  if (!s.alive || s.finished) return s;
  const next: RunnerState = { ...s, time: s.time + dt };
  if (next.time > level.timeLimit) {
    next.alive = false;
    next.fail = 'time';
    return next;
  }
  if (input.jump && onGround(next) && next.slide <= 0) {
    next.vy = JUMP_V;
    next.y = GROUND + 0.01;
  }
  if (input.slide && onGround(next) && next.vy <= 0) next.slide = SLIDE_TIME;
  if (next.slide > 0) next.slide = Math.max(0, next.slide - dt);
  next.x += RUN_SPEED * dt;
  if (!onGround(next) || next.vy > 0) {
    next.vy -= GRAVITY * dt;
    next.y += next.vy * dt;
    if (next.y <= GROUND) {
      next.y = GROUND;
      next.vy = 0;
    }
  }
  const bodyLow = next.slide > 0 ? 4 : 0;
  const bodyHigh = next.slide > 0 ? 26 : next.y + 46;
  const feet = next.y;
  for (const h of level.hazards) {
    const overlap = next.x + 16 > h.x && next.x - 8 < h.x + h.w;
    if (!overlap) continue;
    if (h.kind === 'gap') {
      if (feet <= GROUND + 2) {
        next.alive = false;
        next.fail = 'gap';
        break;
      }
    } else if (h.kind === 'beam') {
      // 低梁，滑铲可通过
      if (bodyHigh > 28) {
        next.alive = false;
        next.fail = 'beam';
        break;
      }
    } else if (h.kind === 'lantern') {
      // 半空灯笼，跳过或需高于灯
      const lanternLow = 28;
      const lanternHigh = 70;
      const head = next.slide > 0 ? 26 : next.y + 46;
      const top = next.y + (next.slide > 0 ? 26 : 46);
      if (top > lanternLow && feet < lanternHigh && !((next.y > lanternHigh - 2) || bodyLow > 0 && head < lanternLow)) {
        // jump over if y is high enough; slide does not help (lantern is mid-air). slide still hits if height overlaps
        if (!(next.y + 8 >= lanternHigh)) {
          next.alive = false;
          next.fail = 'lantern';
          break;
        }
      }
    }
  }
  if (next.alive && next.x >= level.length) next.finished = true;
  return next;
}


export function jumpFlight(): number {
  return (RUN_SPEED * 2 * JUMP_V) / GRAVITY;
}

export function inActionWindow(h: Hazard, x: number): boolean {
  const dist = h.x - x;
  if (h.kind === 'gap') {
    const maxDist = Math.max(40, jumpFlight() - h.w - 24);
    return dist > 26 && dist < maxDist;
  }
  if (h.kind === 'lantern') return dist > 20 && dist < 88;
  return dist > -8 && dist < 56;
}

export function nextHazard(level: EaveLevel, x: number): Hazard | null {
  let best: Hazard | null = null;
  for (const h of level.hazards) {
    if (h.x + h.w < x - 10) continue;
    if (!best || h.x < best.x) best = h;
  }
  return best;
}

export type EaveHint = { hazard: Hazard | null; action: 'jump' | 'slide' | 'run'; reason: string };

export function hintEave(level: EaveLevel, x: number): EaveHint {
  const h = nextHazard(level, x);
  if (!h) return { hazard: null, action: 'run', reason: '前方暂无障碍，保持跑动即可。' };
  if (h.kind === 'gap') return { hazard: h, action: 'jump', reason: '前方屋檐缺口，可在接近时起跳；提示不会代跳。' };
  if (h.kind === 'beam') return { hazard: h, action: 'slide', reason: '前方有低梁，需要滑铲；不会自动滑行。' };
  return { hazard: h, action: 'jump', reason: '前方有灯笼，需要跳过；不是唯一路线。' };
}

export function starsForRun(level: EaveLevel, state: RunnerState): number {
  if (!state.finished || !state.alive) return 0;
  const remain = level.timeLimit - state.time;
  if (remain >= 5) return 3;
  if (remain >= 2.5) return 2;
  return 1;
}
