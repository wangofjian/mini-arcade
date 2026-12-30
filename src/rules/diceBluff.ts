/**
 * 大话骰：每人 5 颗骰，骰盅不公开。叫点为「数量 + 点数」，后叫必须更大。
 * 万能规则：本轮还没有人叫过 1 点时，1 点可当任意点数；一旦有人叫过 1 点，本轮 1 点只算 1。
 * 叫点大小：先比数量，数量相同再比点数，点数顺序 2 < 3 < 4 < 5 < 6 < 1。
 * 每人 1 条命，开盅输的人出局，最后剩下的人获胜。
 */

export type BluffMode = 'solo' | 'pass';
export type Bid = { qty: number; face: number };
export type BluffPhase = 'handover' | 'view' | 'bid' | 'reveal' | 'over';

export type BluffPlayer = { name: string; dice: number[]; alive: boolean; ai: boolean };

export type BluffState = {
  mode: BluffMode;
  players: BluffPlayer[];
  round: number;
  turn: number;
  bid: Bid | null;
  bidder: number | null;
  onesCalled: boolean;
  phase: BluffPhase;
  seed: number;
  log: string[];
  lastReveal: { challenger: number; bidder: number; bid: Bid; actual: number; loser: number; wild: boolean } | null;
  winner: number | null;
  /** 下一轮由谁先叫 */
  starter: number;
};

