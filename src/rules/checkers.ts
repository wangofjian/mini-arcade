/**
 * 国际跳棋（8×8 英美规则）：只走深色格，普通子向前斜走与斜跳，强制吃子、连续跳吃，到底线升王。
 * 0 为下方（红方，先手，向上走），1 为上方（黑方，向下走）。
 */

export type CSide = 0 | 1;
export type CPiece = { side: CSide; king: boolean };

export type CheckersState = {
  board: (CPiece | null)[];
  turn: CSide;
  /** 连续跳吃进行中的棋子位置；null 表示可以任选棋子 */
  chain: number | null;
  winner: CSide | null;
  /** 无吃子且无移动的半回合数，用于和棋 */
  quiet: number;
  moves: number;
};

export type CheckersStep = { from: number; to: number; capture: number | null };

export const cIdx = (r: number, c: number) => r * 8 + c;
export const cRow = (i: number) => Math.floor(i / 8);
export const cCol = (i: number) => i % 8;
export const isDark = (i: number) => (cRow(i) + cCol(i)) % 2 === 1;

export function createCheckers(): CheckersState {
  const board: (CPiece | null)[] = Array.from({ length: 64 }, () => null);
  for (let i = 0; i < 64; i++) {
    if (!isDark(i)) continue;
    const r = cRow(i);
    if (r <= 2) board[i] = { side: 1, king: false };
    if (r >= 5) board[i] = { side: 0, king: false };
  }
  return { board, turn: 0, chain: null, winner: null, quiet: 0, moves: 0 };
}

