/** 质疑出牌：骗子酒馆思路的简化。声明打出目标牌，下家相信或质疑；无饮酒，用生命值淘汰。 */

export type BpMode = 'ai' | 'pass';
export type BpPhase = 'handoff' | 'view' | 'play' | 'react' | 'reveal' | 'over';

export type BpCard = 1 | 2 | 3 | 4 | 5; // 1=目标同名简化为「铜币」等，这里用数字牌面

export const BP_FACES: Record<BpCard, string> = {
  1: '铜币',
  2: '银票',
  3: '玉佩',
  4: '令牌',
  5: '空牌',
};

export type BpPlayer = { name: string; hand: BpCard[]; lives: number; ai: boolean };

export type BpState = {
  mode: BpMode;
  players: BpPlayer[];
  turn: number;
  target: BpCard;
  phase: BpPhase;
  claimCount: number;
  played: BpCard[];
  reactor: number | null;
  seed: number;
  log: string[];
  message: string;
  winner: number | null;
  lastReveal: { truth: boolean; claim: BpCard; cards: BpCard[]; loser: number } | null;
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
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return { arr: a, seed: s };
}

function buildDeck(): BpCard[] {
  const d: BpCard[] = [];
  // 每种实体牌 6 张，空牌 6 张，共 30
  for (const f of [1, 2, 3, 4] as BpCard[]) for (let i = 0; i < 6; i++) d.push(f);
  for (let i = 0; i < 6; i++) d.push(5);
  return d;
}

export function createBluffPlay(mode: BpMode, humanCount: number, seed: number): BpState {
  const total = mode === 'ai' ? Math.max(2, Math.min(4, humanCount + 1)) : Math.max(2, Math.min(4, humanCount));
  const names = Array.from({ length: total }, (_, i) => (mode === 'ai' && i === total - 1 ? '电脑' : (i + 1) + '号'));
  let s = seed;
  const deckSh = shuffle(buildDeck(), s);
  s = deckSh.seed;
  const deck = deckSh.arr;
  const handSize = 5;
  const players: BpPlayer[] = names.map((name, i) => ({
    name,
    hand: deck.slice(i * handSize, i * handSize + handSize),
    lives: 3,
    ai: mode === 'ai' && i === total - 1,
  }));
  const t = nextSeed(s);
  s = t.seed;
  const target = (1 + Math.floor(t.value * 4)) as BpCard;
  return {
    mode,
    players,
    turn: 0,
    target,
    phase: mode === 'pass' ? 'handoff' : 'view',
    claimCount: 1,
    played: [],
    reactor: null,
    seed: s,
    log: ['本局目标牌是「' + BP_FACES[target] + '」。每人 3 条命，出完或质疑后继续。'],
    message: mode === 'pass'
      ? '请把手机交给 ' + players[0].name + '，确认无人偷看后再查看手牌。'
      : '你是 ' + players[0].name + '。选择 1～3 张牌声明为「' + BP_FACES[target] + '」。',
    winner: null,
    lastReveal: null,
  };
}

export function beginView(s: BpState): BpState {
  if (s.phase !== 'handoff') return s;
  return {
    ...s,
    phase: 'view',
    message: s.players[s.turn].name + ' 请出 1～3 张牌，并声明它们都是「' + BP_FACES[s.target] + '」。',
  };
}

function aliveIndices(s: BpState): number[] {
  return s.players.map((p, i) => (p.lives > 0 ? i : -1)).filter((i) => i >= 0);
}

function nextAlive(s: BpState, from: number): number {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (s.players[i].lives > 0) return i;
  }
  return from;
}

