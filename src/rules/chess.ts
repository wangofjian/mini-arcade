/** 国际象棋：标准 8×8，升变 / 吃过路兵 / 王车易位按常规实现。提示只高亮合法着。 */

export type Side = 'w' | 'b';
export type Kind = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
export type Piece = { side: Side; kind: Kind };
export type Board = (Piece | null)[][];
export type Sq = { r: number; c: number };
export type CastleRights = { wk: boolean; wq: boolean; bk: boolean; bq: boolean };
export type Move = { from: Sq; to: Sq; promo?: Kind };
export type EndKind = 'checkmate' | 'stalemate' | 'draw';
export type ChessGame = {
  board: Board;
  turn: Side;
  castle: CastleRights;
  ep: Sq | null;
  halfmove: number;
  fullmove: number;
  ended: EndKind | null;
};

export const N = 8;
export const LABELS: Record<Side, Record<Kind, string>> = {
  w: { K: '王', Q: '后', R: '车', B: '象', N: '马', P: '兵' },
  b: { K: '王', Q: '后', R: '车', B: '象', N: '马', P: '兵' },
};
export const FILES = 'abcdefgh';

const KNIGHT = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
] as const;
const KING = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;
const BISHOP = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
] as const;
const ROOK = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;
const VALUES: Record<Kind, number> = { K: 10000, Q: 90, R: 50, B: 33, N: 32, P: 10 };

export function other(side: Side): Side {
  return side === 'w' ? 'b' : 'w';
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < N && c >= 0 && c < N;
}

export function sqKey(s: Sq): string {
  return s.r + ',' + s.c;
}

export function alg(s: Sq): string {
  return FILES[s.c] + String(8 - s.r);
}

export function emptyBoard(): Board {
  return Array.from({ length: N }, () => Array.from({ length: N }, () => null as Piece | null));
}

export function cloneBoard(b: Board): Board {
  return b.map((row) => row.map((p) => (p ? { side: p.side, kind: p.kind } : null)));
}

export function cloneGame(g: ChessGame): ChessGame {
  return {
    board: cloneBoard(g.board),
    turn: g.turn,
    castle: { ...g.castle },
    ep: g.ep ? { r: g.ep.r, c: g.ep.c } : null,
    halfmove: g.halfmove,
    fullmove: g.fullmove,
    ended: g.ended,
  };
}

export function initialGame(): ChessGame {
  const board = emptyBoard();
  const back: Kind[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < N; c++) {
    board[0][c] = { side: 'b', kind: back[c] };
    board[1][c] = { side: 'b', kind: 'P' };
    board[6][c] = { side: 'w', kind: 'P' };
    board[7][c] = { side: 'w', kind: back[c] };
  }
  return {
    board,
    turn: 'w',
    castle: { wk: true, wq: true, bk: true, bq: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    ended: null,
  };
}

export function kingSquare(board: Board, side: Side): Sq | null {
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.kind === 'K') return { r, c };
    }
  }
  return null;
}

/** 某格是否被指定方攻击（用于将军与易位检查，不含易位本身）。 */
export function isSquareAttacked(board: Board, r: number, c: number, by: Side): boolean {
  for (const [dr, dc] of KNIGHT) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;
    const p = board[nr][nc];
    if (p && p.side === by && p.kind === 'N') return true;
  }
  for (const [dr, dc] of KING) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;
    const p = board[nr][nc];
    if (p && p.side === by && p.kind === 'K') return true;
  }
  const pdr = by === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const nr = r + pdr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;
    const p = board[nr][nc];
    if (p && p.side === by && p.kind === 'P') return true;
  }
  const rays: Array<{ dirs: readonly (readonly [number, number])[]; kinds: Kind[] }> = [
    { dirs: BISHOP, kinds: ['B', 'Q'] },
    { dirs: ROOK, kinds: ['R', 'Q'] },
  ];
  for (const ray of rays) {
    for (const [dr, dc] of ray.dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.side === by && ray.kinds.includes(p.kind)) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return false;
}

export function isChecked(board: Board, side: Side): boolean {
  const k = kingSquare(board, side);
  if (!k) return false;
  return isSquareAttacked(board, k.r, k.c, other(side));
}

