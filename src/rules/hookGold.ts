/** 黄金矿工：钩子摆动抓取金块石头，限时达标；关间可用金币买道具。 */
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const HG_SAVE_KEY = 'hook-gold-save';
export const HG_LEVEL_COUNT = 6;
export const HG_W = 360;
export const HG_H = 520;
export const HG_ORIGIN = { x: 180, y: 70 };

export type HgItemKind = 'gold' | 'goldBig' | 'rock' | 'bag' | 'diamond';
export type HgItem = { id: number; x: number; y: number; kind: HgItemKind; r: number; value: number; weight: number; taken: boolean };
export type HgPhase = 'swing' | 'shoot' | 'pull' | 'won' | 'lost' | 'paused' | 'shop';
export type HgShopId = 'clock' | 'strength' | 'lucky' | 'bomb';
export type HgBuffs = { extraTime: number; strength: number; lucky: number; bombs: number };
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
  coins: number;
  buffs: HgBuffs;
};

export const HG_SHOP: { id: HgShopId; name: string; desc: string; cost: number }[] = [
  { id: 'clock', name: '怀表', desc: '下一关开始时间 +8 秒', cost: 180 },
  { id: 'strength', name: '强力钩', desc: '下一关拉回速度更快', cost: 220 },
  { id: 'lucky', name: '幸运符', desc: '下一关抓到的价值 +20%', cost: 260 },
  { id: 'bomb', name: '小炸药', desc: '下一关可丢弃一次钩上的石头', cost: 150 },
];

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

const emptyBuffs = (): HgBuffs => ({ extraTime: 0, strength: 0, lucky: 0, bombs: 0 });

export function loadHgSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(HG_SAVE_KEY, HG_LEVEL_COUNT, storage);
}
export function saveHgProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(HG_SAVE_KEY, save, storage);
}

