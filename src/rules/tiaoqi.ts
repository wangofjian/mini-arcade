/** 中国跳棋（简化二人局）：标准六角星 121 点，只坐相对两家，只允许短跳连跳。 */

export type Axial = { q: number; r: number };
export type Player = 1 | 2;
export type TiaoqiState = {
  turn: Player;
  pieces: Record<Player, Axial[]>;
  ended: Player | null;
};

export const DIRS: Axial[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function keyOf(a: Axial): string {
  return a.q + ',' + a.r;
}

export function add(a: Axial, b: Axial): Axial {
  return { q: a.q + b.q, r: a.r + b.r };
}

export function eq(a: Axial, b: Axial): boolean {
  return a.q === b.q && a.r === b.r;
}

/** 大六边形半径 4 + 六个角各 10 点，共 121。 */
export function isBoardCell(q: number, r: number): boolean {
  const x = q;
  const z = r;
  const y = -q - r;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const az = Math.abs(z);
  if (Math.max(ax, ay, az) > 8) return false;
  const le4 = (ax <= 4 ? 1 : 0) + (ay <= 4 ? 1 : 0) + (az <= 4 ? 1 : 0);
  return le4 >= 2;
}

export function allCells(): Axial[] {
  const out: Axial[] = [];
  for (let q = -8; q <= 8; q++) {
    for (let r = -8; r <= 8; r++) {
      if (isBoardCell(q, r)) out.push({ q, r });
    }
  }
  return out;
}

/** 南角（r>=5）为玩家 1 出发，北角（r<=-5）为玩家 2 出发。 */
export function homeCells(player: Player): Axial[] {
  return allCells().filter((c) => (player === 1 ? c.r >= 5 : c.r <= -5));
}

export function destCells(player: Player): Axial[] {
  return homeCells(player === 1 ? 2 : 1);
}

export function createTiaoqi(): TiaoqiState {
  return {
    turn: 1,
    pieces: {
      1: homeCells(1).map((c) => ({ ...c })),
      2: homeCells(2).map((c) => ({ ...c })),
    },
    ended: null,
  };
}

export function occupied(s: TiaoqiState): Set<string> {
  const set = new Set<string>();
  for (const p of [1, 2] as Player[]) for (const c of s.pieces[p]) set.add(keyOf(c));
  return set;
}

export function ownerAt(s: TiaoqiState, cell: Axial): Player | null {
  for (const p of [1, 2] as Player[]) {
    if (s.pieces[p].some((c) => eq(c, cell))) return p;
  }
  return null;
}

function neighbors(cell: Axial): Axial[] {
  return DIRS.map((d) => add(cell, d)).filter((c) => isBoardCell(c.q, c.r));
}

/** 单步邻格空位。 */
export function stepDests(s: TiaoqiState, from: Axial): Axial[] {
  const busy = occupied(s);
  return neighbors(from).filter((c) => !busy.has(keyOf(c)));
}

/**
 * 短跳：越过相邻一子（不论颜色），落到紧邻的空点，可连跳。
 * 简化：不允许隔更多空点的远程跳。
 */
export function hopDests(s: TiaoqiState, from: Axial): Axial[] {
  const busy = occupied(s);
  const seen = new Set<string>([keyOf(from)]);
  const out: Axial[] = [];
  const queue: Axial[] = [from];
  while (queue.length) {
    const cur = queue.pop()!;
    for (const d of DIRS) {
      const mid = add(cur, d);
      const land = add(mid, d);
      if (!isBoardCell(mid.q, mid.r) || !isBoardCell(land.q, land.r)) continue;
      if (!busy.has(keyOf(mid))) continue;
      if (busy.has(keyOf(land))) continue;
      const k = keyOf(land);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(land);
      queue.push(land);
    }
  }
  return out;
}

export type TiaoqiMove = { from: Axial; to: Axial; via: 'step' | 'hop' };

export function legalMovesFrom(s: TiaoqiState, from: Axial): TiaoqiMove[] {
  if (s.ended) return [];
  if (ownerAt(s, from) !== s.turn) return [];
  const steps = stepDests(s, from).map((to) => ({ from, to, via: 'step' as const }));
  const hops = hopDests(s, from).map((to) => ({ from, to, via: 'hop' as const }));
  return [...steps, ...hops];
}

export function allLegalMoves(s: TiaoqiState): TiaoqiMove[] {
  if (s.ended) return [];
  const out: TiaoqiMove[] = [];
  for (const from of s.pieces[s.turn]) out.push(...legalMovesFrom(s, from));
  return out;
}

export function hasWon(s: TiaoqiState, player: Player): boolean {
  const dest = new Set(destCells(player).map(keyOf));
  return s.pieces[player].length === dest.size && s.pieces[player].every((c) => dest.has(keyOf(c)));
}

export function applyMove(s: TiaoqiState, move: TiaoqiMove): TiaoqiState | null {
  if (s.ended) return null;
  const legal = legalMovesFrom(s, move.from).some((m) => eq(m.to, move.to));
  if (!legal) return null;
  const next: TiaoqiState = {
    turn: s.turn === 1 ? 2 : 1,
    pieces: {
      1: s.pieces[1].map((c) => ({ ...c })),
      2: s.pieces[2].map((c) => ({ ...c })),
    },
    ended: null,
  };
  const list = next.pieces[s.turn];
  const i = list.findIndex((c) => eq(c, move.from));
  if (i < 0) return null;
  list[i] = { ...move.to };
  if (hasWon(next, s.turn)) {
    next.ended = s.turn;
    next.turn = s.turn;
  }
  return next;
}

function distToHome(cell: Axial, player: Player): number {
  // 目标角沿 r 轴：玩家1 去北方 r 越小越好，玩家2 去南方 r 越大越好
  const dests = destCells(player);
  let best = Infinity;
  for (const d of dests) {
    const dq = cell.q - d.q;
    const dr = cell.r - d.r;
    const hex = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
    if (hex < best) best = hex;
  }
  return best;
}

export type TiaoqiHint = { move: TiaoqiMove; reason: string };

export function hintMove(s: TiaoqiState): TiaoqiHint | null {
  if (s.ended) return null;
  const moves = allLegalMoves(s);
  if (!moves.length) return null;
  let best = moves[0];
  let bestV = -Infinity;
  let reason = '把棋子向对岸营地靠近；仅为入门建议，不会代跳。';
  for (const m of moves) {
    const before = distToHome(m.from, s.turn);
    const after = distToHome(m.to, s.turn);
    const gain = before - after;
    const v = gain * 10 + (m.via === 'hop' ? 3 : 0);
    if (v > bestV) {
      bestV = v;
      best = m;
      reason =
        m.via === 'hop'
          ? '可以连跳缩短路程；提示只高亮，不会代跳。'
          : gain > 0
            ? '向对岸营地走近一步；仅为入门建议，不会代跳。'
            : '先调整站位，便于之后起跳；仅作参考。';
    }
  }
  return { move: best, reason };
}

export function aiMove(s: TiaoqiState): TiaoqiMove | null {
  return hintMove(s)?.move ?? null;
}

/** 平面坐标（平顶六边形），用于绘图。 */
export function cellPos(cell: Axial, size: number): { x: number; y: number } {
  return {
    x: size * (1.5 * cell.q),
    y: size * ((Math.sqrt(3) / 2) * cell.q + Math.sqrt(3) * cell.r),
  };
}

export function boardBounds(size: number): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of allCells()) {
    const p = cellPos(c, size);
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}