function dirsFor(p: CPiece): [number, number][] {
  if (p.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return p.side === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function inside(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function capturesFrom(board: (CPiece | null)[], from: number): CheckersStep[] {
  const p = board[from];
  if (!p) return [];
  const out: CheckersStep[] = [];
  const r = cRow(from);
  const c = cCol(from);
  for (const [dr, dc] of dirsFor(p)) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + 2 * dr;
    const tc = c + 2 * dc;
    if (!inside(tr, tc)) continue;
    const mid = board[cIdx(mr, mc)];
    if (!mid || mid.side === p.side) continue;
    if (board[cIdx(tr, tc)]) continue;
    out.push({ from, to: cIdx(tr, tc), capture: cIdx(mr, mc) });
  }
  return out;
}

export function stepsFrom(board: (CPiece | null)[], from: number): CheckersStep[] {
  const p = board[from];
  if (!p) return [];
  const out: CheckersStep[] = [];
  const r = cRow(from);
  const c = cCol(from);
  for (const [dr, dc] of dirsFor(p)) {
    const tr = r + dr;
    const tc = c + dc;
    if (!inside(tr, tc)) continue;
    if (board[cIdx(tr, tc)]) continue;
    out.push({ from, to: cIdx(tr, tc), capture: null });
  }
  return out;
}

export function sideHasCapture(board: (CPiece | null)[], side: CSide): boolean {
  for (let i = 0; i < 64; i++) {
    if (board[i]?.side === side && capturesFrom(board, i).length) return true;
  }
  return false;
}

/** 当前局面下合法的单步（含连跳中的限制与强制吃子）。 */
export function legalSteps(s: CheckersState): CheckersStep[] {
  if (s.winner !== null) return [];
  if (s.chain !== null) return capturesFrom(s.board, s.chain);
  const mustCapture = sideHasCapture(s.board, s.turn);
  const out: CheckersStep[] = [];
  for (let i = 0; i < 64; i++) {
    if (s.board[i]?.side !== s.turn) continue;
    out.push(...(mustCapture ? capturesFrom(s.board, i) : stepsFrom(s.board, i)));
  }
  return out;
}

export function mustCaptureNow(s: CheckersState): boolean {
  if (s.winner !== null) return false;
  if (s.chain !== null) return true;
  return sideHasCapture(s.board, s.turn);
}

function promotes(p: CPiece, to: number): boolean {
  if (p.king) return false;
  return p.side === 0 ? cRow(to) === 0 : cRow(to) === 7;
}

export function applyStep(s: CheckersState, step: CheckersStep): CheckersState | null {
  const legal = legalSteps(s).find((x) => x.from === step.from && x.to === step.to);
  if (!legal) return null;
  const board = s.board.slice();
  const p = board[legal.from]!;
  board[legal.from] = null;
  if (legal.capture !== null) board[legal.capture] = null;
  const promoted = promotes(p, legal.to);
  board[legal.to] = promoted ? { side: p.side, king: true } : { ...p };
  let chain: number | null = null;
  // 英美规则：普通子跳到底线升王后，本回合结束，即使升王后还能继续跳
  if (legal.capture !== null && !promoted && capturesFrom(board, legal.to).length > 0) chain = legal.to;
  const quiet = legal.capture !== null || !p.king ? 0 : s.quiet + 1;
  let next: CheckersState = { board, turn: s.turn, chain, winner: null, quiet, moves: s.moves + 1 };
  if (chain === null) {
    next = { ...next, turn: (1 - s.turn) as CSide };
    const opp = next.turn;
    const oppHasPiece = board.some((x) => x && x.side === opp);
    if (!oppHasPiece || legalSteps(next).length === 0) next.winner = s.turn;
    else if (next.quiet >= 80) next.winner = null;
  }
  return next;
}

export function isDraw(s: CheckersState): boolean {
  return s.winner === null && s.quiet >= 80;
}

export type CheckersMoveSeq = { steps: CheckersStep[] };

/** 展开完整回合（把连跳合成一手），用于 AI 与提示。 */
export function fullTurns(s: CheckersState): CheckersStep[][] {
  const out: CheckersStep[][] = [];
  const walk = (cur: CheckersState, acc: CheckersStep[]) => {
    for (const st of legalSteps(cur)) {
      const n = applyStep(cur, st);
      if (!n) continue;
      const seq = [...acc, st];
      if (n.chain !== null) walk(n, seq);
      else out.push(seq);
    }
  };
  walk(s, []);
  return out;
}

export function applyTurn(s: CheckersState, seq: CheckersStep[]): CheckersState | null {
  let cur: CheckersState | null = s;
  for (const st of seq) {
    if (!cur) return null;
    cur = applyStep(cur, st);
  }
  return cur;
}

export function evaluateCheckers(s: CheckersState, me: CSide): number {
  if (s.winner !== null) return s.winner === me ? 100000 : -100000;
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.board[i];
    if (!p) continue;
    let v = p.king ? 175 : 100;
    if (!p.king) {
      const progress = p.side === 0 ? 7 - cRow(i) : cRow(i);
      v += progress * 4;
      if ((p.side === 0 && cRow(i) === 7) || (p.side === 1 && cRow(i) === 0)) v += 8;
    }
    const c = cCol(i);
    if (c === 0 || c === 7) v += 6;
    score += p.side === me ? v : -v;
  }
  return score;
}

function search(s: CheckersState, depth: number, alpha: number, beta: number, me: CSide): number {
  if (depth <= 0 || s.winner !== null || isDraw(s)) return evaluateCheckers(s, me);
  const turns = fullTurns(s);
  if (turns.length === 0) return evaluateCheckers(s, me);
  const maximizing = s.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const t of turns) {
    const n = applyTurn(s, t);
    if (!n) continue;
    const v = search(n, depth - 1, alpha, beta, me);
    if (maximizing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export type CheckersLevel = 'easy' | 'medium';

export function aiCheckersTurn(s: CheckersState, level: CheckersLevel, rand: () => number = Math.random): CheckersStep[] | null {
  const turns = fullTurns(s);
  if (turns.length === 0) return null;
  if (level === 'easy') {
    const caps = turns.filter((t) => t.some((x) => x.capture !== null));
    const pool = caps.length ? caps : turns;
    return pool[Math.floor(rand() * pool.length)];
  }
  const me = s.turn;
  let best: CheckersStep[][] = [];
  let bestScore = -Infinity;
  for (const t of turns) {
    const n = applyTurn(s, t);
    if (!n) continue;
    const v = search(n, 3, -Infinity, Infinity, me) + rand() * 0.3;
    if (v > bestScore + 1e-9) {
      bestScore = v;
      best = [t];
    } else if (Math.abs(v - bestScore) < 1e-9) best.push(t);
  }
  return best[Math.floor(rand() * best.length)] ?? turns[0];
}

export function squareName(i: number): string {
  return String.fromCharCode(97 + cCol(i)) + (8 - cRow(i));
}

export type CheckersHint = { steps: CheckersStep[]; reason: string };

export function hintCheckers(s: CheckersState): CheckersHint {
  if (s.winner !== null) return { steps: [], reason: '本局已结束。' };
  if (s.chain !== null) {
    const caps = capturesFrom(s.board, s.chain);
    if (caps.length) return { steps: [caps[0]], reason: '必须继续跳吃：从 ' + squareName(s.chain) + ' 跳到 ' + squareName(caps[0].to) + '。提示只高亮，不会代走。' };
  }
  const t = aiCheckersTurn(s, 'medium', () => 0.5);
  if (!t) return { steps: [], reason: '当前没有可走的棋。' };
  const caps = t.filter((x) => x.capture !== null).length;
  const path = [squareName(t[0].from), ...t.map((x) => squareName(x.to))].join(' → ');
  const forced = mustCaptureNow(s) ? '当前有子可吃，必须吃子。' : '';
  return { steps: t, reason: forced + '建议：' + path + (caps ? '，跳吃 ' + caps + ' 子' : '') + '。提示只高亮，不会代走。' };
}

export function cSideName(side: CSide): string {
  return side === 0 ? '红方' : '黑方';
}
