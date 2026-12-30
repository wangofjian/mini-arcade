/** 非洲播棋：两排各 6 坑，两端各一仓。索引 0–5 为下方一方的坑，6 为其仓；7–12 为上方一方的坑，13 为其仓。逆时针播种。 */

export type MSide = 0 | 1;
export type MancalaState = {
  pits: number[];
  turn: MSide;
  /** 0、1 为胜方，'draw' 为和棋，null 未结束 */
  winner: MSide | 'draw' | null;
  lastMove: { pit: number; path: number[]; extra: boolean; captured: number } | null;
};

export const M_STORE: [number, number] = [6, 13];

export function mOwner(i: number): MSide | null {
  if (i >= 0 && i <= 5) return 0;
  if (i >= 7 && i <= 12) return 1;
  return null;
}

export function mOpposite(i: number): number {
  return 12 - i;
}

export function createMancala(): MancalaState {
  const pits = Array(14).fill(4);
  pits[6] = 0;
  pits[13] = 0;
  return { pits, turn: 0, winner: null, lastMove: null };
}

export function legalPits(s: MancalaState, side: MSide = s.turn): number[] {
  if (s.winner !== null) return [];
  const start = side === 0 ? 0 : 7;
  const out: number[] = [];
  for (let i = start; i < start + 6; i++) if (s.pits[i] > 0) out.push(i);
  return out;
}

export type SowResult = { pits: number[]; path: number[]; last: number; extra: boolean; captured: number };

export function sowMancala(pits: number[], pit: number): SowResult | null {
  const side = mOwner(pit);
  if (side === null || pits[pit] <= 0) return null;
  const next = pits.slice();
  let seeds = next[pit];
  next[pit] = 0;
  const oppStore = M_STORE[side === 0 ? 1 : 0];
  const myStore = M_STORE[side];
  let i = pit;
  const path: number[] = [];
  while (seeds > 0) {
    i = (i + 1) % 14;
    if (i === oppStore) continue;
    next[i] += 1;
    seeds -= 1;
    path.push(i);
  }
  const extra = i === myStore;
  let captured = 0;
  if (!extra && mOwner(i) === side && next[i] === 1) {
    const opp = mOpposite(i);
    if (next[opp] > 0) {
      captured = next[opp] + 1;
      next[myStore] += captured;
      next[opp] = 0;
      next[i] = 0;
    }
  }
  return { pits: next, path, last: i, extra, captured };
}

function sideEmpty(pits: number[], side: MSide): boolean {
  const start = side === 0 ? 0 : 7;
  for (let i = start; i < start + 6; i++) if (pits[i] > 0) return false;
  return true;
}

export function applyMancala(s: MancalaState, pit: number): MancalaState | null {
  if (s.winner !== null) return null;
  if (mOwner(pit) !== s.turn) return null;
  const r = sowMancala(s.pits, pit);
  if (!r) return null;
  const pits = r.pits;
  let winner: MancalaState['winner'] = null;
  if (sideEmpty(pits, 0) || sideEmpty(pits, 1)) {
    for (let i = 0; i < 6; i++) { pits[6] += pits[i]; pits[i] = 0; }
    for (let i = 7; i < 13; i++) { pits[13] += pits[i]; pits[i] = 0; }
    winner = pits[6] > pits[13] ? 0 : pits[13] > pits[6] ? 1 : 'draw';
  }
  const turn: MSide = r.extra && winner === null ? s.turn : s.turn === 0 ? 1 : 0;
  return { pits, turn, winner, lastMove: { pit, path: r.path, extra: r.extra, captured: r.captured } };
}

export function evaluateMancala(s: MancalaState, me: MSide): number {
  const mine = M_STORE[me];
  const theirs = M_STORE[me === 0 ? 1 : 0];
  if (s.winner !== null) {
    if (s.winner === 'draw') return 0;
    return s.winner === me ? 10000 + s.pits[mine] - s.pits[theirs] : -10000 + s.pits[mine] - s.pits[theirs];
  }
  let score = (s.pits[mine] - s.pits[theirs]) * 6;
  const start = me === 0 ? 0 : 7;
  const ostart = me === 0 ? 7 : 0;
  for (let k = 0; k < 6; k++) {
    score += s.pits[start + k] * 0.3;
    score -= s.pits[ostart + k] * 0.3;
  }
  if (s.turn === me) score += 1;
  return score;
}

function search(s: MancalaState, me: MSide, depth: number): number {
  if (s.winner !== null || depth === 0) return evaluateMancala(s, me);
  const moves = legalPits(s);
  if (moves.length === 0) return evaluateMancala(s, me);
  const maximizing = s.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const p of moves) {
    const n = applyMancala(s, p);
    if (!n) continue;
    const v = search(n, me, depth - 1);
    best = maximizing ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

export type MancalaLevel = 'easy' | 'medium';

export function aiMancalaPit(s: MancalaState, level: MancalaLevel, rand: () => number = Math.random): number | null {
  const moves = legalPits(s);
  if (moves.length === 0) return null;
  const me = s.turn;
  if (level === 'easy') {
    const extra = moves.filter((p) => sowMancala(s.pits, p)?.extra);
    if (extra.length && rand() < 0.6) return extra[Math.floor(rand() * extra.length)];
    const caps = moves.filter((p) => (sowMancala(s.pits, p)?.captured ?? 0) > 0);
    if (caps.length && rand() < 0.6) return caps[Math.floor(rand() * caps.length)];
    return moves[Math.floor(rand() * moves.length)];
  }
  let best: number[] = [];
  let bestScore = -Infinity;
  for (const p of moves) {
    const n = applyMancala(s, p);
    if (!n) continue;
    // 连走时仍是自己，搜索深度按步数计
    const v = search(n, me, 5) + rand() * 0.3;
    if (v > bestScore + 1e-9) { bestScore = v; best = [p]; }
    else if (Math.abs(v - bestScore) < 1e-9) best.push(p);
  }
  return best[Math.floor(rand() * best.length)] ?? moves[0];
}

export function mSideName(side: MSide): string {
  return side === 0 ? '下方' : '上方';
}

export function pitLabel(i: number): string {
  const side = mOwner(i);
  if (side === 0) return '下方第 ' + (i + 1) + ' 坑';
  if (side === 1) return '上方第 ' + (13 - i) + ' 坑';
  return '仓';
}

export type MancalaHint = { pit: number | null; reason: string };

export function hintMancala(s: MancalaState): MancalaHint {
  if (s.winner !== null) return { pit: null, reason: '本局已结束。' };
  const p = aiMancalaPit(s, 'medium', () => 0.5);
  if (p === null) return { pit: null, reason: '当前没有可走的坑。' };
  const r = sowMancala(s.pits, p)!;
  let reason = '建议：选' + pitLabel(p) + '（' + s.pits[p] + ' 子）';
  if (r.extra) reason += '，最后一子落入己方仓，可以再走一步';
  else if (r.captured > 0) reason += '，可吃到 ' + r.captured + ' 子';
  reason += '。提示只高亮，不会代走。';
  return { pit: p, reason };
}
