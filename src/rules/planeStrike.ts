/** 炸飞机：10×10 网格，每方 3 架飞机（机头 1 + 机翼 5 + 机身 1 + 机尾 3 = 10 格），4 个朝向。 */

export const P_SIZE = 10;
export const PLANE_COUNT = 3;

/** 0 机头朝上（机尾在下），1 机头朝右，2 机头朝下，3 机头朝左 */
export type PlaneDir = 0 | 1 | 2 | 3;
export type Plane = { head: number; dir: PlaneDir };
export type ShotResult = 'miss' | 'hit' | 'down';
/** 记录格：null 未探，其余为结果 */
export type ShotMap = (ShotResult | null)[];

export const DIR_LABEL: Record<PlaneDir, string> = { 0: '机头朝上', 1: '机头朝右', 2: '机头朝下', 3: '机头朝左' };

export const pIdx = (r: number, c: number) => r * P_SIZE + c;
export const pRow = (i: number) => Math.floor(i / P_SIZE);
export const pCol = (i: number) => i % P_SIZE;

export function cellName(i: number): string {
  return String.fromCharCode(65 + pCol(i)) + (pRow(i) + 1);
}

/** 以机头为原点、机头朝上的相对坐标：[dr, dc]，第一项为机头。 */
const BASE: [number, number][] = [
  [0, 0],
  [1, -2], [1, -1], [1, 0], [1, 1], [1, 2],
  [2, 0],
  [3, -1], [3, 0], [3, 1],
];

function rotate(dr: number, dc: number, dir: PlaneDir): [number, number] {
  // dir 0: 机尾在下 (+dr)。顺时针旋转 dir 次。
  let r = dr;
  let c = dc;
  for (let k = 0; k < dir; k++) {
    const nr = c;
    const nc = -r;
    r = nr;
    c = nc;
  }
  return [r, c];
}

/** 飞机占据的格子，第一格是机头；出界返回 null。 */
export function planeCells(p: Plane): number[] | null {
  const hr = pRow(p.head);
  const hc = pCol(p.head);
  const out: number[] = [];
  for (const [dr, dc] of BASE) {
    const [rr, cc] = rotate(dr, dc, p.dir);
    const r = hr + rr;
    const c = hc + cc;
    if (r < 0 || r >= P_SIZE || c < 0 || c >= P_SIZE) return null;
    out.push(pIdx(r, c));
  }
  return out;
}

export function canPlace(planes: Plane[], p: Plane): boolean {
  const cells = planeCells(p);
  if (!cells) return false;
  const used = new Set<number>();
  for (const q of planes) for (const c of planeCells(q) ?? []) used.add(c);
  return cells.every((c) => !used.has(c));
}

export function allPlacements(): Plane[] {
  const out: Plane[] = [];
  for (let head = 0; head < 100; head++) {
    for (let d = 0; d < 4; d++) {
      const p = { head, dir: d as PlaneDir };
      if (planeCells(p)) out.push(p);
    }
  }
  return out;
}

export function randomPlanes(rand: () => number = Math.random): Plane[] {
  const all = allPlacements();
  for (let attempt = 0; attempt < 500; attempt++) {
    const planes: Plane[] = [];
    const pool = all.slice();
    let guard = 0;
    while (planes.length < PLANE_COUNT && pool.length && guard++ < 2000) {
      const k = Math.floor(rand() * pool.length);
      const p = pool.splice(k, 1)[0];
      if (canPlace(planes, p)) planes.push(p);
    }
    if (planes.length === PLANE_COUNT) return planes;
  }
  throw new Error('无法随机布阵');
}

export type ShotOutcome = { result: ShotResult; plane: number | null; shots: ShotMap; already: boolean };