export function playClaim(s: BpState, indices: number[]): BpState {
  if ((s.phase !== 'view' && s.phase !== 'play') || s.winner !== null) return s;
  if (indices.length < 1 || indices.length > 3) return { ...s, message: '一次请出 1 到 3 张牌。' };
  const uniq = [...new Set(indices)].sort((a, b) => b - a);
  const hand = s.players[s.turn].hand;
  if (uniq.some((i) => i < 0 || i >= hand.length)) return s;
  const played = uniq.map((i) => hand[i]);
  const newHand = hand.filter((_, i) => !uniq.includes(i));
  const players = s.players.map((p, i) => (i === s.turn ? { ...p, hand: newHand } : p));
  const reactor = nextAlive(s, s.turn);
  return {
    ...s,
    players,
    played,
    claimCount: played.length,
    phase: 'react',
    reactor,
    message: players[s.turn].name + ' 声明打出 ' + played.length + ' 张「' + BP_FACES[s.target] + '」。'
      + players[reactor].name + ' 请选择相信或质疑。',
  };
}

export function trustClaim(s: BpState): BpState {
  if (s.phase !== 'react' || s.reactor === null) return s;
  // 牌进入弃置（本简化不再回收），下家出牌
  const turn = s.reactor;
  const modePass = s.mode === 'pass';
  return {
    ...s,
    turn,
    played: [],
    reactor: null,
    phase: modePass ? 'handoff' : 'view',
    message: modePass
      ? '相信过牌。请把手机交给 ' + s.players[turn].name + '。'
      : '相信过牌。轮到 ' + s.players[turn].name + ' 出牌。',
    log: [...s.log, s.players[s.turn].name + ' 的声明被相信。'],
  };
}

export function challengeClaim(s: BpState): BpState {
  if (s.phase !== 'react' || s.reactor === null) return s;
  const truth = s.played.every((c) => c === s.target || c === 5);
  // 空牌（5）可冒充目标：简化规则——空牌算作合法目标声明
  const ok = s.played.every((c) => c === s.target || c === 5);
  const loser = ok ? s.reactor : s.turn;
  const players = s.players.map((p, i) => (i === loser ? { ...p, lives: p.lives - 1 } : p));
  const alive = players.filter((p) => p.lives > 0);
  const lastReveal = { truth: ok, claim: s.target, cards: s.played.slice(), loser };
  if (alive.length === 1) {
    const winner = players.findIndex((p) => p.lives > 0);
    return {
      ...s, players, phase: 'over', winner, lastReveal, reactor: null, played: [],
      message: (ok ? '声明为真，质疑者' : '声明有假，出牌者') + ' ' + players[loser].name + ' 失去 1 命。' + players[winner].name + ' 获胜！',
      log: [...s.log, '质疑翻开：' + s.played.map((c) => BP_FACES[c]).join('、') + '。' + players[loser].name + ' -1 命。'],
    };
  }
  // 若出牌者手牌已空且仍存活，也算一种优势但继续
  const turn = nextAlive({ ...s, players }, loser);
  return {
    ...s,
    players,
    turn,
    played: [],
    reactor: null,
    lastReveal,
    phase: s.mode === 'pass' ? 'handoff' : 'view',
    message: (ok ? '声明成立（含空牌可冒充）。质疑者' : '声明不实。出牌者')
      + ' ' + players[loser].name + ' 失去 1 命（剩 ' + players[loser].lives + '）。下一位：' + players[turn].name,
    log: [...s.log, '质疑翻开：' + s.played.map((c) => BP_FACES[c]).join('、') + '。' + players[loser].name + ' -1 命。'],
  };
}

export function hideHand(s: BpState): BpState {
  if (s.phase !== 'view' && s.phase !== 'play') return s;
  return { ...s, phase: 'handoff', message: '已隐藏。请把手机交给 ' + s.players[s.turn].name + '。' };
}

/** 电脑：尽量出目标牌或空牌；否则随便出并指望不被抓。 */
export function aiChoosePlay(s: BpState): number[] {
  const hand = s.players[s.turn].hand;
  const good: number[] = [];
  hand.forEach((c, i) => { if (c === s.target || c === 5) good.push(i); });
  if (good.length > 0) return good.slice(0, Math.min(2, good.length));
  return [0];
}

export function aiShouldChallenge(s: BpState): boolean {
  // 简单：若声称张数>=2 有 40% 质疑，否则 20%
  const r = nextSeed(s.seed + s.turn * 17 + s.claimCount * 3);
  const p = s.claimCount >= 2 ? 0.4 : 0.2;
  return r.value < p;
}
