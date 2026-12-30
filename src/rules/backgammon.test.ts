import { describe, expect, it } from 'vitest';
import {
  aiBackgammonTurn, allowedMoves, applySingle, createBackgammon, endTurn, hintBackgammon, legalSequences, pipCount, playSingle,
  rollBackgammon, singleMoves, turnDone, type BackgammonState,
} from './backgammon';

function st(points: number[], turn: 0 | 1, dice: [number, number], extra: Partial<BackgammonState> = {}): BackgammonState {
  return { points, bar: [0, 0], off: [0, 0], turn, dice, remaining: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : [...dice], winner: null, ...extra };
}
const empty = () => Array(24).fill(0);

describe('双陆棋', () => {
  it('开局双方各 15 子，点数对称', () => {
    const s = createBackgammon();
    expect(s.points.filter((v) => v > 0).reduce((a, b) => a + b, 0)).toBe(15);
    expect(-s.points.filter((v) => v < 0).reduce((a, b) => a + b, 0)).toBe(15);
    expect(pipCount(s, 0)).toBe(167);
    expect(pipCount(s, 1)).toBe(167);
  });

  it('对子可走四次', () => {
    const s = rollBackgammon(createBackgammon(), () => 0.5);
    expect(s.dice).toEqual([4, 4]);
    expect(s.remaining).toHaveLength(4);
  });

  it('被打回的子必须先进入，落点有对方两子以上则不能进', () => {
    const p = empty();
    p[5] = 3;
    p[23] = -2; // 白方掷 1 进入第 24 点（索引 23）
    p[22] = -3;
    const s = st(p, 0, [1, 3], { bar: [1, 0] });
    const mv = singleMoves(s);
    expect(mv.every((m) => m.from === -1)).toBe(true);
    expect(mv.map((m) => m.to)).toEqual([21]); // 3 点进入索引 21
  });

  it('单子点可被打回', () => {
    const p = empty();
    p[10] = 1;
    p[8] = -1;
    p[20] = -5;
    const s = st(p, 0, [2, 6]);
    const hit = allowedMoves(s).find((m) => m.from === 10 && m.to === 8)!;
    expect(hit.hit).toBe(true);
    const n = playSingle(s, hit)!;
    expect(n.bar[1]).toBe(1);
    expect(n.points[8]).toBe(1);
  });

  it('全部进入内盘后才能离盘，大点数只能移走最远的子', () => {
    const p = empty();
    p[3] = 2;
    p[10] = 1;
    p[20] = -5;
    let s = st(p, 0, [4, 2]);
    expect(singleMoves(s).some((m) => m.to === 24)).toBe(false);
    const q = empty();
    q[3] = 1; // 需要 4
    q[1] = 1; // 需要 2
    q[20] = -5;
    s = st(q, 0, [6, 5]);
    const offs = singleMoves(s).filter((m) => m.to === 24);
    expect(offs.every((m) => m.from === 3)).toBe(true);
    expect(offs.length).toBeGreaterThan(0);
  });

  it('必须尽量用完骰子', () => {
    // 白方只有一处能走：索引 10 的子，用 2 可到 8，用 3 到 7；但 8 之后若被封... 构造只能走一颗的局面
    const p = empty();
    p[10] = 1;
    // 对方占住 10-2-3=5? 设计：用 5 到 5，用 6 到 4。之后无论怎样都不能再走另一颗。
    p[5] = -2; p[4] = -2; // 5、6 都走不了
    p[3] = -2; p[2] = -2; p[1] = -2; p[0] = -2;
    const s = st(p, 0, [5, 6]);
    expect(singleMoves(s)).toHaveLength(0);
    const q = empty();
    q[10] = 1;
    q[5] = -2; // 用 5 不能
    q[4] = 0;
    q[8] = -2; // 用 2? 不相关
    // 让 6 可走、5 不可走：10-6=4 空，10-5=5 被占
    const r = st(q, 0, [5, 6]);
    const seqs = legalSequences(r);
    expect(seqs.length).toBeGreaterThan(0);
    expect(seqs.every((sq) => sq[0].die === 6)).toBe(true);
  });

  it('只能走一颗时优先用较大的骰子', () => {
    const q = empty();
    q[10] = 1;
    q[7] = -2; // 用 3 到 7 不行
    q[6] = 0; // 用 4 到 6
    // 走完任意一颗后另一颗都无处可去
    for (let i = 0; i <= 4; i++) q[i] = -2;
    const s = st(q, 0, [3, 4]);
    const singles = singleMoves(s).map((m) => m.die);
    expect(singles).toContain(4);
    const seqs = legalSequences(s);
    expect(seqs.every((sq) => sq.length === 1 && sq[0].die === 4)).toBe(true);
  });

  it('结束回合换手并清骰子；离盘 15 子获胜', () => {
    const s = endTurn(st(empty(), 0, [1, 2]));
    expect(s.turn).toBe(1);
    expect(s.dice).toBeNull();
    const p = empty();
    p[0] = 1;
    p[20] = -3;
    const w = st(p, 0, [1, 2], { off: [14, 0] });
    const m = allowedMoves(w).find((x) => x.to === 24)!;
    const n = applySingle(w, m)!;
    expect(n.winner).toBe(0);
  });

  it('人机给出合法完整走法，提示不改局面', () => {
    const s = rollBackgammon(createBackgammon(), () => 0.3);
    const before = JSON.stringify(s);
    const legal = legalSequences(s).map((q) => JSON.stringify(q));
    for (const lv of ['easy', 'medium'] as const) {
      expect(legal).toContain(JSON.stringify(aiBackgammonTurn(s, lv, () => 0.4)));
    }
    const h = hintBackgammon(s);
    expect(allowedMoves(s).some((m) => m.from === h.move!.from && m.to === h.move!.to)).toBe(true);
    expect(h.reason).toContain('不会代走');
    expect(JSON.stringify(s)).toBe(before);
    expect(turnDone(s)).toBe(false);
  });

  it('自动对局能结束且子数守恒', () => {
    let s = createBackgammon();
    let seed = 7;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    let turns = 0;
    while (s.winner === null && turns < 600) {
      s = rollBackgammon(s, rand);
      for (const m of aiBackgammonTurn(s, 'medium', rand)) s = applySingle(s, m)!;
      const total = (side: 0 | 1) => s.bar[side] + s.off[side] + s.points.reduce((a, v) => a + (side === 0 ? Math.max(0, v) : Math.max(0, -v)), 0);
      expect(total(0)).toBe(15);
      expect(total(1)).toBe(15);
      if (s.winner === null) s = endTurn(s);
      turns++;
    }
    expect(s.winner).not.toBeNull();
  });
});
