/** 快艇骰子：5 颗六面骰，每回合最多掷 3 次，标准 13 项计分表。 */

export const YACHT_SAVE_KEY = 'yacht-dice-save';

export type CategoryId =
  | 'ones' | 'twos' | 'threes' | 'fours' | 'fives' | 'sixes'
  | 'threeKind' | 'fourKind' | 'fullHouse' | 'smallStraight' | 'largeStraight' | 'yacht' | 'chance';

export type Category = { id: CategoryId; label: string; upper: boolean; note: string };

export const CATEGORIES: Category[] = [
  { id: 'ones', label: '一点', upper: true, note: '所有一点之和' },
  { id: 'twos', label: '二点', upper: true, note: '所有二点之和' },
  { id: 'threes', label: '三点', upper: true, note: '所有三点之和' },
  { id: 'fours', label: '四点', upper: true, note: '所有四点之和' },
  { id: 'fives', label: '五点', upper: true, note: '所有五点之和' },
  { id: 'sixes', label: '六点', upper: true, note: '所有六点之和' },
  { id: 'threeKind', label: '三条', upper: false, note: '至少三颗相同，记全部点数和' },
  { id: 'fourKind', label: '四条', upper: false, note: '至少四颗相同，记全部点数和' },
  { id: 'fullHouse', label: '葫芦', upper: false, note: '三颗相同加一对，25 分' },
  { id: 'smallStraight', label: '小顺', upper: false, note: '四颗连续，30 分' },
  { id: 'largeStraight', label: '大顺', upper: false, note: '五颗连续，40 分' },
  { id: 'yacht', label: '快艇', upper: false, note: '五颗相同，50 分' },
  { id: 'chance', label: '全选', upper: false, note: '全部点数之和' },
];

export type ScoreCard = Partial<Record<CategoryId, number>>;

export type YachtState = {
  dice: number[];
  held: boolean[];
  /** 本回合已掷次数 0–3 */
  rolls: number;
  cards: [ScoreCard, ScoreCard];
  turn: 0 | 1;
  mode: 'solo' | 'two';
  seed: number;
};

export function createYacht(mode: 'solo' | 'two' = 'solo', seed = 1): YachtState {
  return { dice: [1, 1, 1, 1, 1], held: [false, false, false, false, false], rolls: 0, cards: [{}, {}], turn: 0, mode, seed };
}

function rollDie(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { seed: s, value: 1 + Math.floor(v * 6) };
}

export function rollYacht(s: YachtState, rand?: () => number): YachtState {
  if (s.rolls >= 3 || isFinished(s)) return s;
  let seed = s.seed;
  const dice = s.dice.map((d, i) => {
    if (s.rolls > 0 && s.held[i]) return d;
    if (rand) return 1 + Math.floor(rand() * 6);
    const r = rollDie(seed);
    seed = r.seed;
    return r.value;
  });
  return { ...s, dice, held: s.rolls === 0 ? [false, false, false, false, false] : s.held.slice(), rolls: s.rolls + 1, seed };
}

export function toggleHold(s: YachtState, i: number): YachtState {
  if (s.rolls === 0 || s.rolls >= 3 || i < 0 || i > 4) return s;
  const held = s.held.slice();
  held[i] = !held[i];
  return { ...s, held };
}

function counts(dice: number[]): number[] {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  return c;
}

function hasRun(c: number[], len: number): boolean {
  let run = 0;
  for (let f = 1; f <= 6; f++) {
    run = c[f] > 0 ? run + 1 : 0;
    if (run >= len) return true;
  }
  return false;
}

export function scoreCategory(id: CategoryId, dice: number[]): number {
  const c = counts(dice);
  const sum = dice.reduce((a, b) => a + b, 0);
  const face = (f: number) => c[f] * f;
  switch (id) {
    case 'ones': return face(1);
    case 'twos': return face(2);
    case 'threes': return face(3);
    case 'fours': return face(4);
    case 'fives': return face(5);
    case 'sixes': return face(6);
    case 'threeKind': return c.some((n) => n >= 3) ? sum : 0;
    case 'fourKind': return c.some((n) => n >= 4) ? sum : 0;
    case 'fullHouse': {
      const vals = c.filter((n) => n > 0).sort();
      return vals.length === 2 && vals[0] === 2 && vals[1] === 3 ? 25 : 0;
    }
    case 'smallStraight': return hasRun(c, 4) ? 30 : 0;
    case 'largeStraight': return hasRun(c, 5) ? 40 : 0;
    case 'yacht': return c.some((n) => n === 5) ? 50 : 0;
    case 'chance': return sum;
  }
}

export const UPPER_IDS: CategoryId[] = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];

export function upperSum(card: ScoreCard): number {
  return UPPER_IDS.reduce((a, id) => a + (card[id] ?? 0), 0);
}

