/** 斗兽棋：7×9 棋盘，两条小河、双方兽穴与三格陷阱。0 为下方（红方，先手），1 为上方（蓝方）。 */

export const J_COLS = 7;
export const J_ROWS = 9;

/** 1 鼠 … 8 象 */
export type Animal = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Side = 0 | 1;
export type JPiece = { side: Side; rank: Animal };
export type JungleState = {
  board: (JPiece | null)[];
  turn: Side;
  winner: Side | null;
  winReason: string;
  moves: number;
};

export type JungleMove = { from: number; to: number; jump: boolean };

export const ANIMAL_NAME: Record<Animal, string> = { 1: '鼠', 2: '猫', 3: '狗', 4: '狼', 5: '豹', 6: '虎', 7: '狮', 8: '象' };

export const idx = (r: number, c: number) => r * J_COLS + c;
export const rowOf = (i: number) => Math.floor(i / J_COLS);
export const colOf = (i: number) => i % J_COLS;

export function isRiver(i: number): boolean {
  const r = rowOf(i);
  const c = colOf(i);
  return r >= 3 && r <= 5 && ((c >= 1 && c <= 2) || (c >= 4 && c <= 5));
}

/** 兽穴所属方；不是兽穴返回 null。 */
export function denOwner(i: number): Side | null {
  if (i === idx(0, 3)) return 1;
  if (i === idx(8, 3)) return 0;
  return null;
}

/** 陷阱所属方（防守方）；不是陷阱返回 null。 */
export function trapOwner(i: number): Side | null {
  if (i === idx(0, 2) || i === idx(0, 4) || i === idx(1, 3)) return 1;
  if (i === idx(8, 2) || i === idx(8, 4) || i === idx(7, 3)) return 0;
  return null;
}

export function createJungle(): JungleState {
  const board: (JPiece | null)[] = Array.from({ length: J_COLS * J_ROWS }, () => null);
  const top: [number, number, Animal][] = [
    [0, 0, 7], [0, 6, 6],
    [1, 1, 3], [1, 5, 2],
    [2, 0, 1], [2, 2, 5], [2, 4, 4], [2, 6, 8],
  ];
  for (const [r, c, rank] of top) {
    board[idx(r, c)] = { side: 1, rank };
    board[idx(8 - r, 6 - c)] = { side: 0, rank };
  }
  return { board, turn: 0, winner: null, winReason: '', moves: 0 };
}

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** 攻击方能否吃掉目标格上的敌子（已确认目标是敌子）。 */
export function canCapture(board: (JPiece | null)[], from: number, to: number): boolean {
  const a = board[from];
  const d = board[to];
  if (!a || !d || a.side === d.side) return false;
  const trap = trapOwner(to);
  if (trap !== null && trap === a.side) return true; // 敌子踩进我方陷阱，战力归零
  const aRiver = isRiver(from);
  const dRiver = isRiver(to);
  if (aRiver !== dRiver) return false; // 水陆不相吃
  if (aRiver && dRiver) return a.rank === 1 && d.rank === 1;
  if (a.rank === 1 && d.rank === 8) return true;
  if (a.rank === 8 && d.rank === 1) return false;
  return a.rank >= d.rank;
}

function enterable(board: (JPiece | null)[], from: number, to: number, side: Side): boolean {
  const den = denOwner(to);
  if (den === side) return false;
  const target = board[to];
  if (!target) return true;
  if (target.side === side) return false;
  return canCapture(board, from, to);
}

export function movesFrom(s: JungleState, from: number): JungleMove[] {
  const p = s.board[from];
  if (!p || s.winner !== null) return [];
  const out: JungleMove[] = [];
  const r = rowOf(from);
  const c = colOf(from);
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= J_ROWS || nc < 0 || nc >= J_COLS) continue;
    const to = idx(nr, nc);
    if (isRiver(to) && p.rank !== 1) {
      // 狮虎跳河
      if (p.rank !== 6 && p.rank !== 7) continue;
      let rr = nr;
      let cc = nc;
      let blocked = false;
      while (rr >= 0 && rr < J_ROWS && cc >= 0 && cc < J_COLS && isRiver(idx(rr, cc))) {
        const mid = s.board[idx(rr, cc)];
        if (mid && mid.rank === 1) blocked = true;
        rr += dr;
        cc += dc;
      }
      if (blocked) continue;
      if (rr < 0 || rr >= J_ROWS || cc < 0 || cc >= J_COLS) continue;
      const land = idx(rr, cc);
      if (enterable(s.board, from, land, p.side)) out.push({ from, to: land, jump: true });
      continue;
    }
    if (enterable(s.board, from, to, p.side)) out.push({ from, to, jump: false });
  }
  return out;
}

