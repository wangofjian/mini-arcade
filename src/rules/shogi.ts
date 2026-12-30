/** 将棋：9×9 简化可玩版。含成驹与打入；简化说明见 SHOGI_RULES_NOTE。 */

export const SHOGI_RULES_NOTE =
  '采用标准棋子与成驹。打入：禁止二步；步/香/桂不能打在无法前进的底线（桂含倒数第二线）。' +
  '禁止「打步诘」：用步打入直接将死为非法（用步走动将死、用其他棋子打入将死可以）。升变成长：进入对方阵（最近三行）或在阵内移动可成。';

export type SgSide = 'b' | 'w'; // b=先手下方，w=后手上方
export type SgKind = 'K' | 'R' | 'B' | 'G' | 'S' | 'N' | 'L' | 'P' | '+R' | '+B' | '+S' | '+N' | '+L' | '+P';
export type SgPiece = { side: SgSide; kind: SgKind };
export type SgPos = { r: number; c: number };
export type SgMove =
  | { type: 'move'; from: SgPos; to: SgPos; promote?: boolean }
  | { type: 'drop'; kind: SgKind; to: SgPos };

export type SgLevel = 'easy' | 'medium';
export type SgState = {
  board: (SgPiece | null)[][];
  turn: SgSide;
  hand: Record<SgSide, Partial<Record<SgKind, number>>>;
  winner: SgSide | null;
  winReason: string;
  checked: boolean;
};

export const SG_LABEL: Record<SgKind, string> = {
  K: '王', R: '飞', B: '角', G: '金', S: '银', N: '桂', L: '香', P: '步',
  '+R': '龙', '+B': '马', '+S': '成银', '+N': '成桂', '+L': '成香', '+P': 'と',
};

const PROMOTE_MAP: Partial<Record<SgKind, SgKind>> = {
  R: '+R', B: '+B', S: '+S', N: '+N', L: '+L', P: '+P',
};
const UNPROMOTE: Partial<Record<SgKind, SgKind>> = {
  '+R': 'R', '+B': 'B', '+S': 'S', '+N': 'N', '+L': 'L', '+P': 'P',
};

export function createShogi(): SgState {
  const board: (SgPiece | null)[][] = Array.from({ length: 9 }, () => Array(9).fill(null));
  const back: SgKind[] = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];
  for (let c = 0; c < 9; c++) {
    board[8][c] = { side: 'b', kind: back[c] };
    board[0][c] = { side: 'w', kind: back[c] };
    board[6][c] = { side: 'b', kind: 'P' };
    board[2][c] = { side: 'w', kind: 'P' };
  }
  board[7][1] = { side: 'b', kind: 'R' };
  board[7][7] = { side: 'b', kind: 'B' };
  board[1][7] = { side: 'w', kind: 'R' };
  board[1][1] = { side: 'w', kind: 'B' };
  return {
    board,
    turn: 'b',
    hand: { b: {}, w: {} },
    winner: null,
    winReason: '',
    checked: false,
  };
}

function fwd(side: SgSide): number {
  return side === 'b' ? -1 : 1;
}

function inBoard(r: number, c: number): boolean {
  return r >= 0 && r < 9 && c >= 0 && c < 9;
}

function goldDeltas(side: SgSide): SgPos[] {
  const f = fwd(side);
  return [
    { r: f, c: 0 }, { r: f, c: -1 }, { r: f, c: 1 },
    { r: 0, c: -1 }, { r: 0, c: 1 }, { r: -f, c: 0 },
  ];
}

function silverDeltas(side: SgSide): SgPos[] {
  const f = fwd(side);
  return [
    { r: f, c: 0 }, { r: f, c: -1 }, { r: f, c: 1 },
    { r: -f, c: -1 }, { r: -f, c: 1 },
  ];
}

