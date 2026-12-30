/**
 * 双陆棋：24 点，双方各 15 子，两颗骰子（对子走四次）。不做加倍骰。
 * 点位编号 0–23。白方（0）从 23 走向 0，黑方（1）从 0 走向 23。
 * points[i] > 0 表示白方子数，< 0 表示黑方子数。
 */

export type BSide = 0 | 1;
export type BackgammonState = {
  points: number[];
  bar: [number, number];
  off: [number, number];
  turn: BSide;
  /** 本回合掷出的骰子 */
  dice: [number, number] | null;
  /** 尚未使用的骰点 */
  remaining: number[];
  /** 本回合开始时的局面，用于判断是否已动过 */
  winner: BSide | null;
};

/** from = -1 表示从己方被打回区（bar）进入；to = 24 表示离盘 */
export type BgMove = { from: number; to: number; die: number; hit: boolean };

export function createBackgammon(): BackgammonState {
  const points = Array(24).fill(0);
  points[23] = 2; points[12] = 5; points[7] = 3; points[5] = 5;
  points[0] = -2; points[11] = -5; points[16] = -3; points[18] = -5;
  return { points, bar: [0, 0], off: [0, 0], turn: 0, dice: null, remaining: [], winner: null };
}

export function bgSideName(side: BSide): string {
  return side === 0 ? '白方' : '黑方';
}

const count = (s: BackgammonState, side: BSide, i: number) => (side === 0 ? Math.max(0, s.points[i]) : Math.max(0, -s.points[i]));
const oppCount = (s: BackgammonState, side: BSide, i: number) => (side === 0 ? Math.max(0, -s.points[i]) : Math.max(0, s.points[i]));

export function rollBackgammon(s: BackgammonState, rand: () => number = Math.random): BackgammonState {
  if (s.winner !== null || s.dice !== null) return s;
  const a = 1 + Math.floor(rand() * 6);
  const b = 1 + Math.floor(rand() * 6);
  const remaining = a === b ? [a, a, a, a] : [a, b];
  return { ...s, dice: [a, b], remaining };
}

export function allInHome(s: BackgammonState, side: BSide): boolean {
  if (s.bar[side] > 0) return false;
  if (side === 0) {
    for (let i = 6; i < 24; i++) if (count(s, 0, i) > 0) return false;
  } else {
    for (let i = 0; i < 18; i++) if (count(s, 1, i) > 0) return false;
  }
  return true;
}

function canLand(s: BackgammonState, side: BSide, to: number): boolean {
  return oppCount(s, side, to) <= 1;
}

/** 当前剩余骰点下，某一步的所有合法单步 */
export function singleMoves(s: BackgammonState): BgMove[] {
  if (s.winner !== null || s.remaining.length === 0) return [];
  const side = s.turn;
  const dice = [...new Set(s.remaining)];
  const out: BgMove[] = [];
  for (const die of dice) {
    if (s.bar[side] > 0) {
      const to = side === 0 ? 24 - die : die - 1;
      if (canLand(s, side, to)) out.push({ from: -1, to, die, hit: oppCount(s, side, to) === 1 });
      continue;
    }
    const home = allInHome(s, side);
    for (let i = 0; i < 24; i++) {
      if (count(s, side, i) === 0) continue;
      const to = side === 0 ? i - die : i + die;
      if (to >= 0 && to <= 23) {
        if (canLand(s, side, to)) out.push({ from: i, to, die, hit: oppCount(s, side, to) === 1 });
        continue;
      }
      if (!home) continue;
      const need = side === 0 ? i + 1 : 24 - i;
      if (die === need) { out.push({ from: i, to: 24, die, hit: false }); continue; }
      if (die > need) {
        // 只有没有更远的子时才能用大点数离盘
        let farther = false;
        if (side === 0) { for (let k = i + 1; k <= 5; k++) if (count(s, 0, k) > 0) farther = true; }
        else { for (let k = i - 1; k >= 18; k--) if (count(s, 1, k) > 0) farther = true; }
        if (!farther) out.push({ from: i, to: 24, die, hit: false });
      }
    }
  }
  return out;
}

export function applySingle(s: BackgammonState, m: BgMove): BackgammonState | null {
  const legal = singleMoves(s).find((x) => x.from === m.from && x.to === m.to && x.die === m.die);
  if (!legal) return null;
  const side = s.turn;
  const opp: BSide = side === 0 ? 1 : 0;
  const sign = side === 0 ? 1 : -1;
  const points = s.points.slice();
  const bar: [number, number] = [s.bar[0], s.bar[1]];
  const off: [number, number] = [s.off[0], s.off[1]];
  if (m.from === -1) bar[side] -= 1;
  else points[m.from] -= sign;
  if (m.to === 24) off[side] += 1;
  else {
    if (oppCount(s, side, m.to) === 1) {
      points[m.to] = 0;
      bar[opp] += 1;
    }
    points[m.to] += sign;
  }
  const remaining = s.remaining.slice();
  remaining.splice(remaining.indexOf(m.die), 1);
  const winner = off[side] === 15 ? side : null;
  return { ...s, points, bar, off, remaining, winner };
}

type Seq = { moves: BgMove[]; end: BackgammonState };

function sequences(s: BackgammonState): Seq[] {
  const out: Seq[] = [];
  const walk = (cur: BackgammonState, moves: BgMove[]) => {
    const next = cur.winner === null ? singleMoves(cur) : [];
    if (next.length === 0) {
      if (moves.length > 0) out.push({ moves, end: cur });
      return;
    }
    for (const m of next) walk(applySingle(cur, m)!, [...moves, m]);
  };
  walk(s, []);
  return out;
}

