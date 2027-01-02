/** 步步为营：9×9 点阵，双方从对边中央出发，先到对面一边者胜。每人 10 面墙，墙占两格边。 */

export type WSide = 0 | 1;
export type WallOri = 'h' | 'v';
export type Wall = { o: WallOri; r: number; c: number };
export type WPos = { r: number; c: number };
export type WallPathState = {
  pawns: [WPos, WPos];
  wallsLeft: [number, number];
  walls: Wall[];
  turn: WSide;
  winner: WSide | null;
};
export type WallMove =
  | { kind: 'move'; to: WPos }
  | { kind: 'wall'; wall: Wall };

export const WP_SIZE = 9;
export const WP_WALLS = 10;

export function createWallPath(): WallPathState {
  return {
    pawns: [{ r: 8, c: 4 }, { r: 0, c: 4 }],
    wallsLeft: [WP_WALLS, WP_WALLS],
    walls: [],
    turn: 0,
    winner: null,
  };
}

export function goalRow(side: WSide): number {
  return side === 0 ? 0 : 8;
}

const inBoard = (r: number, c: number) => r >= 0 && r < WP_SIZE && c >= 0 && c < WP_SIZE;

/** 从 (r,c) 向上一格是否被横墙挡住 */
function blockedUp(walls: Wall[], r: number, c: number): boolean {
  return walls.some((w) => w.o === 'h' && w.r === r - 1 && (w.c === c || w.c === c - 1));
}
function blockedLeft(walls: Wall[], r: number, c: number): boolean {
  return walls.some((w) => w.o === 'v' && w.c === c - 1 && (w.r === r || w.r === r - 1));
}

/** 相邻两格之间是否可通行（不含棋子） */
export function canPass(walls: Wall[], a: WPos, b: WPos): boolean {
  if (!inBoard(a.r, a.c) || !inBoard(b.r, b.c)) return false;
  const dr = b.r - a.r;
  const dc = b.c - a.c;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return false;
  if (dr === -1) return !blockedUp(walls, a.r, a.c);
  if (dr === 1) return !blockedUp(walls, b.r, b.c);
  if (dc === -1) return !blockedLeft(walls, a.r, a.c);
  return !blockedLeft(walls, b.r, b.c);
}

const DIRS: WPos[] = [{ r: -1, c: 0 }, { r: 1, c: 0 }, { r: 0, c: -1 }, { r: 0, c: 1 }];
const add = (a: WPos, d: WPos): WPos => ({ r: a.r + d.r, c: a.c + d.c });
const same = (a: WPos, b: WPos) => a.r === b.r && a.c === b.c;

export function pawnMoves(s: WallPathState, side: WSide = s.turn): WPos[] {
  const me = s.pawns[side];
  const opp = s.pawns[side === 0 ? 1 : 0];
  const out: WPos[] = [];
  const push = (p: WPos) => { if (!out.some((q) => same(q, p))) out.push(p); };
  for (const d of DIRS) {
    const n = add(me, d);
    if (!inBoard(n.r, n.c) || !canPass(s.walls, me, n)) continue;
    if (!same(n, opp)) { push(n); continue; }
    // 相邻对方棋子：正后方可跳则直跳，否则可斜跳
    const beyond = add(n, d);
    if (inBoard(beyond.r, beyond.c) && canPass(s.walls, n, beyond)) {
      push(beyond);
      continue;
    }
    const sides: WPos[] = d.r !== 0 ? [{ r: 0, c: -1 }, { r: 0, c: 1 }] : [{ r: -1, c: 0 }, { r: 1, c: 0 }];
    for (const sd of sides) {
      const diag = add(n, sd);
      if (inBoard(diag.r, diag.c) && canPass(s.walls, n, diag)) push(diag);
    }
  }
  return out;
}

export function wallConflict(walls: Wall[], w: Wall): boolean {
  for (const x of walls) {
    if (x.o === w.o) {
      if (w.o === 'h' && x.r === w.r && Math.abs(x.c - w.c) <= 1) return true;
      if (w.o === 'v' && x.c === w.c && Math.abs(x.r - w.r) <= 1) return true;
    } else if (x.r === w.r && x.c === w.c) return true;
  }
  return false;
}

export function distanceToGoal(walls: Wall[], from: WPos, side: WSide): number {
  const goal = goalRow(side);
  if (from.r === goal) return 0;
  const seen = new Set<number>([from.r * WP_SIZE + from.c]);
  let frontier = [from];
  let dist = 0;
  while (frontier.length) {
    dist++;
    const next: WPos[] = [];
    for (const p of frontier) {
      for (const d of DIRS) {
        const n = add(p, d);
        if (!inBoard(n.r, n.c) || !canPass(walls, p, n)) continue;
        const k = n.r * WP_SIZE + n.c;
        if (seen.has(k)) continue;
        if (n.r === goal) return dist;
        seen.add(k);
        next.push(n);
      }
    }
    frontier = next;
  }
  return Infinity;
}

export function wallPlacementError(s: WallPathState, w: Wall, side: WSide = s.turn): string | null {
  if (w.r < 0 || w.r > 7 || w.c < 0 || w.c > 7) return '墙的位置超出棋盘。';
  if (s.wallsLeft[side] <= 0) return '你的墙已经用完了。';
  if (wallConflict(s.walls, w)) return '这里已经有墙，不能重叠或交叉。';
  const walls = [...s.walls, w];
  if (!Number.isFinite(distanceToGoal(walls, s.pawns[0], 0)) || !Number.isFinite(distanceToGoal(walls, s.pawns[1], 1))) {
    return '这面墙会把一方完全封死，不能放。';
  }
  return null;
}

