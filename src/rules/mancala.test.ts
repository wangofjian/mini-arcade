import { describe, expect, it } from 'vitest';
import { aiMancalaPit, applyMancala, createMancala, hintMancala, legalPits, sowMancala, type MancalaState } from './mancala';

function st(pits: number[], turn: 0 | 1 = 0): MancalaState {
  return { pits, turn, winner: null, lastMove: null };
}

describe('非洲播棋', () => {
  it('开局每坑 4 子，仓为空', () => {
    const s = createMancala();
    expect(s.pits.reduce((a, b) => a + b, 0)).toBe(48);
    expect(s.pits[6]).toBe(0);
    expect(s.pits[13]).toBe(0);
    expect(legalPits(s)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('逆时针播种并跳过对方仓', () => {
    const pits = Array(14).fill(0);
    pits[5] = 9; // 5 -> 6,7,8,9,10,11,12, skip 13, 0
    pits[7] = 1;
    const r = sowMancala(pits, 5)!;
    expect(r.path).toEqual([6, 7, 8, 9, 10, 11, 12, 0, 1]);
    expect(r.pits[13]).toBe(0);
    expect(r.extra).toBe(false);
  });

  it('落入己方仓可再走一步', () => {
    const s = createMancala();
    const n = applyMancala(s, 2)!; // 2,3,4,5 -> 6
    expect(n.pits[6]).toBe(1);
    expect(n.turn).toBe(0);
    expect(n.lastMove?.extra).toBe(true);
    const m = applyMancala(s, 0)!;
    expect(m.turn).toBe(1);
  });

  it('最后一子落入己方空坑且对面孔有子则吃子', () => {
    const pits = Array(14).fill(0);
    pits[0] = 1; // 落到 1，原本为空
    pits[11] = 3; // 1 的对面
    pits[8] = 2;
    pits[7] = 2;
    const n = applyMancala(st(pits), 0)!;
    expect(n.pits[6]).toBe(4);
    expect(n.pits[1]).toBe(0);
    expect(n.pits[11]).toBe(0);
    expect(n.lastMove?.captured).toBe(4);
  });

  it('对面孔为空时不吃子', () => {
    const pits = Array(14).fill(0);
    pits[0] = 1;
    pits[3] = 1;
    pits[8] = 2;
    const n = applyMancala(st(pits), 0)!;
    expect(n.pits[1]).toBe(1);
    expect(n.pits[6]).toBe(0);
  });

  it('一方坑全空则结束，剩余子归对方仓，多者胜', () => {
    const pits = Array(14).fill(0);
    pits[5] = 1; // 落到己方仓 6，下方全空
    pits[7] = 3;
    pits[8] = 2;
    pits[6] = 30;
    pits[13] = 20;
    const n = applyMancala(st(pits), 5)!;
    expect(n.winner).toBe(0);
    expect(n.pits[13]).toBe(25);
    expect(n.pits[6]).toBe(31);
    expect(n.pits.slice(7, 13).every((v) => v === 0)).toBe(true);
  });

  it('仓内相等为和棋', () => {
    const pits = Array(14).fill(0);
    pits[5] = 1;
    pits[7] = 1;
    pits[6] = 23;
    pits[13] = 23;
    const n = applyMancala(st(pits), 5)!;
    expect(n.pits[6]).toBe(24);
    expect(n.pits[13]).toBe(24);
    expect(n.winner).toBe('draw');
  });

  it('不能选对方的坑或空坑', () => {
    const s = createMancala();
    expect(applyMancala(s, 8)).toBeNull();
    const pits = s.pits.slice();
    pits[2] = 0;
    expect(applyMancala(st(pits), 2)).toBeNull();
  });

  it('人机与提示都只给出合法坑，提示不改局面', () => {
    const s = createMancala();
    const before = JSON.stringify(s);
    for (const level of ['easy', 'medium'] as const) {
      const p = aiMancalaPit(s, level, () => 0.3)!;
      expect(legalPits(s)).toContain(p);
    }
    const h = hintMancala(s);
    expect(legalPits(s)).toContain(h.pit);
    expect(h.reason).toContain('不会代走');
    expect(JSON.stringify(s)).toBe(before);
  });

  it('随机对局总会结束且子数守恒', () => {
    let s = createMancala();
    let steps = 0;
    while (s.winner === null && steps < 2000) {
      const moves = legalPits(s);
      s = applyMancala(s, moves[steps % moves.length])!;
      expect(s.pits.reduce((a, b) => a + b, 0)).toBe(48);
      steps++;
    }
    expect(s.winner).not.toBeNull();
  });
});