/** 对某方阵地开炮。shots 为攻击方的记录。 */
export function shoot(planes: Plane[], shots: ShotMap, cell: number): ShotOutcome {
  if (shots[cell] !== null) return { result: shots[cell]!, plane: null, shots, already: true };
  const next = shots.slice();
  for (let i = 0; i < planes.length; i++) {
    const cells = planeCells(planes[i]);
    if (!cells) continue;
    const k = cells.indexOf(cell);
    if (k === 0) {
      next[cell] = 'down';
      return { result: 'down', plane: i, shots: next, already: false };
    }
    if (k > 0) {
      next[cell] = 'hit';
      return { result: 'hit', plane: i, shots: next, already: false };
    }
  }
  next[cell] = 'miss';
  return { result: 'miss', plane: null, shots: next, already: false };
}

export function emptyShots(): ShotMap {
  return Array.from({ length: 100 }, () => null);
}

export function downCount(shots: ShotMap): number {
  return shots.filter((s) => s === 'down').length;
}

export function shotStats(shots: ShotMap): { shots: number; hits: number; downs: number; accuracy: number } {
  let n = 0;
  let hits = 0;
  let downs = 0;
  for (const s of shots) {
    if (s === null) continue;
    n++;
    if (s === 'hit') hits++;
    if (s === 'down') {
      hits++;
      downs++;
    }
  }
  return { shots: n, hits, downs, accuracy: n === 0 ? 0 : Math.round((hits / n) * 100) };
}

export const RESULT_LABEL: Record<ShotResult, string> = { miss: '空', hit: '伤', down: '沉' };

/**
 * 提示：枚举与已有记录一致的布阵可能，统计每个未探格被飞机覆盖的次数，
 * 已被击中（伤）的格子周围加权，给出一个高价值未探格。
 */
export function hintPlaneCell(shots: ShotMap, knownDownHeads: number[] = []): { cell: number | null; reason: string } {
  const downs = shots.map((s, i) => (s === 'down' ? i : -1)).filter((i) => i >= 0);
  const heads = knownDownHeads.length ? knownDownHeads : downs;
  const sunkCells = new Set<number>();
  // 已击沉的飞机：若机头已知，则整架已确定
  for (const h of heads) {
    for (let d = 0; d < 4; d++) {
      const cells = planeCells({ head: h, dir: d as PlaneDir });
      if (!cells) continue;
      // 只有当该朝向与记录不矛盾时才采用：机身格不能是空
      if (cells.slice(1).every((c) => shots[c] !== 'miss')) cells.forEach((c) => sunkCells.add(c));
    }
  }
  const remaining = PLANE_COUNT - downs.length;
  const score = Array.from({ length: 100 }, () => 0);
  const placements = allPlacements();
  let consistent = 0;
  for (const p of placements) {
    const cells = planeCells(p)!;
    if (heads.includes(p.head)) continue;
    if (cells.some((c) => shots[c] === 'miss')) continue;
    if (cells.some((c) => sunkCells.has(c) && !heads.includes(c))) continue;
    if (shots[p.head] === 'hit') continue; // 机头若被打过且只是“伤”，说明这里不是机头
    // 其他飞机的机头被击沉的格子不能属于本架
    if (cells.some((c) => shots[c] === 'down')) continue;
    consistent++;
    let w = 1;
    const hitNear = cells.filter((c) => shots[c] === 'hit').length;
    w += hitNear * 3;
    for (const c of cells) if (shots[c] === null) score[c] += w;
  }
  let best = -1;
  let bestScore = 0;
  for (let i = 0; i < 100; i++) {
    if (shots[i] !== null) continue;
    if (score[i] > bestScore) {
      bestScore = score[i];
      best = i;
    }
  }
  if (best < 0) {
    const any = shots.findIndex((s) => s === null);
    if (any < 0) return { cell: null, reason: '所有格子都已探过。' };
    best = any;
  }
  void consistent;
  void remaining;
  return { cell: best, reason: '建议探测 ' + cellName(best) + '：按已有的空、伤、沉记录推算，这里仍可能藏着飞机的机会较高。提示只标记，不会代点。' };
}