export function legalMoves(s: JungleState, side: Side = s.turn): JungleMove[] {
  if (s.winner !== null) return [];
  const out: JungleMove[] = [];
  for (let i = 0; i < s.board.length; i++) {
    const p = s.board[i];
    if (p && p.side === side) out.push(...movesFrom({ ...s, turn: side }, i));
  }
  return out;
}

export function applyJungleMove(s: JungleState, m: JungleMove): JungleState | null {
  if (s.winner !== null) return null;
  const p = s.board[m.from];
  if (!p || p.side !== s.turn) return null;
  const legal = movesFrom(s, m.from).find((x) => x.to === m.to);
  if (!legal) return null;
  const board = s.board.slice();
  board[m.to] = p;
  board[m.from] = null;
  const next: JungleState = { board, turn: (1 - s.turn) as Side, winner: null, winReason: '', moves: s.moves + 1 };
  const den = denOwner(m.to);
  if (den !== null && den !== p.side) {
    next.winner = p.side;
    next.winReason = '进入对方兽穴';
    return next;
  }
  const opp = next.turn;
  if (!board.some((x) => x && x.side === opp)) {
    next.winner = p.side;
    next.winReason = '吃光对方棋子';
    return next;
  }
  if (legalMoves(next, opp).length === 0) {
    next.winner = p.side;
    next.winReason = '对方无子可动';
  }
  return next;
}

function denOf(side: Side): number {
  return side === 0 ? idx(8, 3) : idx(0, 3);
}

function dist(a: number, b: number): number {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b));
}

export function evaluateJungle(s: JungleState, me: Side): number {
  if (s.winner !== null) return s.winner === me ? 100000 : -100000;
  let score = 0;
  const myDen = denOf(me);
  const oppDen = denOf((1 - me) as Side);
  for (let i = 0; i < s.board.length; i++) {
    const p = s.board[i];
    if (!p) continue;
    let v = p.rank * 10 + 6;
    const trap = trapOwner(i);
    if (trap !== null && trap !== p.side) v -= p.rank * 6;
    v += Math.max(0, 12 - dist(i, p.side === me ? oppDen : myDen));
    score += p.side === me ? v : -v;
  }
  return score;
}

export type JungleLevel = 'easy' | 'medium';

export function aiJungleMove(s: JungleState, level: JungleLevel, rand: () => number = Math.random): JungleMove | null {
  const moves = legalMoves(s);
  if (moves.length === 0) return null;
  const me = s.turn;
  if (level === 'easy') {
    const wins = moves.filter((m) => applyJungleMove(s, m)?.winner === me);
    if (wins.length) return wins[Math.floor(rand() * wins.length)];
    const caps = moves.filter((m) => s.board[m.to] && s.board[m.to]!.side !== me);
    if (caps.length && rand() < 0.7) return caps[Math.floor(rand() * caps.length)];
    return moves[Math.floor(rand() * moves.length)];
  }
  let best: JungleMove[] = [];
  let bestScore = -Infinity;
  for (const m of moves) {
    const n1 = applyJungleMove(s, m);
    if (!n1) continue;
    let score: number;
    if (n1.winner !== null) score = n1.winner === me ? 100000 : -100000;
    else {
      score = Infinity;
      for (const om of legalMoves(n1)) {
        const n2 = applyJungleMove(n1, om);
        if (!n2) continue;
        score = Math.min(score, evaluateJungle(n2, me));
      }
      if (score === Infinity) score = evaluateJungle(n1, me);
    }
    score += rand() * 0.5;
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = [m];
    } else if (Math.abs(score - bestScore) < 1e-9) best.push(m);
  }
  return best[Math.floor(rand() * best.length)] ?? moves[0];
}

export type JungleHint = { move: JungleMove | null; reason: string };

export function hintJungle(s: JungleState): JungleHint {
  if (s.winner !== null) return { move: null, reason: '本局已结束。' };
  const m = aiJungleMove(s, 'medium', () => 0.5);
  if (!m) return { move: null, reason: '当前没有可走的棋。' };
  const p = s.board[m.from]!;
  const target = s.board[m.to];
  const who = (p.side === 0 ? '红方' : '蓝方') + ANIMAL_NAME[p.rank];
  let reason = '建议：' + who + ' 从第 ' + (rowOf(m.from) + 1) + ' 行第 ' + (colOf(m.from) + 1) + ' 列走到第 ' + (rowOf(m.to) + 1) + ' 行第 ' + (colOf(m.to) + 1) + ' 列';
  if (m.jump) reason += '（跳过小河）';
  if (target) reason += '，吃掉对方' + ANIMAL_NAME[target.rank];
  if (denOwner(m.to) !== null) reason += '，直接进入对方兽穴';
  reason += '。提示只高亮，不会代走。';
  return { move: m, reason };
}

export function sideName(side: Side): string {
  return side === 0 ? '红方' : '蓝方';
}