function addPromo(from: Sq, to: Sq, piece: Piece, out: Move[]): void {
  const last = piece.side === 'w' ? 0 : 7;
  if (piece.kind === 'P' && to.r === last) {
    for (const promo of ['Q', 'R', 'B', 'N'] as Kind[]) out.push({ from, to, promo });
  } else {
    out.push({ from, to });
  }
}

function rayMoves(board: Board, from: Sq, side: Side, dirs: readonly (readonly [number, number])[]): Move[] {
  const out: Move[] = [];
  for (const [dr, dc] of dirs) {
    let r = from.r + dr;
    let c = from.c + dc;
    while (inBounds(r, c)) {
      const t = board[r][c];
      if (!t) out.push({ from, to: { r, c } });
      else {
        if (t.side !== side) out.push({ from, to: { r, c } });
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return out;
}

/** 伪合法着（含可能把己王暴露给将军的着）。 */
export function rawMovesFrom(g: ChessGame, from: Sq): Move[] {
  const p = g.board[from.r]?.[from.c];
  if (!p || p.side !== g.turn) return [];
  const out: Move[] = [];
  if (p.kind === 'N') {
    for (const [dr, dc] of KNIGHT) {
      const r = from.r + dr;
      const c = from.c + dc;
      if (!inBounds(r, c)) continue;
      const t = g.board[r][c];
      if (!t || t.side !== p.side) out.push({ from, to: { r, c } });
    }
    return out;
  }
  if (p.kind === 'B') return rayMoves(g.board, from, p.side, BISHOP);
  if (p.kind === 'R') return rayMoves(g.board, from, p.side, ROOK);
  if (p.kind === 'Q') return rayMoves(g.board, from, p.side, [...BISHOP, ...ROOK]);
  if (p.kind === 'K') {
    for (const [dr, dc] of KING) {
      const r = from.r + dr;
      const c = from.c + dc;
      if (!inBounds(r, c)) continue;
      const t = g.board[r][c];
      if (!t || t.side !== p.side) out.push({ from, to: { r, c } });
    }
    const rank = p.side === 'w' ? 7 : 0;
    if (from.r === rank && from.c === 4 && !isChecked(g.board, p.side)) {
      const rights = p.side === 'w' ? [g.castle.wk, g.castle.wq] : [g.castle.bk, g.castle.bq];
      const enemy = other(p.side);
      if (rights[0] && !g.board[rank][5] && !g.board[rank][6]) {
        const rook = g.board[rank][7];
        if (rook && rook.side === p.side && rook.kind === 'R') {
          if (!isSquareAttacked(g.board, rank, 5, enemy) && !isSquareAttacked(g.board, rank, 6, enemy)) {
            out.push({ from, to: { r: rank, c: 6 } });
          }
        }
      }
      if (rights[1] && !g.board[rank][3] && !g.board[rank][2] && !g.board[rank][1]) {
        const rook = g.board[rank][0];
        if (rook && rook.side === p.side && rook.kind === 'R') {
          if (!isSquareAttacked(g.board, rank, 3, enemy) && !isSquareAttacked(g.board, rank, 2, enemy)) {
            out.push({ from, to: { r: rank, c: 2 } });
          }
        }
      }
    }
    return out;
  }
  // pawn
  const dir = p.side === 'w' ? -1 : 1;
  const start = p.side === 'w' ? 6 : 1;
  const fwd = from.r + dir;
  if (inBounds(fwd, from.c) && !g.board[fwd][from.c]) {
    addPromo(from, { r: fwd, c: from.c }, p, out);
    const two = from.r + 2 * dir;
    if (from.r === start && inBounds(two, from.c) && !g.board[two][from.c]) {
      out.push({ from, to: { r: two, c: from.c } });
    }
  }
  for (const dc of [-1, 1]) {
    const r = from.r + dir;
    const c = from.c + dc;
    if (!inBounds(r, c)) continue;
    const t = g.board[r][c];
    if (t && t.side !== p.side) addPromo(from, { r, c }, p, out);
    else if (!t && g.ep && g.ep.r === r && g.ep.c === c) out.push({ from, to: { r, c } });
  }
  return out;
}

export function applyMoveUnchecked(g: ChessGame, move: Move): ChessGame {
  const next = cloneGame(g);
  const piece = next.board[move.from.r][move.from.c];
  if (!piece) return next;
  const target = next.board[move.to.r][move.to.c];
  let captured = !!target;
  next.board[move.to.r][move.to.c] = piece;
  next.board[move.from.r][move.from.c] = null;
  // 吃过路兵
  if (piece.kind === 'P' && g.ep && move.to.r === g.ep.r && move.to.c === g.ep.c && !target) {
    const capR = piece.side === 'w' ? move.to.r + 1 : move.to.r - 1;
    next.board[capR][move.to.c] = null;
    captured = true;
  }
  // 升变
  if (piece.kind === 'P' && (move.to.r === 0 || move.to.r === 7)) {
    next.board[move.to.r][move.to.c] = { side: piece.side, kind: move.promo ?? 'Q' };
  }
  // 王车易位：王走两格，车跳到王经过的格子
  if (piece.kind === 'K' && Math.abs(move.to.c - move.from.c) === 2) {
    const rank = move.from.r;
    if (move.to.c === 6) {
      next.board[rank][5] = next.board[rank][7];
      next.board[rank][7] = null;
    } else if (move.to.c === 2) {
      next.board[rank][3] = next.board[rank][0];
      next.board[rank][0] = null;
    }
  }
  // 易位权利
  if (piece.kind === 'K') {
    if (piece.side === 'w') {
      next.castle.wk = false;
      next.castle.wq = false;
    } else {
      next.castle.bk = false;
      next.castle.bq = false;
    }
  }
  if (piece.kind === 'R' || target?.kind === 'R') {
    if (move.from.r === 7 && move.from.c === 7) next.castle.wk = false;
    if (move.from.r === 7 && move.from.c === 0) next.castle.wq = false;
    if (move.from.r === 0 && move.from.c === 7) next.castle.bk = false;
    if (move.from.r === 0 && move.from.c === 0) next.castle.bq = false;
    if (move.to.r === 7 && move.to.c === 7) next.castle.wk = false;
    if (move.to.r === 7 && move.to.c === 0) next.castle.wq = false;
    if (move.to.r === 0 && move.to.c === 7) next.castle.bk = false;
    if (move.to.r === 0 && move.to.c === 0) next.castle.bq = false;
  }
  // 过路兵目标：只对刚走两格的兵有效一回合
  next.ep = null;
  if (piece.kind === 'P' && Math.abs(move.to.r - move.from.r) === 2) {
    next.ep = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }
  next.halfmove = piece.kind === 'P' || captured ? 0 : g.halfmove + 1;
  if (g.turn === 'b') next.fullmove = g.fullmove + 1;
  next.turn = other(g.turn);
  next.ended = null;
  return next;
}

export function normalizeMove(g: ChessGame, move: Move): Move | null {
  if (g.ended) return null;
  const raw = rawMovesFrom(g, move.from);
  const candidates = raw.filter((m) => m.to.r === move.to.r && m.to.c === move.to.c);
  if (!candidates.length) return null;
  if (move.promo) return candidates.find((m) => m.promo === move.promo) ?? null;
  if (candidates[0].promo) return candidates.find((m) => m.promo === 'Q') ?? candidates[0];
  return candidates[0];
}

export function isLegalMove(g: ChessGame, move: Move): boolean {
  const normalized = normalizeMove(g, move);
  if (!normalized) return false;
  const next = applyMoveUnchecked(g, normalized);
  return !isChecked(next.board, g.turn);
}

function sameMove(a: Move, b: Move): boolean {
  return a.from.r === b.from.r && a.from.c === b.from.c && a.to.r === b.to.r && a.to.c === b.to.c && (a.promo ?? undefined) === (b.promo ?? undefined);
}

export function legalMovesFrom(g: ChessGame, from: Sq): Move[] {
  return rawMovesFrom(g, from).filter((m) => {
    const next = applyMoveUnchecked(g, m);
    return !isChecked(next.board, g.turn);
  });
}

export function allLegalMoves(g: ChessGame): Move[] {
  if (g.ended) return [];
  const out: Move[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const p = g.board[r][c];
      if (!p || p.side !== g.turn) continue;
      out.push(...legalMovesFrom(g, { r, c }));
    }
  }
  return out;
}

function insufficient(board: Board): boolean {
  const pieces: Piece[] = [];
  for (const row of board) for (const p of row) if (p) pieces.push(p);
  const majors = pieces.filter((p) => p.kind === 'Q' || p.kind === 'R' || p.kind === 'P');
  if (majors.length) return false;
  const rest = pieces.filter((p) => p.kind !== 'K');
  if (rest.length === 0) return true;
  if (rest.length === 1 && (rest[0].kind === 'B' || rest[0].kind === 'N')) return true;
  return false;
}

export function evaluateEnd(g: ChessGame): EndKind | null {
  if (insufficient(g.board)) return 'draw';
  if (g.halfmove >= 100) return 'draw';
  const moves = allLegalMoves(g);
  if (moves.length > 0) return null;
  return isChecked(g.board, g.turn) ? 'checkmate' : 'stalemate';
}

export function playMove(g: ChessGame, move: Move): ChessGame | null {
  const normalized = normalizeMove(g, move);
  if (!normalized || !isLegalMove(g, normalized)) return null;
  const next = applyMoveUnchecked(g, normalized);
  next.ended = evaluateEnd(next);
  return next;
}

export type ChessHint = { move: Move; reason: string };

function centerBonus(s: Sq): number {
  return 3 - Math.abs(s.r - 3.5) - Math.abs(s.c - 3.5);
}

function scoreMove(g: ChessGame, move: Move): { v: number; reason: string } {
  const captured = g.board[move.to.r][move.to.c];
  const me = g.board[move.from.r][move.from.c];
  const next = applyMoveUnchecked(g, move);
  const gives = isChecked(next.board, next.turn);
  const castle = me?.kind === 'K' && Math.abs(move.to.c - move.from.c) === 2;
  const promo = !!move.promo;
  let v = 0;
  let reason = '向中心或开阔处协调子力；仅为入门建议，不会代走。';
  if (captured) {
    v += VALUES[captured.kind] * 10;
    reason = '可合法吃子，取得简单子力收益。';
  }
  if (promo) {
    v += 80;
    reason = '兵可升变，这是常规走法参考。';
  }
  if (castle) {
    v += 18;
    reason = '可以王车易位，让王更安全。';
  }
  if (gives) {
    v += 16;
    reason = isChecked(g.board, g.turn) ? '先解除将军，并反击将军。' : '这步可将军，迫使对方应对。';
  } else if (isChecked(g.board, g.turn)) {
    v += 40;
    reason = '先解除将军，再考虑进攻。';
  }
  v += centerBonus(move.to);
  return { v, reason };
}

export function hintMove(g: ChessGame): ChessHint | null {
  if (g.ended) return null;
  const moves = allLegalMoves(g);
  if (!moves.length) return null;
  let best = moves[0];
  let bestV = -Infinity;
  let reason = '';
  for (const m of moves) {
    const s = scoreMove(g, m);
    if (s.v > bestV) {
      bestV = s.v;
      best = m;
      reason = s.reason;
    }
  }
  return { move: best, reason };
}

/** 入门人机：在合法着里取启发式最高的一步，不保证棋力。 */
export function aiMove(g: ChessGame): Move | null {
  return hintMove(g)?.move ?? null;
}

export function sideLabel(side: Side): string {
  return side === 'w' ? '白方' : '黑方';
}

export function endMessage(g: ChessGame): string {
  if (g.ended === 'checkmate') return '将死！' + sideLabel(other(g.turn)) + '获胜。';
  if (g.ended === 'stalemate') return '无子可动，和棋（逼和）。';
  if (g.ended === 'draw') return '和棋（子力不足或五十回合无吃无兵）。';
  if (isChecked(g.board, g.turn)) return sideLabel(g.turn) + '被将军，请应将。';
  return '轮到' + sideLabel(g.turn) + '。';
}