function rawDests(board: (SgPiece | null)[][], from: SgPos, piece: SgPiece): SgPos[] {
  const { side, kind } = piece;
  const out: SgPos[] = [];
  const add = (r: number, c: number) => {
    if (!inBoard(r, c)) return;
    const t = board[r][c];
    if (t && t.side === side) return;
    out.push({ r, c });
  };
  const slide = (dr: number, dc: number) => {
    let r = from.r + dr;
    let c = from.c + dc;
    while (inBoard(r, c)) {
      const t = board[r][c];
      if (t) {
        if (t.side !== side) out.push({ r, c });
        break;
      }
      out.push({ r, c });
      r += dr; c += dc;
    }
  };

  if (kind === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr || dc) add(from.r + dr, from.c + dc);
    }
  } else if (kind === 'G' || kind === '+S' || kind === '+N' || kind === '+L' || kind === '+P') {
    for (const d of goldDeltas(side)) add(from.r + d.r, from.c + d.c);
  } else if (kind === 'S') {
    for (const d of silverDeltas(side)) add(from.r + d.r, from.c + d.c);
  } else if (kind === 'P') {
    add(from.r + fwd(side), from.c);
  } else if (kind === 'L') {
    slide(fwd(side), 0);
  } else if (kind === 'N') {
    const f = fwd(side);
    add(from.r + 2 * f, from.c - 1);
    add(from.r + 2 * f, from.c + 1);
  } else if (kind === 'R' || kind === '+R') {
    slide(1, 0); slide(-1, 0); slide(0, 1); slide(0, -1);
    if (kind === '+R') {
      for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) add(from.r + dr, from.c + dc);
    }
  } else if (kind === 'B' || kind === '+B') {
    slide(1, 1); slide(1, -1); slide(-1, 1); slide(-1, -1);
    if (kind === '+B') {
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) add(from.r + dr, from.c + dc);
    }
  }
  return out;
}

function findKing(board: (SgPiece | null)[][], side: SgSide): SgPos | null {
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const p = board[r][c];
    if (p && p.side === side && p.kind === 'K') return { r, c };
  }
  return null;
}

export function isInCheck(board: (SgPiece | null)[][], side: SgSide): boolean {
  const king = findKing(board, side);
  if (!king) return true;
  const enemy = side === 'b' ? 'w' : 'b';
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const p = board[r][c];
    if (!p || p.side !== enemy) continue;
    if (rawDests(board, { r, c }, p).some((d) => d.r === king.r && d.c === king.c)) return true;
  }
  return false;
}

function cloneBoard(board: (SgPiece | null)[][]): (SgPiece | null)[][] {
  return board.map((row) => row.slice());
}

function inPromoZone(side: SgSide, r: number): boolean {
  return side === 'b' ? r <= 2 : r >= 6;
}

function canPromoteKind(kind: SgKind): boolean {
  return kind in PROMOTE_MAP;
}

export function legalMoves(s: SgState, side: SgSide = s.turn): SgMove[] {
  return legalMovesInner(s, side, 0);
}

/** depth 限制打步诘判定的递归层数，防御异常局面。 */
function legalMovesInner(s: SgState, side: SgSide, depth: number): SgMove[] {
  if (s.winner) return [];
  const moves: SgMove[] = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const p = s.board[r][c];
    if (!p || p.side !== side) continue;
    for (const to of rawDests(s.board, { r, c }, p)) {
      const board = cloneBoard(s.board);
      board[to.r][to.c] = p;
      board[r][c] = null;
      if (isInCheck(board, side)) continue;
      const mayPromo = canPromoteKind(p.kind) && (inPromoZone(side, r) || inPromoZone(side, to.r));
      const mustPromo =
        (p.kind === 'P' || p.kind === 'L') && (side === 'b' ? to.r === 0 : to.r === 8) ||
        (p.kind === 'N' && (side === 'b' ? to.r <= 1 : to.r >= 7));
      if (mustPromo) {
        moves.push({ type: 'move', from: { r, c }, to, promote: true });
      } else if (mayPromo) {
        moves.push({ type: 'move', from: { r, c }, to, promote: true });
        moves.push({ type: 'move', from: { r, c }, to, promote: false });
      } else {
        moves.push({ type: 'move', from: { r, c }, to, promote: false });
      }
    }
  }
  // drops
  const hand = s.hand[side];
  for (const kind of Object.keys(hand) as SgKind[]) {
    const n = hand[kind] ?? 0;
    if (n <= 0) continue;
    if (kind.startsWith('+') || kind === 'K') continue;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      if (s.board[r][c]) continue;
      if (!canDrop(s, side, kind, { r, c })) continue;
      const board = cloneBoard(s.board);
      board[r][c] = { side, kind };
      if (isInCheck(board, side)) continue;
      if (kind === 'P' && depth < 4 && isUchifuzume(s, side, board, depth)) continue;
      moves.push({ type: 'drop', kind, to: { r, c } });
    }
  }
  return moves;
}

function canDrop(s: SgState, side: SgSide, kind: SgKind, to: SgPos): boolean {
  if (kind === 'P' || kind === 'L') {
    if (side === 'b' && to.r === 0) return false;
    if (side === 'w' && to.r === 8) return false;
  }
  if (kind === 'N') {
    if (side === 'b' && to.r <= 1) return false;
    if (side === 'w' && to.r >= 7) return false;
  }
  if (kind === 'P') {
    // 二步
    for (let r = 0; r < 9; r++) {
      const p = s.board[r][to.c];
      if (p && p.side === side && p.kind === 'P') return false;
    }
  }
  return true;
}

