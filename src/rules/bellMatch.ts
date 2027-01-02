/** 德国心脏病：德国心脏病思路。翻水果牌，某种水果总数恰好为 5 时可抢铃。 */

export type Fruit = 'apple' | 'banana' | 'grape' | 'berry' | 'pear';
export const FRUITS: Fruit[] = ['apple', 'banana', 'grape', 'berry', 'pear'];
export const FRUIT_LABEL: Record<Fruit, string> = {
  apple: '苹果', banana: '香蕉', grape: '葡萄', berry: '草莓', pear: '梨',
};
export const FRUIT_EMOJI: Record<Fruit, string> = {
  apple: '🍎', banana: '🍌', grape: '🍇', berry: '🍓', pear: '🍐',
};

export type BellCard = { fruit: Fruit; count: number };
export type BellMode = 'ai' | 'hotseat';
export type BellPhase = 'ready' | 'show' | 'over';

export type BellPlayer = { name: string; score: number; ai: boolean };

export type BellState = {
  mode: BellMode;
  players: BellPlayer[];
  deck: BellCard[];
  open: BellCard[];
  phase: BellPhase;
  seed: number;
  message: string;
  lastBell: { player: number; correct: boolean; fruit: Fruit | null } | null;
  targetScore: number;
  flips: number;
};

function nextSeed(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function shuffle<T>(arr: T[], seed: number): { arr: T[]; seed: number } {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    const r = nextSeed(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return { arr: a, seed: s };
}

export function buildBellDeck(): BellCard[] {
  const deck: BellCard[] = [];
  for (const fruit of FRUITS) {
    for (let count = 1; count <= 5; count++) {
      for (let copy = 0; copy < 2; copy++) deck.push({ fruit, count });
    }
  }
  return deck;
}

export function createBellMatch(mode: BellMode, humanCount: number, seed: number): BellState {
  const humans = mode === 'ai' ? 1 : Math.max(2, Math.min(4, humanCount));
  const total = mode === 'ai' ? 2 : humans;
  const sh = shuffle(buildBellDeck(), seed);
  const players: BellPlayer[] = Array.from({ length: total }, (_, i) => ({
    name: mode === 'ai' && i === 1 ? '电脑' : (i + 1) + '号',
    score: 0,
    ai: mode === 'ai' && i === 1,
  }));
  return {
    mode,
    players,
    deck: sh.arr,
    open: [],
    phase: 'ready',
    seed: sh.seed,
    message: '某种水果在场上露牌总数恰好为 5 时抢铃。抢对 +1 分，抢错 -1 分。先到 5 分获胜。',
    lastBell: null,
    targetScore: 5,
    flips: 0,
  };
}

export function fruitTotals(open: BellCard[]): Record<Fruit, number> {
  const t: Record<Fruit, number> = { apple: 0, banana: 0, grape: 0, berry: 0, pear: 0 };
  for (const c of open) t[c.fruit] += c.count;
  return t;
}

export function ringingFruit(open: BellCard[]): Fruit | null {
  const t = fruitTotals(open);
  for (const f of FRUITS) if (t[f] === 5) return f;
  return null;
}

export function flipCard(s: BellState): BellState {
  if (s.phase === 'over') return s;
  if (s.deck.length === 0) {
    const keep = s.open.slice(-3);
    const rest = s.open.slice(0, Math.max(0, s.open.length - 3));
    const sh = shuffle(rest.length ? rest : buildBellDeck(), s.seed + 3);
    return flipCard({ ...s, deck: sh.arr, open: keep, seed: sh.seed, message: '牌堆用完，已把旧牌洗回。' });
  }
  const card = s.deck[0];
  const open = [...s.open, card];
  const deck = s.deck.slice(1);
  const ring = ringingFruit(open);
  return {
    ...s,
    deck,
    open,
    phase: 'show',
    flips: s.flips + 1,
    lastBell: null,
    message: ring
      ? '场上「' + FRUIT_LABEL[ring] + '」总数为 5！快抢铃！'
      : '翻出 ' + FRUIT_EMOJI[card.fruit] + '×' + card.count + '。还没到 5，可继续翻。',
  };
}

export function ringBell(s: BellState, player: number): BellState {
  if (s.phase !== 'show') return s;
  if (player < 0 || player >= s.players.length) return s;
  const fruit = ringingFruit(s.open);
  const correct = fruit !== null;
  const players = s.players.map((p, i) => {
    if (i !== player) return p;
    return { ...p, score: p.score + (correct ? 1 : -1) };
  });
  const winner = players.findIndex((p) => p.score >= s.targetScore);
  if (correct) {
    return {
      ...s,
      players,
      open: [],
      phase: winner >= 0 ? 'over' : 'ready',
      lastBell: { player, correct: true, fruit },
      message: winner >= 0
        ? players[player].name + ' 抢对并先到 ' + s.targetScore + ' 分，获胜！'
        : players[player].name + ' 抢对「' + FRUIT_LABEL[fruit!] + '」+1 分。继续翻牌。',
    };
  }
  return {
    ...s,
    players,
    phase: 'show',
    lastBell: { player, correct: false, fruit: null },
    message: players[player].name + ' 抢错 -1 分（当前 ' + players[player].score + '）。场上未到 5，可继续翻。',
  };
}

/** 电脑反应延迟建议毫秒：可抢时 450–900，不可抢时不应调用。 */
export function aiRingDelayMs(seed: number): number {
  const r = nextSeed(seed);
  return 450 + Math.floor(r.value * 450);
}

export function shouldAiRing(s: BellState): boolean {
  return s.phase === 'show' && ringingFruit(s.open) !== null;
}