export function nextSeed(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function faceRank(face: number): number {
  return face === 1 ? 6 : face - 1;
}

export function bidBeats(next: Bid, prev: Bid | null): boolean {
  if (next.qty < 1 || next.face < 1 || next.face > 6) return false;
  if (!prev) return true;
  if (next.qty !== prev.qty) return next.qty > prev.qty;
  return faceRank(next.face) > faceRank(prev.face);
}

export function bidText(b: Bid): string {
  return b.qty + ' 个 ' + b.face;
}

function rollFive(seed: number): { seed: number; dice: number[] } {
  const dice: number[] = [];
  let s = seed;
  for (let i = 0; i < 5; i++) {
    const r = nextSeed(s);
    s = r.seed;
    dice.push(1 + Math.floor(r.value * 6));
  }
  return { seed: s, dice };
}

function firstAliveFrom(players: BluffPlayer[], start: number): number {
  for (let k = 0; k < players.length; k++) {
    const i = (start + k) % players.length;
    if (players[i].alive) return i;
  }
  return start;
}

export function aliveCount(s: BluffState): number {
  return s.players.filter((p) => p.alive).length;
}

export function totalDice(s: BluffState): number {
  return aliveCount(s) * 5;
}

function dealRound(s: BluffState, starter: number): BluffState {
  let seed = s.seed;
  const players = s.players.map((p) => {
    if (!p.alive) return { ...p, dice: [] };
    const r = rollFive(seed);
    seed = r.seed;
    return { ...p, dice: r.dice };
  });
  const turn = firstAliveFrom(players, starter);
  const phase: BluffPhase = players[turn].ai ? 'bid' : s.mode === 'pass' || turn === 0 ? (s.mode === 'pass' ? 'handover' : 'view') : 'bid';
  return { ...s, players, seed, turn, starter: turn, bid: null, bidder: null, onesCalled: false, phase, lastReveal: null };
}

export function createBluff(mode: BluffMode, count: number, seed = 1): BluffState {
  const n = Math.max(2, Math.min(6, count));
  const players: BluffPlayer[] = Array.from({ length: n }, (_, i) => ({
    name: mode === 'solo' ? (i === 0 ? '你' : '电脑' + i) : '玩家' + (i + 1),
    dice: [],
    alive: true,
    ai: mode === 'solo' && i !== 0,
  }));
  const base: BluffState = {
    mode, players, round: 1, turn: 0, bid: null, bidder: null, onesCalled: false, phase: 'handover', seed, log: [], lastReveal: null, winner: null, starter: 0,
  };
  return dealRound(base, 0);
}

/** 当前玩家看完自己的骰子 */
export function revealOwn(s: BluffState): BluffState {
  if (s.phase !== 'handover' && s.phase !== 'view') return s;
  return { ...s, phase: 'bid' };
}

export function startViewing(s: BluffState): BluffState {
  if (s.phase !== 'handover') return s;
  return { ...s, phase: 'view' };
}

export function hideOwn(s: BluffState): BluffState {
  return s;
}

/** 统计场上满足叫点的骰子数 */
export function countBid(s: BluffState, bid: Bid, onesCalled = s.onesCalled): number {
  let n = 0;
  for (const p of s.players) {
    if (!p.alive) continue;
    for (const d of p.dice) {
      if (d === bid.face) n++;
      else if (bid.face !== 1 && d === 1 && !onesCalled) n++;
    }
  }
  return n;
}

function needsHandover(s: BluffState, turn: number): BluffPhase {
  if (s.players[turn].ai) return 'bid';
  return s.mode === 'pass' ? 'handover' : 'bid';
}

export function placeBid(s: BluffState, bid: Bid): BluffState | null {
  if (s.phase !== 'bid' || s.winner !== null) return null;
  if (bid.qty > totalDice(s)) return null;
  if (!bidBeats(bid, s.bid)) return null;
  const turn = s.turn;
  const next = firstAliveFrom(s.players, turn + 1);
  const onesCalled = s.onesCalled || bid.face === 1;
  const log = [...s.log, s.players[turn].name + ' 叫 ' + bidText(bid)];
  return { ...s, bid: { ...bid }, bidder: turn, onesCalled, turn: next, phase: needsHandover(s, next), log };
}

export function challenge(s: BluffState): BluffState | null {
  if (s.phase !== 'bid' || s.bid === null || s.bidder === null) return null;
  const challenger = s.turn;
  const bidder = s.bidder;
  const actual = countBid(s, s.bid);
  const bidTrue = actual >= s.bid.qty;
  const loser = bidTrue ? challenger : bidder;
  const players = s.players.map((p, i) => (i === loser ? { ...p, alive: false } : p));
  const wild = s.bid.face !== 1 && !s.onesCalled;
  const log = [...s.log, s.players[challenger].name + ' 开盅：实际 ' + actual + ' 个，' + (bidTrue ? '叫点成立' : '叫点不成立') + '，' + s.players[loser].name + ' 出局'];
  const alive = players.filter((p) => p.alive).length;
  const winner = alive === 1 ? players.findIndex((p) => p.alive) : null;
  return {
    ...s, players, phase: winner !== null ? 'over' : 'reveal', winner, log,
    lastReveal: { challenger, bidder, bid: s.bid, actual, loser, wild },
    starter: loser,
  };
}

export function nextRound(s: BluffState): BluffState {
  if (s.phase !== 'reveal') return s;
  const n = dealRound({ ...s, round: s.round + 1 }, s.starter);
  return n;
}

/** 电脑估计某叫点成立的概率（只看自己的骰子） */
export function estimateProb(s: BluffState, bid: Bid, me: number): number {
  const mine = s.players[me].dice;
  const wild = bid.face !== 1 && !s.onesCalled && bid.face !== 1;
  let known = 0;
  for (const d of mine) {
    if (d === bid.face) known++;
    else if (wild && d === 1) known++;
  }
  const unknown = (aliveCount(s) - 1) * 5;
  const p = bid.face === 1 ? 1 / 6 : wild ? 2 / 6 : 1 / 6;
  const need = bid.qty - known;
  if (need <= 0) return 1;
  if (need > unknown) return 0;
  // 二项分布尾概率
  let prob = 0;
  const comb = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
  for (let k = need; k <= unknown; k++) prob += comb(unknown, k) * Math.pow(p, k) * Math.pow(1 - p, unknown - k);
  return prob;
}

export function minimalRaise(prev: Bid | null): Bid {
  if (!prev) return { qty: 1, face: 2 };
  if (prev.face === 1) return { qty: prev.qty + 1, face: 2 };
  if (prev.face === 6) return { qty: prev.qty, face: 1 };
  return { qty: prev.qty, face: prev.face + 1 };
}

export type BluffAction = { kind: 'bid'; bid: Bid } | { kind: 'challenge' };

export function aiBluffAction(s: BluffState, rand: () => number = Math.random): BluffAction {
  const me = s.turn;
  if (s.bid) {
    const p = estimateProb(s, s.bid, me);
    if (p < 0.35 || (p < 0.5 && rand() < 0.3)) return { kind: 'challenge' };
  }
  // 选择自己把握较大的最小加叫
  let cand = minimalRaise(s.bid);
  let best: Bid | null = null;
  let bestScore = -Infinity;
  for (let k = 0; k < 8; k++) {
    if (cand.qty > totalDice(s)) break;
    if (bidBeats(cand, s.bid)) {
      const p = estimateProb(s, cand, me);
      const score = p - k * 0.04 + rand() * 0.05;
      if (p >= 0.45 && score > bestScore) { bestScore = score; best = cand; }
    }
    cand = minimalRaise(cand);
  }
  if (!best) {
    if (s.bid) return { kind: 'challenge' };
    best = { qty: 1, face: 2 };
  }
  return { kind: 'bid', bid: best };
}

export type BluffHint = { action: BluffAction | null; reason: string };

export function hintBluff(s: BluffState): BluffHint {
  if (s.phase !== 'bid') return { action: null, reason: '轮到叫点时才能给建议。' };
  const me = s.turn;
  const a = aiBluffAction(s, () => 0.5);
  if (a.kind === 'challenge' && s.bid) {
    const p = estimateProb(s, s.bid, me);
    return { action: a, reason: '建议：开盅。上家叫的「' + bidText(s.bid) + '」按你的骰子估计成立机会约 ' + Math.round(p * 100) + '%。提示只建议，不会代开。' };
  }
  if (a.kind === 'bid') {
    const p = estimateProb(s, a.bid, me);
    return { action: a, reason: '建议：叫「' + bidText(a.bid) + '」，估计成立机会约 ' + Math.round(p * 100) + '%。提示只建议，不会代叫。' };
  }
  return { action: null, reason: '暂时没有建议。' };
}
