/** 挂钩淘金：钩子摆动抓取金块石头，限时达标过关。 */
import { applyLevelClear, defaultLevelSave, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const HG_SAVE_KEY = 'hook-gold-save';
export const HG_LEVEL_COUNT = 6;
export const HG_W = 360;
export const HG_H = 520;
export const HG_ORIGIN = { x: 180, y: 70 };

export type HgItemKind = 'gold' | 'goldBig' | 'rock' | 'bag' | 'diamond';
export type HgItem = { id: number; x: number; y: number; kind: HgItemKind; r: number; value: number; weight: number; taken: boolean };
export type HgPhase = 'swing' | 'shoot' | 'pull' | 'won' | 'lost' | 'paused';
export type HgState = {
  level: number;
  phase: HgPhase;
  angle: number;
  angVel: number;
  len: number;
  maxLen: number;
  score: number;
  goal: number;
  timeLeft: number;
  items: HgItem[];
  caught: HgItem | null;
  message: string;
};

const LEVELS = [
  { goal: 400, time: 60, items: [['gold',80,300],['rock',200,360],['gold',280,280],['bag',140,400]] as const },
  { goal: 600, time: 55, items: [['gold',60,320],['goldBig',180,380],['rock',260,300],['gold',300,420],['bag',120,250]] as const },
  { goal: 800, time: 55, items: [['diamond',100,360],['rock',200,300],['gold',280,400],['goldBig',60,420],['rock',160,280],['bag',300,320]] as const },
  { goal: 1000, time: 50, items: [['goldBig',80,400],['diamond',200,340],['rock',140,300],['gold',300,380],['rock',240,440],['bag',60,280],['gold',180,260]] as const },
  { goal: 1300, time: 50, items: [['diamond',90,320],['diamond',270,400],['goldBig',180,360],['rock',60,420],['rock',300,280],['gold',140,440],['bag',220,300],['rock',160,260]] as const },
  { goal: 1600, time: 45, items: [['diamond',100,300],['diamond',260,360],['goldBig',180,420],['rock',60,380],['rock',300,300],['gold',140,280],['gold',240,440],['bag',200,260],['rock',120,400]] as const },
];

const KIND: Record<HgItemKind, { r: number; value: number; weight: number }> = {
  gold: { r: 16, value: 100, weight: 1.1 },
  goldBig: { r: 26, value: 250, weight: 1.8 },
  rock: { r: 22, value: 20, weight: 2.4 },
  bag: { r: 18, value: 150, weight: 0.9 },
  diamond: { r: 14, value: 500, weight: 0.7 },
};

export function loadHgSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(HG_SAVE_KEY, HG_LEVEL_COUNT, storage);
}
export function saveHgProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(HG_SAVE_KEY, save, storage);
}

export function createHgLevel(levelIndex0: number): HgState {
  const lv = LEVELS[Math.max(0, Math.min(HG_LEVEL_COUNT - 1, levelIndex0))];
  const items: HgItem[] = lv.items.map((it, i) => {
    const kind = it[0] as HgItemKind;
    const meta = KIND[kind];
    return { id: i + 1, x: it[1], y: it[2], kind, r: meta.r, value: meta.value, weight: meta.weight, taken: false };
  });
  return {
    level: levelIndex0,
    phase: 'swing',
    angle: -0.9,
    angVel: 1.2,
    len: 40,
    maxLen: 460,
    score: 0,
    goal: lv.goal,
    timeLeft: lv.time,
    items,
    caught: null,
    message: '摆动时点一下放出钩子，凑够目标分。',
  };
}

export function hgTip(s: HgState): string {
  const left = s.items.filter((i) => !i.taken);
  if (!left.length) return '场上没有更多可抓物了。';
  const best = [...left].sort((a, b) => b.value / b.weight - a.value / a.weight)[0];
  return '可优先抓「' + best.kind + '」（约 ' + best.value + ' 分）。';
}

export function hgFire(s: HgState): HgState {
  if (s.phase !== 'swing') return s;
  return { ...s, phase: 'shoot', message: '钩子出去了…' };
}

export function hgTogglePause(s: HgState): HgState {
  if (s.phase === 'paused') return { ...s, phase: 'swing', message: '继续摆动。' };
  if (s.phase === 'swing' || s.phase === 'shoot' || s.phase === 'pull') return { ...s, phase: 'paused', message: '已暂停' };
  return s;
}

export function stepHg(s: HgState, dt: number): HgState {
  if (s.phase === 'paused' || s.phase === 'won' || s.phase === 'lost') return s;
  let timeLeft = s.timeLeft - dt;
  if (timeLeft <= 0) {
    timeLeft = 0;
    if (s.score >= s.goal) return { ...s, timeLeft, phase: 'won', message: '达标过关！' };
    return { ...s, timeLeft, phase: 'lost', message: '时间到，差一点点。' };
  }
  if (s.phase === 'swing') {
    let angle = s.angle + s.angVel * dt;
    let angVel = s.angVel;
    if (angle > 0.95) { angle = 0.95; angVel = -Math.abs(angVel); }
    if (angle < -0.95) { angle = -0.95; angVel = Math.abs(angVel); }
    return { ...s, angle, angVel, timeLeft, len: 40 };
  }
  const tipX = HG_ORIGIN.x + Math.sin(s.angle) * s.len;
  const tipY = HG_ORIGIN.y + Math.cos(s.angle) * s.len;
  if (s.phase === 'shoot') {
    let len = s.len + 280 * dt;
    if (len >= s.maxLen || tipY > HG_H - 10 || tipX < 8 || tipX > HG_W - 8) {
      return { ...s, len: Math.min(len, s.maxLen), timeLeft, phase: 'pull', caught: null, message: '空钩收回' };
    }
    for (const it of s.items) {
      if (it.taken) continue;
      if (Math.hypot(tipX - it.x, tipY - it.y) < it.r + 8) {
        return { ...s, len, timeLeft, phase: 'pull', caught: { ...it }, message: '抓到了！' };
      }
    }
    return { ...s, len, timeLeft };
  }
  // pull
  const weight = s.caught ? s.caught.weight : 0.6;
  const speed = 220 / weight;
  let len = s.len - speed * dt;
  if (len <= 40) {
    let score = s.score;
    let items = s.items;
    let message = '继续摆动';
    if (s.caught) {
      score += s.caught.value;
      items = items.map((i) => (i.id === s.caught!.id ? { ...i, taken: true } : i));
      message = '+' + s.caught.value + ' 分';
      if (score >= s.goal) return { ...s, len: 40, score, items, caught: null, timeLeft, phase: 'won', message: '达标过关！' };
    }
    return { ...s, len: 40, score, items, caught: null, timeLeft, phase: 'swing', message };
  }
  return { ...s, len, timeLeft };
}

export function clearHgLevel(save: LevelSave, levelIndex0: number, score: number): LevelSave {
  const stars = score >= LEVELS[levelIndex0].goal * 1.5 ? 3 : score >= LEVELS[levelIndex0].goal * 1.2 ? 2 : 1;
  return applyLevelClear(save, levelIndex0, stars, score, HG_LEVEL_COUNT);
}

export { defaultLevelSave };