/** 打步诘：步打入后对方被将军且无任何合法应手。 */
function isUchifuzume(
  s: SgState,
  side: SgSide,
  board: (SgPiece | null)[][],
  depth: number,
): boolean {
  const enemy: SgSide = side === 'b' ? 'w' : 'b';
  if (!isInCheck(board, enemy)) return false;
  const handSide = { ...s.hand[side] };
  handSide.P = (handSide.P ?? 1) - 1;
  if ((handSide.P ?? 0) <= 0) delete handSide.P;
  const next: SgState = {
    board,
    turn: enemy,
    hand: { ...s.hand, [side]: handSide },
    winner: null,
    winReason: '',
    checked: true,
  };
  return legalMovesInner(next, enemy, depth + 1).length === 0;
}

function captureToHand(kind: SgKind): SgKind {
  return (UNPROMOTE[kind] ?? kind) as SgKind;
}

export function applyMove(s: SgState, move: SgMove): SgState | null {
  if (s.winner) return null;
  const legal = legalMoves(s).some((m) => sameMove(m, move));
  if (!legal) return null;
  const board = cloneBoard(s.board);
  const hand: SgState['hand'] = {
    b: { ...s.hand.b },
    w: { ...s.hand.w },
  };
  const side = s.turn;
  if (move.type === 'move') {
    const piece = board[move.from.r][move.from.c]!;
    const target = board[move.to.r][move.to.c];
    if (target) {
      const hk = captureToHand(target.kind);
      hand[side][hk] = (hand[side][hk] ?? 0) + 1;
    }
    let kind = piece.kind;
    if (move.promote && PROMOTE_MAP[kind]) kind = PROMOTE_MAP[kind]!;
    board[move.to.r][move.to.c] = { side, kind };
    board[move.from.r][move.from.c] = null;
  } else {
    hand[side][move.kind] = (hand[side][move.kind] ?? 0) - 1;
    if ((hand[side][move.kind] ?? 0) <= 0) delete hand[side][move.kind];
    board[move.to.r][move.to.c] = { side, kind: move.kind };
  }
  const nextTurn: SgSide = side === 'b' ? 'w' : 'b';
  const checked = isInCheck(board, nextTurn);
  // 无合法应手则胜利（将死或逼仄简化为一）
  const nextBase: SgState = { board, turn: nextTurn, hand, winner: null, winReason: '', checked };
  const replies = legalMoves(nextBase, nextTurn);
  if (replies.length === 0) {
    return {
      ...nextBase,
      winner: side,
      winReason: checked ? '将死' : '对方无合法着',
      turn: side,
    };
  }
  return nextBase;
}

function sameMove(a: SgMove, b: SgMove): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'drop' && b.type === 'drop') {
    return a.kind === b.kind && a.to.r === b.to.r && a.to.c === b.to.c;
  }
  if (a.type === 'move' && b.type === 'move') {
    return a.from.r === b.from.r && a.from.c === b.from.c && a.to.r === b.to.r && a.to.c === b.to.c && !!a.promote === !!b.promote;
  }
  return false;
}

export function hintShogi(s: SgState): { move: SgMove; text: string } | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  const scored = moves.map((m) => {
    let score = 0;
    if (m.type === 'move') {
      const t = s.board[m.to.r][m.to.c];
      if (t) score += pieceValue(t.kind);
      if (m.promote) score += 2;
    } else {
      score += 1;
    }
    // 试走是否将军
    const n = applyMove(s, m);
    if (n?.checked) score += 8;
    if (n?.winner === s.turn) score += 1000;
    return { m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0].m;
  const text =
    best.type === 'drop'
      ? '建议打入「' + SG_LABEL[best.kind] + '」到 ' + posLabel(best.to)
      : '建议 ' + posLabel(best.from) + ' → ' + posLabel(best.to) + (best.promote ? '（升成）' : '');
  return { move: best, text };
}

function pieceValue(k: SgKind): number {
  const base = UNPROMOTE[k] ?? k;
  const v: Record<string, number> = { K: 100, R: 10, B: 9, G: 6, S: 5, N: 4, L: 3, P: 1 };
  return (v[base] ?? 1) + (k.startsWith('+') ? 2 : 0);
}

export function posLabel(p: SgPos): string {
  return (p.c + 1) + '列' + (p.r + 1) + '行';
}

export function aiShogi(s: SgState, level: SgLevel): SgState | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (level === 'easy') {
    const m = moves[(s.board[4][4] ? 3 : 1) % moves.length];
    return applyMove(s, m);
  }
  const h = hintShogi(s);
  return h ? applyMove(s, h.move) : null;
}

export function sideLabel(side: SgSide): string {
  return side === 'b' ? '先手' : '后手';
}