/** 过滤出满足「尽量用完骰子」与「只能用一颗时用较大者」的完整走法 */
export function legalSequences(s: BackgammonState): BgMove[][] {
  if (s.dice === null) return [];
  const seqs = sequences(s);
  if (seqs.length === 0) return [];
  const max = Math.max(...seqs.map((q) => q.moves.length));
  let kept = seqs.filter((q) => q.moves.length === max);
  if (max === 1 && s.dice[0] !== s.dice[1]) {
    const hi = Math.max(s.dice[0], s.dice[1]);
    if (kept.some((q) => q.moves[0].die === hi)) kept = kept.filter((q) => q.moves[0].die === hi);
  }
  const seen = new Set<string>();
  const res: BgMove[][] = [];
  for (const q of kept) {
    const k = q.moves.map((m) => m.from + '>' + m.to + '/' + m.die).join(',');
    if (!seen.has(k)) { seen.add(k); res.push(q.moves); }
  }
  return res;
}

/** 当前这一步允许的单步：必须能延伸成一个满足规则的完整走法 */
export function allowedMoves(s: BackgammonState): BgMove[] {
  const seqs = legalSequences(s);
  const out: BgMove[] = [];
  for (const q of seqs) {
    const m = q[0];
    if (!out.some((x) => x.from === m.from && x.to === m.to && x.die === m.die)) out.push(m);
  }
  return out;
}

export function playSingle(s: BackgammonState, m: BgMove): BackgammonState | null {
  if (!allowedMoves(s).some((x) => x.from === m.from && x.to === m.to && x.die === m.die)) return null;
  return applySingle(s, m);
}

export function turnDone(s: BackgammonState): boolean {
  return s.dice !== null && s.winner === null && allowedMoves(s).length === 0;
}

export function hasAnyMove(s: BackgammonState): boolean {
  return s.dice !== null && legalSequences(s).length > 0;
}

export function endTurn(s: BackgammonState): BackgammonState {
  if (s.winner !== null) return s;
  return { ...s, turn: s.turn === 0 ? 1 : 0, dice: null, remaining: [] };
}

export function pipCount(s: BackgammonState, side: BSide): number {
  let p = s.bar[side] * 25;
  for (let i = 0; i < 24; i++) p += count(s, side, i) * (side === 0 ? i + 1 : 24 - i);
  return p;
}

function evaluate(s: BackgammonState, me: BSide): number {
  const opp: BSide = me === 0 ? 1 : 0;
  if (s.winner !== null) return s.winner === me ? 100000 : -100000;
  let score = (pipCount(s, opp) - pipCount(s, me)) * 2;
  score += (s.off[me] - s.off[opp]) * 6;
  score -= s.bar[me] * 8;
  score += s.bar[opp] * 6;
  for (let i = 0; i < 24; i++) {
    if (count(s, me, i) >= 2) score += 2;
    if (count(s, me, i) === 1) score -= 2;
    if (count(s, opp, i) >= 2) score -= 1;
  }
  return score;
}

export type BgLevel = 'easy' | 'medium';

export function aiBackgammonTurn(s: BackgammonState, level: BgLevel, rand: () => number = Math.random): BgMove[] {
  const seqs = legalSequences(s);
  if (seqs.length === 0) return [];
  if (level === 'easy') {
    const hits = seqs.filter((q) => q.some((m) => m.hit));
    if (hits.length && rand() < 0.5) return hits[Math.floor(rand() * hits.length)];
    return seqs[Math.floor(rand() * seqs.length)];
  }
  const me = s.turn;
  let best: BgMove[][] = [];
  let bestScore = -Infinity;
  for (const q of seqs) {
    let cur = s;
    for (const m of q) cur = applySingle(cur, m)!;
    let v = evaluate(cur, me);
    v += rand() * 0.3;
    if (v > bestScore + 1e-9) { bestScore = v; best = [q]; }
    else if (Math.abs(v - bestScore) < 1e-9) best.push(q);
  }
  return best[Math.floor(rand() * best.length)] ?? seqs[0];
}

export function pointLabel(i: number): string {
  if (i === -1) return '被打回区';
  if (i === 24) return '离盘';
  return '第 ' + (i + 1) + ' 点';
}

export type BgHint = { move: BgMove | null; reason: string };

export function hintBackgammon(s: BackgammonState): BgHint {
  if (s.winner !== null) return { move: null, reason: '本局已结束。' };
  if (s.dice === null) return { move: null, reason: '先掷骰子，再看建议。' };
  const allowed = allowedMoves(s);
  if (allowed.length === 0) return { move: null, reason: '本回合没有可走的棋，请结束回合。' };
  const me = s.turn;
  let best: BgMove | null = null;
  let bestScore = -Infinity;
  for (const m of allowed) {
    const n = applySingle(s, m)!;
    let v = evaluate(n, me);
    if (m.hit) v += 3;
    if (v > bestScore) { bestScore = v; best = m; }
  }
  const m = best!;
  let reason = '建议：' + (m.from === -1 ? '把被打回的子' : '移动' + pointLabel(m.from) + '的子') + (m.to === 24 ? '离盘' : '到' + pointLabel(m.to)) + '（用 ' + m.die + ' 点）';
  if (m.hit) reason += '，打回对方一子';
  reason += '。提示只高亮，不会代走。';
  return { move: m, reason };
}