export function legalWallMoves(s: WallPathState, side: WSide = s.turn): WallMove[] {
  if (s.winner !== null) return [];
  const out: WallMove[] = pawnMoves(s, side).map((to) => ({ kind: 'move', to }));
  if (s.wallsLeft[side] > 0) {
    for (const o of ['h', 'v'] as WallOri[]) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const wall = { o, r, c };
        if (wallPlacementError(s, wall, side) === null) out.push({ kind: 'wall', wall });
      }
    }
  }
  return out;
}

export function applyWallMove(s: WallPathState, m: WallMove): WallPathState | null {
  if (s.winner !== null) return null;
  const side = s.turn;
  if (m.kind === 'move') {
    if (!pawnMoves(s, side).some((p) => same(p, m.to))) return null;
    const pawns: [WPos, WPos] = [{ ...s.pawns[0] }, { ...s.pawns[1] }];
    pawns[side] = { ...m.to };
    const winner = m.to.r === goalRow(side) ? side : null;
    return { ...s, pawns, turn: side === 0 ? 1 : 0, winner };
  }
  if (wallPlacementError(s, m.wall, side) !== null) return null;
  const wallsLeft: [number, number] = [s.wallsLeft[0], s.wallsLeft[1]];
  wallsLeft[side] -= 1;
  return { ...s, walls: [...s.walls, { ...m.wall }], wallsLeft, turn: side === 0 ? 1 : 0 };
}

export function shortestPathStep(s: WallPathState, side: WSide): WPos | null {
  const moves = pawnMoves(s, side);
  let best: WPos | null = null;
  let bestD = distanceToGoal(s.walls, s.pawns[side], side);
  for (const m of moves) {
    const d = distanceToGoal(s.walls, m, side);
    if (d < bestD) { bestD = d; best = m; }
  }
  return best ?? moves[0] ?? null;
}

export type WallLevel = 'easy' | 'medium';

export function aiWallMove(s: WallPathState, level: WallLevel, rand: () => number = Math.random): WallMove | null {
  if (s.winner !== null) return null;
  const me = s.turn;
  const opp: WSide = me === 0 ? 1 : 0;
  const moves = pawnMoves(s, me);
  const win = moves.find((p) => p.r === goalRow(me));
  if (win) return { kind: 'move', to: win };
  const step = shortestPathStep(s, me);
  if (level === 'easy') {
    if (step && rand() < 0.85) return { kind: 'move', to: step };
    if (step) return { kind: 'move', to: step };
    return null;
  }
  const myD = distanceToGoal(s.walls, s.pawns[me], me);
  const oppD = distanceToGoal(s.walls, s.pawns[opp], opp);
  // 对方更接近终点、且自己还有墙时，考虑放墙拖延对方
  if (s.wallsLeft[me] > 0 && oppD <= myD + 1) {
    let bestWall: Wall | null = null;
    let bestGain = 0;
    const oppPos = s.pawns[opp];
    for (const o of ['h', 'v'] as WallOri[]) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        // 只考虑离对方棋子不远的墙，控制计算量
        if (Math.abs(r - oppPos.r) > 2 || Math.abs(c - oppPos.c) > 2) continue;
        const wall: Wall = { o, r, c };
        if (wallPlacementError(s, wall, me) !== null) continue;
        const walls = [...s.walls, wall];
        const gain = (distanceToGoal(walls, oppPos, opp) - oppD) - (distanceToGoal(walls, s.pawns[me], me) - myD);
        if (gain > bestGain + 1e-9 || (Math.abs(gain - bestGain) < 1e-9 && bestWall && rand() < 0.5)) {
          bestGain = gain;
          bestWall = wall;
        }
      }
    }
    if (bestWall && bestGain >= 1 && oppD <= myD) return { kind: 'wall', wall: bestWall };
  }
  return step ? { kind: 'move', to: step } : null;
}

export function wSideName(side: WSide): string {
  return side === 0 ? '红方' : '蓝方';
}

export function describeWallMove(m: WallMove): string {
  if (m.kind === 'move') return '走到第 ' + (m.to.r + 1) + ' 行第 ' + (m.to.c + 1) + ' 列';
  return '在第 ' + (m.wall.r + 1) + '–' + (m.wall.r + 2) + ' 行' + (m.wall.o === 'h' ? '之间' : '') + '、第 ' + (m.wall.c + 1) + '–' + (m.wall.c + 2) + ' 列' + (m.wall.o === 'v' ? '之间' : '') + '放一面' + (m.wall.o === 'h' ? '横' : '竖') + '墙';
}

export type WallHint = { move: WallMove | null; reason: string };

export function hintWallPath(s: WallPathState): WallHint {
  if (s.winner !== null) return { move: null, reason: '本局已结束。' };
  const m = aiWallMove(s, 'medium', () => 0.5);
  if (!m) return { move: null, reason: '当前没有可走的着法。' };
  return { move: m, reason: '建议：' + describeWallMove(m) + '。提示只高亮，不会代走。' };
}