export function createHgLevel(levelIndex0: number, coins = 0, buffs: HgBuffs = emptyBuffs()): HgState {
  const lv = LEVELS[Math.max(0, Math.min(HG_LEVEL_COUNT - 1, levelIndex0))];
  const items: HgItem[] = lv.items.map((it, i) => {
    const kind = it[0] as HgItemKind;
    const meta = KIND[kind];
    const value = Math.round(meta.value * (1 + buffs.lucky * 0.2));
    return { id: i + 1, x: it[1], y: it[2], kind, r: meta.r, value, weight: meta.weight, taken: false };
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
    timeLeft: lv.time + buffs.extraTime * 8,
    items,
    caught: null,
    message: buffs.bombs || buffs.strength || buffs.lucky || buffs.extraTime
      ? '道具已生效，摆动时点一下放出钩子。'
      : '摆动时点一下放出钩子，凑够目标分。',
    coins,
    buffs: { ...buffs, extraTime: 0, strength: buffs.strength, lucky: 0, bombs: buffs.bombs },
  };
}

export function hgTip(s: HgState): string {
  if (s.phase === 'shop') return '用本关赚到的分数换金币买下一关道具，或直接进入下一关。';
  const left = s.items.filter((i) => !i.taken);
  if (!left.length) return '场上没有更多可抓物了。';
  const best = [...left].sort((a, b) => b.value / b.weight - a.value / a.weight)[0];
  const label: Record<HgItemKind, string> = { gold: '小金块', goldBig: '大金块', rock: '石头', bag: '福袋', diamond: '钻石' };
  return '可优先抓「' + label[best.kind] + '」（约 ' + best.value + ' 分）。';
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

export function hgBombRock(s: HgState): HgState {
  if (s.phase !== 'pull' || !s.caught || s.caught.kind !== 'rock' || s.buffs.bombs <= 0) return s;
  return {
    ...s,
    phase: 'swing',
    len: 40,
    caught: null,
    buffs: { ...s.buffs, bombs: s.buffs.bombs - 1 },
    message: '炸药丢掉了石头！',
  };
}

export function hgBuy(s: HgState, id: HgShopId): HgState {
  if (s.phase !== 'shop') return s;
  const item = HG_SHOP.find((x) => x.id === id);
  if (!item || s.coins < item.cost) return { ...s, message: '金币不够。' };
  const buffs = { ...s.buffs };
  if (id === 'clock') buffs.extraTime += 1;
  if (id === 'strength') buffs.strength += 1;
  if (id === 'lucky') buffs.lucky += 1;
  if (id === 'bomb') buffs.bombs += 1;
  return { ...s, coins: s.coins - item.cost, buffs, message: '已购买「' + item.name + '」。' };
}

export function hgLeaveShop(s: HgState): HgState {
  if (s.phase !== 'shop') return s;
  const nextLevel = Math.min(HG_LEVEL_COUNT - 1, s.level + 1);
  // strength persists into next create via buffs.strength count
  return createHgLevel(nextLevel, s.coins, {
    extraTime: s.buffs.extraTime,
    strength: s.buffs.strength,
    lucky: s.buffs.lucky,
    bombs: s.buffs.bombs,
  });
}

function tipOf(s: HgState): { x: number; y: number } {
  return {
    x: HG_ORIGIN.x + Math.sin(s.angle) * s.len,
    y: HG_ORIGIN.y + Math.cos(s.angle) * s.len,
  };
}

export function stepHg(s: HgState, dt: number): HgState {
  if (s.phase === 'paused' || s.phase === 'won' || s.phase === 'lost' || s.phase === 'shop') return s;
  let next = { ...s, items: s.items.map((i) => ({ ...i })) };
  next.timeLeft -= dt;
  if (next.timeLeft <= 0) {
    if (next.score >= next.goal) {
      const gain = Math.max(0, next.score - next.goal) + Math.floor(next.score * 0.15);
      return {
        ...next,
        timeLeft: 0,
        phase: next.level >= HG_LEVEL_COUNT - 1 ? 'won' : 'shop',
        coins: next.coins + gain,
        message: next.level >= HG_LEVEL_COUNT - 1 ? '全部关卡达标！' : '达标！进入关间商店（+' + gain + ' 金币）',
      };
    }
    return { ...next, timeLeft: 0, phase: 'lost', message: '时间到，差一点点。' };
  }

  if (next.phase === 'swing') {
    next.angle += next.angVel * dt;
    if (next.angle > 1.05) { next.angle = 1.05; next.angVel = -Math.abs(next.angVel); }
    if (next.angle < -1.05) { next.angle = -1.05; next.angVel = Math.abs(next.angVel); }
    return next;
  }

  if (next.phase === 'shoot') {
    next.len += 280 * dt;
    const tip = tipOf(next);
    for (const it of next.items) {
      if (it.taken) continue;
      if (Math.hypot(it.x - tip.x, it.y - tip.y) <= it.r + 8) {
        it.taken = true;
        next.caught = { ...it };
        next.phase = 'pull';
        next.message = '抓到了！';
        return next;
      }
    }
    if (next.len >= next.maxLen) {
      next.phase = 'pull';
      next.message = '空钩收回';
    }
    return next;
  }

  if (next.phase === 'pull') {
    const weight = next.caught ? next.caught.weight : 0.6;
    const boost = 1 + next.buffs.strength * 0.35;
    next.len -= (210 * boost) / weight * dt;
    if (next.caught) {
      const tip = tipOf(next);
      next.caught = { ...next.caught, x: tip.x, y: tip.y };
    }
    if (next.len <= 40) {
      next.len = 40;
      if (next.caught) {
        next.score += next.caught.value;
        next.message = '收入 ' + next.caught.value + ' 分';
        next.caught = null;
      }
      if (next.score >= next.goal) {
        const gain = Math.max(0, next.score - next.goal) + Math.floor(next.score * 0.15);
        return {
          ...next,
          phase: next.level >= HG_LEVEL_COUNT - 1 ? 'won' : 'shop',
          coins: next.coins + gain,
          message: next.level >= HG_LEVEL_COUNT - 1 ? '全部关卡达标！' : '达标！进入关间商店（+' + gain + ' 金币）',
        };
      }
      if (next.items.every((i) => i.taken)) {
        if (next.score >= next.goal) {
          const gain = Math.max(0, next.score - next.goal) + Math.floor(next.score * 0.15);
          return {
            ...next,
            phase: next.level >= HG_LEVEL_COUNT - 1 ? 'won' : 'shop',
            coins: next.coins + gain,
            message: next.level >= HG_LEVEL_COUNT - 1 ? '全部关卡达标！' : '达标！进入关间商店（+' + gain + ' 金币）',
          };
        }
        return { ...next, phase: 'lost', message: '东西抓完了，分数还不够。' };
      }
      next.phase = 'swing';
    }
    return next;
  }
  return next;
}

export function clearHgLevel(save: LevelSave, level: number, score: number): LevelSave {
  const stars = score >= 1400 ? 3 : score >= 800 ? 2 : 1;
  return applyLevelClear(save, level, stars, score, HG_LEVEL_COUNT);
}