export function upperBonus(card: ScoreCard): number {
  return upperSum(card) >= 63 ? 35 : 0;
}

export function totalScore(card: ScoreCard): number {
  return CATEGORIES.reduce((a, cat) => a + (card[cat.id] ?? 0), 0) + upperBonus(card);
}

export function filledCount(card: ScoreCard): number {
  return CATEGORIES.filter((c) => card[c.id] !== undefined).length;
}

export function isFinished(s: YachtState): boolean {
  if (s.mode === 'solo') return filledCount(s.cards[0]) === 13;
  return filledCount(s.cards[0]) === 13 && filledCount(s.cards[1]) === 13;
}

/** 把当前骰面填入当前玩家的某一项，然后换手。 */
export function scoreInto(s: YachtState, id: CategoryId): YachtState {
  if (s.rolls === 0 || isFinished(s)) return s;
  const card = s.cards[s.turn];
  if (card[id] !== undefined) return s;
  const next: ScoreCard = { ...card, [id]: scoreCategory(id, s.dice) };
  const cards: [ScoreCard, ScoreCard] = s.turn === 0 ? [next, s.cards[1]] : [s.cards[0], next];
  let turn: 0 | 1 = s.turn;
  if (s.mode === 'two') {
    const other: 0 | 1 = s.turn === 0 ? 1 : 0;
    turn = filledCount(cards[other]) < 13 ? other : s.turn;
  }
  return { ...s, cards, turn, rolls: 0, held: [false, false, false, false, false] };
}

export type YachtHint = { category: CategoryId | null; hold: boolean[] | null; reason: string };

export function hintYacht(s: YachtState): YachtHint {
  if (isFinished(s)) return { category: null, hold: null, reason: '本局已结束。' };
  if (s.rolls === 0) return { category: null, hold: null, reason: '先掷一次骰子，再根据点数决定保留哪些。提示不会代掷。' };
  const card = s.cards[s.turn];
  const open = CATEGORIES.filter((c) => card[c.id] === undefined);
  let best: Category | null = null;
  let bestScore = -1;
  for (const c of open) {
    const v = scoreCategory(c.id, s.dice);
    if (v > bestScore) {
      bestScore = v;
      best = c;
    }
  }
  const c = counts(s.dice);
  let hold: boolean[] | null = null;
  let holdText = '';
  if (s.rolls < 3) {
    let face = 1;
    for (let f = 2; f <= 6; f++) if (c[f] > c[face] || (c[f] === c[face] && f > face)) face = f;
    if (c[face] >= 2) {
      hold = s.dice.map((d) => d === face);
      holdText = '若想再掷，可保留 ' + c[face] + ' 颗' + face + '点';
    } else {
      const uniq = new Set(s.dice);
      const runs = [[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]];
      const run = runs.find((r) => r.filter((x) => uniq.has(x)).length >= 3);
      if (run && (card.smallStraight === undefined || card.largeStraight === undefined)) {
        const seen = new Set<number>();
        hold = s.dice.map((d) => {
          if (run.includes(d) && !seen.has(d)) {
            seen.add(d);
            return true;
          }
          return false;
        });
        holdText = '若想凑顺子，可保留 ' + run.filter((x) => uniq.has(x)).join('、');
      } else {
        hold = s.dice.map((d) => d >= 5);
        holdText = '点数较散，可只保留 5、6 点';
      }
    }
  }
  const catText = best ? '当前骰面填「' + best.label + '」可得 ' + bestScore + ' 分' : '';
  const reason = [catText, holdText].filter(Boolean).join('；') + '。提示只建议，不会代填或代锁。';
  return { category: best ? best.id : null, hold, reason };
}

export type StorageLike = { getItem(key: string): string | null; setItem(key: string, value: string): void };

function safeStorage(): StorageLike | null {
  try {
    const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') return null;
    return ls;
  } catch {
    return null;
  }
}

export function loadYachtBest(storage?: StorageLike | null): number {
  const store = storage === undefined ? safeStorage() : storage;
  if (!store) return 0;
  try {
    const raw = store.getItem(YACHT_SAVE_KEY);
    if (!raw) return 0;
    const v = JSON.parse(raw) as { best?: unknown };
    const best = typeof v?.best === 'number' ? v.best : Number(raw);
    return Number.isFinite(best) && best > 0 ? Math.floor(best) : 0;
  } catch {
    return 0;
  }
}

export function saveYachtBest(best: number, storage?: StorageLike | null): boolean {
  const store = storage === undefined ? safeStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(YACHT_SAVE_KEY, JSON.stringify({ best: Math.max(0, Math.floor(best)) }));
    return true;
  } catch {
    return false;
  }
}
